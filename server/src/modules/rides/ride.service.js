// Ride Offers and Seat Requests (FR-08, FR-09, FR-10; BR-07, BR-08, BR-09, BR-11, BR-14, BR-18).
// Level 3: depends on Profiles, the policy and Notifications (injected). Only this module
// changes seat counts and Seat Request status (architecture §6.7).
const mongoose = require('mongoose');

const { RideOffer, SeatRequest } = require('./ride.models');
const { createRideSavedSearches } = require('./ride.savedSearch');
const { validateOfferInput, parseSearchQuery } = require('./ride.validation');
const errors = require('../../shared/errors');
const { withTransaction } = require('../../infrastructure/transaction');
const { paginate } = require('../../shared/pagination');

const DUPLICATE_KEY = 11000;
const NOT_AVAILABLE = 'This ride is no longer available.';
const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value) && String(value).length === 24;

function createRideService({ config, clock, profiles, policy, notifications, completion }) {
  const savedSearches = createRideSavedSearches({ config, profiles, policy, notifications, parseSearchQuery }); // S32
  const limits = config.rides;
  const now = () => clock.now();

  const offerView = (doc, extra = {}) => ({
    id: String(doc._id),
    ownerId: String(doc.ownerId),
    from: doc.from,
    to: doc.to,
    departureAt: doc.departureAt,
    seatsOffered: doc.seatsOffered,
    acceptedSeats: doc.acceptedSeats,
    freeSeats: Math.max(0, doc.seatsOffered - doc.acceptedSeats),
    status: doc.status,
    departed: doc.departureAt <= now(),
    ...extra,
  });

  const DAY = 24 * 60 * 60 * 1000;
  const HOUR = 60 * 60 * 1000;

  // Completion state of a seat (S14–S15). `asRider` adds the rider's own rating; the owner
  // never sees which rider gave which rating (BR-25).
  function completionView(doc, ride, asRider) {
    if (!ride || doc.status !== 'accepted' || ride.status !== 'active' || ride.departureAt > now()) return null;
    const t = now().getTime();
    const windowEnd = ride.departureAt.getTime() + limits.confirmationWindowHours * HOUR;
    const view = {
      ownerMark: doc.ownerMark,
      riderMark: doc.riderMark,
      outcome: doc.outcome,
      canMark: doc.outcome === null && t <= windowEnd,
      windowEndsAt: new Date(windowEnd),
    };
    if (asRider) {
      const stars = doc.rating?.stars ?? null;
      const inWindow = doc.completedAt && t <= doc.completedAt.getTime() + limits.ratingWindowDays * DAY;
      const canCorrect = stars !== null && !doc.rating.correctedAt && t <= doc.rating.givenAt.getTime() + limits.ratingCorrectionHours * HOUR;
      Object.assign(view, {
        stars,
        ratingRemoved: doc.ratingRemoved,
        canRate: doc.outcome === 'completed' && !doc.ratingRemoved && Boolean(inWindow) && (stars === null || canCorrect),
      });
    }
    return view;
  }

  const seatView = (doc, extra = {}) => ({
    id: String(doc._id),
    rideId: String(doc.rideId),
    riderId: String(doc.riderId),
    ownerId: String(doc.ownerId),
    status: doc.status,
    createdAt: doc.createdAt,
    ...extra,
  });

  // BR-25: attach "★ 4.3 (5)" / "New – n ratings" to owner profiles shown on rides.
  async function withRatings(people) {
    const summaries = await completion.ratingSummaries(people.filter(Boolean).map((p) => p.userId));
    return (p) => (p ? { ...p, rating: summaries.get(p.userId) ?? { count: 0, average: null } } : null);
  }

  async function notifyMany(recipientIds, type, text, link, session) {
    for (const recipientId of new Set(recipientIds.map(String))) {
      await notifications.notify({ recipientId, type, text, link }, session);
    }
  }

  // BR-24: number of final no-show outcomes (recorded from S14). 0 until then.
  async function noShowCount(riderId) {
    return SeatRequest.countDocuments({ riderId, outcome: 'noShow' });
  }

  // ---- Ride Offers (FR-08) ------------------------------------------------------------------

  async function createOffer(user, body) {
    if (!(await profiles.getProfileForMatching(user.id))) {
      throw errors.conflict('Create your profile before offering a ride.');
    }
    const fields = validateOfferInput(body, limits, now());
    try {
      // S32: the ride and the saved-search alerts it triggers are written together.
      const ride = await withTransaction(async (session) => {
        const [created] = await RideOffer.create([{ ownerId: user.id, ...fields }], { session });
        await savedSearches.alertMatches(created, session);
        return created;
      });
      return offerView(ride);
    } catch (err) {
      if (err.code === DUPLICATE_KEY) {
        throw errors.conflict('You already have a ride at this exact departure date and time.');
      }
      throw err;
    }
  }

  // S33 (PRD D-34, HD-44 Q4): repeat a ride on chosen weekdays for 1–N weeks. Each day becomes a
  // separate Ride Offer (own seats, completion, ratings). Days that clash with an existing active
  // ride (BR-07) or are already past (HD-12) are skipped and listed; the rest are created together
  // (one transaction, with their saved-search alerts). The partial unique index still guards races.
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  async function createSeries(user, body) {
    if (!(await profiles.getProfileForMatching(user.id))) {
      throw errors.conflict('Create your profile before offering a ride.');
    }
    validateOfferInput(body, limits, new Date(0)); // route, seats and date format only; "past" is checked per day below
    const days = Array.isArray(body.repeatDays) ? [...new Set(body.repeatDays)] : [];
    if (days.length === 0 || days.some((d) => !WEEKDAYS.includes(d))) {
      throw errors.badRequest('Choose at least one weekday to repeat on.', { field: 'repeatDays' });
    }
    const weeks = Number(body.weeks);
    if (!Number.isInteger(weeks) || weeks < 1 || weeks > limits.seriesMaxWeeks) {
      throw errors.badRequest(`Repeat for 1 to ${limits.seriesMaxWeeks} weeks.`, { field: 'weeks' });
    }

    const [startDate, time] = String(body.departureAt).trim().split('T');
    const planned = [];
    for (let i = 0; i < weeks * 7; i += 1) {
      const date = new Date(Date.parse(`${startDate}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10);
      if (days.includes(WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()])) planned.push(`${date}T${time}`);
    }

    const skipped = [];
    const toCreate = [];
    for (const local of planned) {
      try {
        toCreate.push(validateOfferInput({ ...body, departureAt: local }, limits, now()));
      } catch {
        skipped.push({ departureAt: new Date(Date.parse(`${local}:00Z`) - limits.utcOffsetMinutes * 60000), reason: 'in the past' });
      }
    }
    const clashes = new Set(
      (await RideOffer.find({ ownerId: user.id, status: 'active', departureAt: { $in: toCreate.map((f) => f.departureAt) } }).lean()).map((r) =>
        r.departureAt.getTime(),
      ),
    );
    const fresh = toCreate.filter((f) => {
      if (!clashes.has(f.departureAt.getTime())) return true;
      skipped.push({ departureAt: f.departureAt, reason: 'you already have a ride at that time' });
      return false;
    });
    if (fresh.length === 0) throw errors.conflict('Nothing to create: every chosen day is in the past or clashes with one of your rides.');

    try {
      const created = await withTransaction(async (session) => {
        const docs = await RideOffer.create(fresh.map((f) => ({ ownerId: user.id, ...f })), { session, ordered: true });
        for (const doc of docs) await savedSearches.alertMatches(doc, session); // S32
        return docs;
      });
      return { created: created.map((d) => offerView(d)), skipped };
    } catch (err) {
      if (err.code === DUPLICATE_KEY) throw errors.conflict('One of these times was just taken by another of your rides. Please try again.');
      throw err;
    }
  }

  async function findOwnedUpcoming(user, rideId) {
    const ride = isObjectId(rideId) ? await RideOffer.findById(rideId) : null;
    if (!ride || String(ride.ownerId) !== String(user.id)) throw errors.notFound(NOT_AVAILABLE);
    if (ride.status !== 'active') throw errors.conflict('This ride was cancelled.');
    if (ride.departureAt <= now()) throw errors.conflict('This ride has already departed.');
    return ride;
  }

  // EC-11 / BR-18: edits are allowed before departure; seats can never drop below accepted seats;
  // everyone with an open request is told about the change.
  async function updateOffer(user, rideId, body) {
    const ride = await findOwnedUpcoming(user, rideId);
    const fields = validateOfferInput(body, limits, now());
    if (fields.seatsOffered < ride.acceptedSeats) {
      throw errors.badRequest(`${ride.acceptedSeats} seat(s) are already accepted; you cannot offer fewer.`, {
        field: 'seatsOffered',
      });
    }
    try {
      return await withTransaction(async (session) => {
        const updated = await RideOffer.findOneAndUpdate(
          { _id: ride._id, status: 'active', acceptedSeats: { $lte: fields.seatsOffered } },
          { $set: fields },
          { session, returnDocument: 'after' },
        );
        if (!updated) throw errors.conflict('The ride changed meanwhile. Please reload and try again.');
        const open = await SeatRequest.find({ rideId: ride._id, open: true }).session(session).lean();
        await notifyMany(
          open.map((s) => s.riderId),
          'ride.updated',
          'A ride you requested a seat on was changed. Please check the new details.',
          `/rides/${ride._id}`,
          session,
        );
        return offerView(updated);
      });
    } catch (err) {
      if (err.code === DUPLICATE_KEY) throw errors.conflict('You already have a ride at this exact departure date and time.');
      throw err;
    }
  }

  // BR-09 / EC-12: cancel any time before departure; all requests cancelled and notified;
  // contact access ends (policy reads the seat status).
  async function cancelOffer(user, rideId) {
    const ride = await findOwnedUpcoming(user, rideId);
    await withTransaction(async (session) => {
      const updated = await RideOffer.findOneAndUpdate(
        { _id: ride._id, status: 'active' },
        { $set: { status: 'cancelled', cancelledAt: now() } },
        { session },
      );
      if (!updated) throw errors.conflict('This ride was already cancelled.');
      const open = await SeatRequest.find({ rideId: ride._id, open: true }).session(session).lean();
      await SeatRequest.updateMany(
        { rideId: ride._id, open: true },
        { $set: { status: 'cancelled', open: false, respondedAt: now() } },
        { session },
      );
      await notifyMany(open.map((s) => s.riderId), 'ride.cancelled', 'A ride you had a seat request for was cancelled by the owner.', null, session);
    });
  }

  // ---- Search (FR-09) -----------------------------------------------------------------------

  async function search(user, rawQuery) {
    const filters = parseSearchQuery(rawQuery, limits);
    const query = { status: 'active', ownerId: { $ne: user.id }, departureAt: { $gt: now() } };
    if (filters.to) query.to = filters.to;
    if (filters.range) query.departureAt = { $gt: now(), $gte: filters.range.start, $lt: filters.range.end };
    query.$expr = { $lt: ['$acceptedSeats', '$seatsOffered'] }; // at least one free seat

    const rides = await RideOffer.find(query).sort({ departureAt: 1 }).limit(100).lean();
    const visible = new Set(await policy.filterVisible(user.id, rides.map((r) => String(r.ownerId))));
    let owners = await profiles.getProfilesForMatching([...visible]);

    if (filters.sameGender) {
      const me = await profiles.getProfileForMatching(user.id);
      if (!me) throw errors.conflict('Create your profile to use the same-gender limit.');
      owners = new Map([...owners].filter(([, p]) => p.gender === me.gender)); // BR-14
    }
    const publicOwners = new Map((await profiles.getPublicProfiles(user.id, [...owners.keys()])).map((p) => [p.userId, p]));
    const mySeats = new Map(
      (await SeatRequest.find({ riderId: user.id, open: true, rideId: { $in: rides.map((r) => r._id) } }).lean()).map((s) => [
        String(s.rideId),
        s.status,
      ]),
    );

    const rated = await withRatings([...publicOwners.values()]);
    const { items, page } = paginate(
      rides.filter((r) => publicOwners.has(String(r.ownerId))),
      rawQuery?.page,
      config.pagination.pageSize,
    );
    return {
      page,
      rides: items.map((r) => offerView(r, { owner: rated(publicOwners.get(String(r.ownerId))), mySeatStatus: mySeats.get(String(r._id)) ?? null })),
    };
  }

  // Latest details of one ride for the rider or owner (EC-13, EC-14).
  async function getOne(user, rideId) {
    const ride = isObjectId(rideId) ? await RideOffer.findById(rideId).lean() : null;
    if (!ride) throw errors.notFound(NOT_AVAILABLE);
    const isOwner = String(ride.ownerId) === String(user.id);
    if (!isOwner && !(await policy.canViewProfile(user.id, ride.ownerId))) throw errors.notFound(NOT_AVAILABLE);
    await completion.settleForUser(user.id); // lazy settling (ADR-005)
    const mySeat = isOwner ? null : await SeatRequest.findOne({ rideId: ride._id, riderId: user.id }).sort({ createdAt: -1 }).lean();
    const [owner] = await profiles.getPublicProfiles(user.id, [String(ride.ownerId)]);
    const rated = await withRatings([owner]);
    return offerView(ride, {
      owner: rated(owner ?? null),
      isOwner,
      mySeat: mySeat ? seatView(mySeat, { completion: completionView(mySeat, ride, true) }) : null,
    });
  }

  // ---- Seat Requests (FR-10) ----------------------------------------------------------------

  async function requestSeat(user, rideId) {
    const ride = isObjectId(rideId) ? await RideOffer.findById(rideId).lean() : null;
    if (!ride || ride.status !== 'active' || ride.departureAt <= now() || ride.acceptedSeats >= ride.seatsOffered) {
      throw errors.notFound(NOT_AVAILABLE); // EC-13
    }
    if (String(ride.ownerId) === String(user.id)) throw errors.badRequest('This is your own ride.');
    if (!(await policy.canViewProfile(user.id, ride.ownerId))) throw errors.notFound(NOT_AVAILABLE);
    try {
      return await withTransaction(async (session) => {
        const [seat] = await SeatRequest.create([{ rideId: ride._id, ownerId: ride.ownerId, riderId: user.id }], { session });
        await notifyMany([ride.ownerId], 'seat.requested', 'You have a new seat request for your ride.', '/rides?tab=offers', session);
        return seatView(seat);
      });
    } catch (err) {
      if (err.code === DUPLICATE_KEY) throw errors.conflict('You already have a seat request for this ride.');
      throw err;
    }
  }

  async function loadSeat(user, seatId, role) {
    const seat = isObjectId(seatId) ? await SeatRequest.findById(seatId).lean() : null;
    const isOwner = seat && String(seat.ownerId) === String(user.id);
    const isRider = seat && String(seat.riderId) === String(user.id);
    if (!seat || (!isOwner && !isRider)) throw errors.notFound('This seat request is no longer available.');
    if ((role === 'owner' && !isOwner) || (role === 'rider' && !isRider)) {
      throw errors.forbidden(role === 'owner' ? 'Only the ride owner can do this.' : 'Only the rider can do this.');
    }
    const ride = await RideOffer.findById(seat.rideId).lean();
    if (!ride || ride.status !== 'active') throw errors.conflict('This ride was cancelled.');
    if (ride.departureAt <= now()) throw errors.conflict('This ride has already departed.');
    return { seat, ride };
  }

  // BR-08 / EC-15 / ADR-004 "Accept a Seat Request": the seat is taken atomically; if it was the
  // last one, the other pending requests are cancelled; everything commits together.
  async function acceptSeat(user, seatId) {
    const { seat, ride } = await loadSeat(user, seatId, 'owner');
    if (seat.status !== 'pending') throw errors.conflict('This seat request is no longer pending.');
    return withTransaction(async (session) => {
      const updatedRide = await RideOffer.findOneAndUpdate(
        { _id: ride._id, status: 'active', $expr: { $lt: ['$acceptedSeats', '$seatsOffered'] } },
        { $inc: { acceptedSeats: 1 } },
        { session, returnDocument: 'after' },
      );
      if (!updatedRide) throw errors.conflict('The ride is full.');
      const accepted = await SeatRequest.findOneAndUpdate(
        { _id: seat._id, status: 'pending' },
        { $set: { status: 'accepted', respondedAt: now() } },
        { session, returnDocument: 'after' },
      );
      if (!accepted) throw errors.conflict('This seat request is no longer pending.');
      await notifyMany([seat.riderId], 'seat.accepted', 'Your seat request was accepted. You can now see the owner’s contact details.', `/rides/${ride._id}`, session);

      if (updatedRide.acceptedSeats >= updatedRide.seatsOffered) {
        const others = await SeatRequest.find({ rideId: ride._id, status: 'pending' }).session(session).lean();
        await SeatRequest.updateMany(
          { rideId: ride._id, status: 'pending' },
          { $set: { status: 'cancelled', open: false, respondedAt: now() } },
          { session },
        );
        await notifyMany(others.map((s) => s.riderId), 'seat.cancelled', 'A ride you requested is now full, so your seat request was cancelled.', null, session);
      }
      return seatView(accepted);
    });
  }

  async function rejectSeat(user, seatId) {
    const { seat, ride } = await loadSeat(user, seatId, 'owner');
    await withTransaction(async (session) => {
      const updated = await SeatRequest.findOneAndUpdate(
        { _id: seat._id, status: 'pending' },
        { $set: { status: 'rejected', open: false, respondedAt: now() } },
        { session },
      );
      if (!updated) throw errors.conflict('This seat request is no longer pending.');
      await notifyMany([seat.riderId], 'seat.rejected', 'Your seat request was declined.', `/rides/${ride._id}`, session);
    });
  }

  // FR-10: the rider withdraws a pending request or cancels an accepted seat before departure;
  // an accepted seat is freed (BR-08 "a newly freed seat reopens the ride"). EC-16: first wins.
  async function cancelSeat(user, seatId) {
    const { seat, ride } = await loadSeat(user, seatId, 'rider');
    await withTransaction(async (session) => {
      const updated = await SeatRequest.findOneAndUpdate(
        { _id: seat._id, open: true },
        { $set: { status: 'cancelled', open: false, respondedAt: now() } },
        { session },
      );
      if (!updated) throw errors.conflict('This seat request is no longer active.');
      if (updated.status === 'accepted') {
        await RideOffer.updateOne({ _id: ride._id, acceptedSeats: { $gt: 0 } }, { $inc: { acceptedSeats: -1 } }, { session });
        await notifyMany([seat.ownerId], 'seat.cancelledByRider', 'A rider cancelled their seat on your ride. The seat is free again.', '/rides?tab=offers', session);
      }
    });
  }

  // ---- My rides ------------------------------------------------------------------------------

  async function mine(user) {
    await completion.settleForUser(user.id); // lazy settling (ADR-005)
    const offers = await RideOffer.find({ ownerId: user.id }).sort({ departureAt: -1 }).limit(20).lean();
    const offerSeats = await SeatRequest.find({ rideId: { $in: offers.map((o) => o._id) }, status: { $in: ['pending', 'accepted'] } }).lean();
    const mySeats = await SeatRequest.find({ riderId: user.id }).sort({ createdAt: -1 }).limit(30).lean();
    const rideIds = [...new Set(mySeats.map((s) => String(s.rideId)))];
    const ridesById = new Map((await RideOffer.find({ _id: { $in: rideIds } }).lean()).map((r) => [String(r._id), r]));

    const people = [...new Set([...offerSeats.map((s) => String(s.riderId)), ...[...ridesById.values()].map((r) => String(r.ownerId))])];
    const publicPeople = new Map((await profiles.getPublicProfiles(user.id, people)).map((p) => [p.userId, p]));
    const noShows = new Map(await Promise.all(offerSeats.map(async (s) => [String(s.riderId), await noShowCount(s.riderId)])));

    return {
      myNoShows: await noShowCount(user.id), // BR-24: shown to the rider too
      offers: offers.map((o) =>
        offerView(o, {
          requests: offerSeats
            .filter((s) => String(s.rideId) === String(o._id))
            .map((s) =>
              seatView(s, {
                rider: publicPeople.get(String(s.riderId)) ?? null,
                noShows: noShows.get(String(s.riderId)) ?? 0,
                completion: completionView(s, o, false),
              }),
            ),
        }),
      ),
      seats: mySeats
        .filter((s) => ridesById.has(String(s.rideId)))
        .map((s) => {
          const ride = ridesById.get(String(s.rideId));
          return seatView(s, {
            ride: offerView(ride, { owner: publicPeople.get(String(ride.ownerId)) ?? null }),
            completion: completionView(s, ride, true),
          });
        }),
    };
  }

  // ---- interfaces for other components -------------------------------------------------------

  // Contact-access provider (ADR-003, D-10): rider and owner of an accepted seat on a ride that
  // was not cancelled may see each other's contact details.
  const contactAccessProvider = {
    async hasContactAccess(viewerId, targetId) {
      const seats = await SeatRequest.find({
        status: 'accepted',
        $or: [
          { riderId: viewerId, ownerId: targetId },
          { riderId: targetId, ownerId: viewerId },
        ],
      }).lean();
      if (seats.length === 0) return false;
      return Boolean(await RideOffer.exists({ _id: { $in: seats.map((s) => s.rideId) }, status: 'active' }));
    },
    async contactUserIdsFor(viewerId) {
      const seats = await SeatRequest.find({ status: 'accepted', $or: [{ riderId: viewerId }, { ownerId: viewerId }] }).lean();
      const active = new Set(
        (await RideOffer.find({ _id: { $in: seats.map((s) => s.rideId) }, status: 'active' }).select('_id').lean()).map((r) => String(r._id)),
      );
      return new Set(
        seats.filter((s) => active.has(String(s.rideId))).map((s) => (String(s.riderId) === String(viewerId) ? String(s.ownerId) : String(s.riderId))),
      );
    },
  };

  // BR-11 / ADR-004 "Block": open seat requests between the two students on rides that have not
  // departed are cancelled (accepted seats are freed). Departed rides are untouched (HD-10).
  async function cancelUpcomingSeatsBetween(a, b, session) {
    const upcoming = await RideOffer.find({ departureAt: { $gt: now() }, status: 'active', ownerId: { $in: [a, b] } })
      .select('_id')
      .session(session)
      .lean();
    const seats = await SeatRequest.find({
      rideId: { $in: upcoming.map((r) => r._id) },
      open: true,
      $or: [
        { riderId: a, ownerId: b },
        { riderId: b, ownerId: a },
      ],
    })
      .session(session)
      .lean();
    for (const seat of seats) {
      await SeatRequest.updateOne({ _id: seat._id }, { $set: { status: 'cancelled', open: false, respondedAt: now() } }, { session });
      if (seat.status === 'accepted') {
        await RideOffer.updateOne({ _id: seat.rideId, acceptedSeats: { $gt: 0 } }, { $inc: { acceptedSeats: -1 } }, { session });
      }
    }
  }

  // Account deletion / removal (BR-12, EC-03, EC-36): upcoming rides the student offered are
  // cancelled (riders told); the student's open seats on upcoming rides are cancelled and freed
  // (owners told). Departed rides stay as history (HD-11); their seat outcomes are handled in S14.
  async function removeUpcomingForUser(userId, session) {
    await savedSearches.deleteForOwner(userId, session); // S32, BR-12
    const upcomingOwned = await RideOffer.find({ ownerId: userId, status: 'active', departureAt: { $gt: now() } }).session(session).lean();
    for (const ride of upcomingOwned) {
      await RideOffer.updateOne({ _id: ride._id }, { $set: { status: 'cancelled', cancelledAt: now() } }, { session });
      const open = await SeatRequest.find({ rideId: ride._id, open: true }).session(session).lean();
      await SeatRequest.updateMany({ rideId: ride._id, open: true }, { $set: { status: 'cancelled', open: false, respondedAt: now() } }, { session });
      await notifyMany(open.map((s) => s.riderId), 'ride.cancelled', 'A ride you had a seat request for was cancelled because the owner left the platform.', null, session);
    }

    const mySeats = await SeatRequest.find({ riderId: userId, open: true }).session(session).lean();
    const upcomingIds = new Set(
      (await RideOffer.find({ _id: { $in: mySeats.map((s) => s.rideId) }, status: 'active', departureAt: { $gt: now() } }).session(session).lean()).map((r) =>
        String(r._id),
      ),
    );
    for (const seat of mySeats.filter((s) => upcomingIds.has(String(s.rideId)))) {
      await SeatRequest.updateOne({ _id: seat._id }, { $set: { status: 'cancelled', open: false, respondedAt: now() } }, { session });
      if (seat.status === 'accepted') {
        await RideOffer.updateOne({ _id: seat.rideId, acceptedSeats: { $gt: 0 } }, { $inc: { acceptedSeats: -1 } }, { session });
        await notifyMany([seat.ownerId], 'seat.cancelledByRider', 'A rider left the platform, so their seat on your ride is free again.', '/rides?tab=offers', session);
      }
    }
  }

  // S26 (PRD D-28): trust badges for a student's profile — ride rating exactly as BR-25 shows it
  // (count; average only from three) and how many seats they completed as owner or rider.
  // Never the no-show count (BR-24) or disputes. Only for students the viewer may see (policy).
  async function reputation(user, userId) {
    if (!isObjectId(userId)) throw errors.notFound(NOT_AVAILABLE);
    if (String(userId) !== String(user.id) && !(await policy.canViewProfile(user.id, userId))) {
      throw errors.notFound(NOT_AVAILABLE);
    }
    const [exists] = await profiles.getPublicProfiles(user.id, [String(userId)]); // no profile → not found
    if (!exists) throw errors.notFound(NOT_AVAILABLE);
    const rating = (await completion.ratingSummaries([userId])).get(String(userId));
    const completedRides = await SeatRequest.countDocuments({
      outcome: 'completed',
      $or: [{ ownerId: userId }, { riderId: userId }],
    });
    return { rating, completedRides };
  }

  return {
    createSeries, // S33
    listSavedSearches: savedSearches.list,
    saveSearch: savedSearches.save,
    removeSavedSearch: savedSearches.remove,
    reputation,
    removeUpcomingForUser,
    createOffer,
    updateOffer,
    cancelOffer,
    search,
    getOne,
    requestSeat,
    acceptSeat,
    rejectSeat,
    cancelSeat,
    mine,
    noShowCount,
    contactAccessProvider,
    cancelUpcomingSeatsBetween,
  };
}

module.exports = { createRideService };
