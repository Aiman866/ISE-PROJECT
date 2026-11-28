// Ride completion, no-shows, ratings and Ride Disputes (FR-11; BR-19, BR-23 … BR-27).
// Part of the Rides module: only Rides changes seat outcomes (architecture §6.7).
// Time rules read the injectable clock. Every transition is conditional ("only if still X"),
// so the shared settle function is idempotent: the periodic sweep and lazy settling on reads
// can both call it safely (ADR-005).
const mongoose = require('mongoose');

const { RideOffer, SeatRequest } = require('./ride.models');
const { windowFor, canMark, decideOutcome } = require('./seat.state');
const errors = require('../../shared/errors');
const { withTransaction } = require('../../infrastructure/transaction');

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value) && String(value).length === 24;

const OUTCOME_TEXT = {
  completed: 'Your ride was confirmed as completed. You can rate the ride owner for 7 days.',
  noShow: 'A ride was recorded as a no-show.',
  disputed: 'You and the other student confirmed a ride differently. The admin will decide.',
  notCompleted: 'A ride could not be confirmed by both of you, so nothing was recorded.',
};

const RIDER_MARKS = ['rode', 'didNotRide', 'ownerNoShow'];
const OWNER_MARKS = ['rode', 'noShow'];
const CHALLENGE_GROUNDS = {
  notOnRide: 'The rider was not on this ride',
  outsideRules: 'The rating was submitted outside the rules',
};

function createRideCompletion({ config, clock, profiles, notifications }) {
  const rules = config.rides;
  const now = () => clock.now();

  async function notify(recipientId, type, text, link, session) {
    await notifications.notify({ recipientId, type, text, link }, session);
  }

  // A seat takes part in confirmation only if it was still accepted at departure on a ride that
  // was not cancelled (BR-19, EC-17). A passed departure time alone never completes it (BR-23).
  const isEligible = (seat, ride) => seat.status === 'accepted' && ride && ride.status === 'active' && ride.departureAt <= now();

  // ---- the shared, idempotent settle function (ADR-005) ---------------------------------------

  async function settleSeat(seatId) {
    const seat = await SeatRequest.findById(seatId).lean();
    if (!seat) return;
    const ride = await RideOffer.findById(seat.rideId).lean();
    if (!isEligible(seat, ride)) return;
    const link = `/rides/${ride._id}`;
    const w = windowFor(ride.departureAt, rules);

    // 1. Departure notice to both, exactly once (BR-23 reminders).
    if (!seat.departureNotified) {
      await withTransaction(async (session) => {
        const claimed = await SeatRequest.findOneAndUpdate({ _id: seat._id, departureNotified: false }, { $set: { departureNotified: true } }, { session });
        if (!claimed) return;
        const text = 'Your ride has departed. Please confirm within 48 hours whether it happened.';
        await notify(seat.ownerId, 'ride.confirm', text, '/rides?tab=offers', session);
        await notify(seat.riderId, 'ride.confirm', text, link, session);
      });
    }

    // 2. One reminder after 24 hours to whoever has not marked yet.
    if (!seat.reminderSent && seat.outcome === null && now().getTime() >= w.reminderAt) {
      await withTransaction(async (session) => {
        const claimed = await SeatRequest.findOneAndUpdate({ _id: seat._id, reminderSent: false, outcome: null }, { $set: { reminderSent: true } }, { session });
        if (!claimed) return;
        const text = 'Reminder: please confirm whether your ride happened. The confirmation window closes 48 hours after departure.';
        if (!claimed.ownerMark) await notify(seat.ownerId, 'ride.reminder', text, '/rides?tab=offers', session);
        if (!claimed.riderMark) await notify(seat.riderId, 'ride.reminder', text, link, session);
      });
    }

    // 3. Outcome: completed at once when both say "rode", otherwise by the BR-23 table when the
    //    window closes. Disputed seats go to the admin automatically (BR-27).
    const fresh = await SeatRequest.findById(seat._id).lean();
    if (fresh.outcome !== null) return;
    const outcome = decideOutcome(fresh, ride.departureAt, now(), rules);
    if (!outcome) return;
    await withTransaction(async (session) => {
      const set = { outcome, outcomeAt: now() };
      if (outcome === 'completed') set.completedAt = now();
      if (outcome === 'disputed') set['dispute.status'] = 'open';
      const updated = await SeatRequest.findOneAndUpdate({ _id: seat._id, outcome: null }, { $set: set }, { session });
      if (!updated) return;
      await notify(seat.riderId, `ride.${outcome}`, OUTCOME_TEXT[outcome], link, session);
      await notify(seat.ownerId, `ride.${outcome}`, OUTCOME_TEXT[outcome], '/rides?tab=offers', session);
    });
  }

  async function settleSeats(filter) {
    const departed = await RideOffer.find({ status: 'active', departureAt: { $lte: now() } }).select('_id').lean();
    const seats = await SeatRequest.find({
      ...filter,
      rideId: { $in: departed.map((r) => r._id) },
      status: 'accepted',
      $or: [{ outcome: null }, { departureNotified: false }],
    })
      .select('_id')
      .lean();
    for (const seat of seats) await settleSeat(seat._id);
    return seats.length;
  }

  // Lazy settling for one student's view, and the periodic sweep (+ catch-up at start-up).
  const settleForUser = (userId) => settleSeats({ $or: [{ riderId: userId }, { ownerId: userId }] });
  const sweep = () => settleSeats({});

  // ---- confirmation marks (BR-23) ---------------------------------------------------------------

  async function mark(user, seatId, value) {
    const seat = isObjectId(seatId) ? await SeatRequest.findById(seatId).lean() : null;
    const isOwner = seat && String(seat.ownerId) === String(user.id);
    const isRider = seat && String(seat.riderId) === String(user.id);
    if (!seat || (!isOwner && !isRider)) throw errors.notFound('This seat is no longer available.');
    const ride = await RideOffer.findById(seat.rideId).lean();
    if (!isEligible(seat, ride)) throw errors.conflict('This ride cannot be confirmed (it was cancelled, has not departed, or the seat was not accepted).');
    await settleSeat(seat._id); // close the window first if it has already passed
    if (!canMark(ride.departureAt, now(), rules)) throw errors.conflict('The 48-hour confirmation window has closed.');

    const allowed = isOwner ? OWNER_MARKS : RIDER_MARKS;
    if (!allowed.includes(value)) throw errors.badRequest('Choose one of the confirmation options.', { field: 'mark' });
    const field = isOwner ? 'ownerMark' : 'riderMark';
    const updated = await SeatRequest.findOneAndUpdate({ _id: seat._id, outcome: null }, { $set: { [field]: value } }, { returnDocument: 'after' });
    if (!updated) throw errors.conflict('This ride has already been settled.');
    await settleSeat(seat._id); // both "rode" → completed immediately
    return SeatRequest.findById(seat._id).lean();
  }

  // ---- ratings (BR-19, BR-25, BR-26) ---------------------------------------------------------

  async function rate(user, seatId, stars) {
    const seat = isObjectId(seatId) ? await SeatRequest.findById(seatId).lean() : null;
    if (!seat || String(seat.riderId) !== String(user.id)) throw errors.notFound('This seat is no longer available.');
    await settleSeat(seat._id);
    const current = await SeatRequest.findById(seat._id).lean();
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw errors.badRequest('Choose 1 to 5 stars.', { field: 'stars' }); // BR-25
    if (current.outcome !== 'completed') throw errors.conflict('Only a ride you both confirmed as completed can be rated.'); // BR-19
    if (current.ratingRemoved) throw errors.conflict('This rating was removed by the admin and cannot be replaced.');
    if (!(await profiles.getProfileForMatching(seat.ownerId))) throw errors.conflict('The ride owner has left the platform, so no new rating can be given.'); // HD-11
    const t = now().getTime();
    if (t > new Date(current.completedAt).getTime() + rules.ratingWindowDays * DAY) {
      throw errors.conflict('The 7-day rating window has closed.'); // BR-26 (exactly 7 days is accepted)
    }

    let filter;
    let set;
    if (current.rating?.stars == null) {
      filter = { _id: seat._id, 'rating.stars': null };
      set = { 'rating.stars': stars, 'rating.givenAt': now() };
    } else {
      // One correction within 24 hours of the first rating (exactly 24 h accepted), replacing it.
      if (current.rating.correctedAt) throw errors.conflict('You have already corrected this rating once.');
      if (t > new Date(current.rating.givenAt).getTime() + rules.ratingCorrectionHours * HOUR) {
        throw errors.conflict('A rating can only be corrected within 24 hours.');
      }
      filter = { _id: seat._id, 'rating.correctedAt': null };
      set = { 'rating.stars': stars, 'rating.correctedAt': now() };
    }
    await withTransaction(async (session) => {
      const updated = await SeatRequest.findOneAndUpdate(filter, { $set: set }, { session });
      if (!updated) throw errors.conflict('This rating was just changed. Please reload.');
      await notify(seat.ownerId, 'ride.rated', 'A rider rated one of your rides.', '/rides?tab=offers', session);
    });
    return SeatRequest.findById(seat._id).lean();
  }

  // BR-25: others see the average (one decimal) only from three ratings; otherwise "New – n".
  async function ratingSummaries(ownerIds) {
    const ids = ownerIds.filter(isObjectId).map((id) => new mongoose.Types.ObjectId(String(id)));
    const rows = await SeatRequest.aggregate([
      { $match: { ownerId: { $in: ids }, 'rating.stars': { $ne: null } } },
      { $group: { _id: '$ownerId', count: { $sum: 1 }, total: { $sum: '$rating.stars' } } },
    ]);
    const map = new Map(ownerIds.map((id) => [String(id), { count: 0, average: null }]));
    for (const row of rows) {
      map.set(String(row._id), {
        count: row.count,
        average: row.count >= rules.minRatingsForAverage ? Math.round((row.total / row.count) * 10) / 10 : null,
      });
    }
    return map;
  }

  // BR-25: the owner sees each rating with its ride, but never the rider's name.
  async function ratingsReceived(user) {
    const seats = await SeatRequest.find({ ownerId: user.id, $or: [{ 'rating.stars': { $ne: null } }, { ratingRemoved: true }] })
      .sort({ 'rating.givenAt': -1 })
      .lean();
    const rides = new Map((await RideOffer.find({ _id: { $in: seats.map((s) => s.rideId) } }).lean()).map((r) => [String(r._id), r]));
    return seats.map((s) => {
      const ride = rides.get(String(s.rideId));
      return {
        seatId: String(s._id),
        ride: ride ? { from: ride.from, to: ride.to, departureAt: ride.departureAt } : null,
        stars: s.rating?.stars ?? null,
        removed: s.ratingRemoved,
        givenAt: s.rating?.givenAt ?? null,
        challenge: s.challenge?.status ?? null,
        canChallenge:
          !s.ratingRemoved && !s.challenge?.status && s.rating?.givenAt && now().getTime() <= new Date(s.rating.givenAt).getTime() + rules.challengeWindowDays * DAY,
      };
    });
  }

  // ---- Ride Disputes (BR-27) ------------------------------------------------------------------

  async function challengeRating(user, seatId, ground) {
    const seat = isObjectId(seatId) ? await SeatRequest.findById(seatId).lean() : null;
    if (!seat || String(seat.ownerId) !== String(user.id) || seat.rating?.stars == null) throw errors.notFound('This rating is no longer available.');
    if (!CHALLENGE_GROUNDS[ground]) throw errors.badRequest('Choose one of the two factual grounds. A low score alone is not a ground.', { field: 'ground' });
    if (now().getTime() > new Date(seat.rating.givenAt).getTime() + rules.challengeWindowDays * DAY) {
      throw errors.conflict('A rating can only be challenged within 7 days.');
    }
    const updated = await SeatRequest.findOneAndUpdate(
      { _id: seat._id, 'challenge.status': null },
      { $set: { 'challenge.status': 'open', 'challenge.ground': ground, 'challenge.createdAt': now() } },
    );
    if (!updated) throw errors.conflict('This rating has already been challenged once.');
  }

  // Admin queue (with lazy settling so newly disputed seats appear).
  async function listDisputes() {
    await sweep();
    const seats = await SeatRequest.find({ $or: [{ 'dispute.status': 'open' }, { 'challenge.status': 'open' }] }).sort({ updatedAt: -1 }).lean();
    const rides = new Map((await RideOffer.find({ _id: { $in: seats.map((s) => s.rideId) } }).lean()).map((r) => [String(r._id), r]));
    // BR-25: the admin sees who rated; a student who left shows as "Deleted student".
    const names = await profiles.getBasicIdentities(seats.flatMap((s) => [s.ownerId, s.riderId]));
    const nameOf = (id) => names.get(String(id))?.name ?? 'Deleted student';
    return seats.map((s) => {
      const ride = rides.get(String(s.rideId));
      return {
        seatId: String(s._id),
        kind: s.dispute?.status === 'open' ? 'confirmation' : 'challenge',
        ownerName: nameOf(s.ownerId),
        riderName: nameOf(s.riderId),
        ride: ride ? { from: ride.from, to: ride.to, departureAt: ride.departureAt } : null,
        ownerId: String(s.ownerId),
        riderId: String(s.riderId),
        ownerMark: s.ownerMark,
        riderMark: s.riderMark,
        stars: s.rating?.stars ?? null,
        ground: s.challenge?.ground ? CHALLENGE_GROUNDS[s.challenge.ground] : null,
      };
    });
  }

  async function decideConfirmation(seatId, decision) {
    const outcomes = { completed: 'completed', noShow: 'noShow', notDetermined: 'notCompleted' };
    if (!outcomes[decision]) throw errors.badRequest('Choose Confirm completed, Confirm no-show or Not determined.', { field: 'decision' });
    if (!isObjectId(seatId)) throw errors.notFound('This dispute is no longer available.');
    await settleSeat(seatId); // lazy settle on change too (ADR-005)
    await withTransaction(async (session) => {
      const set = { outcome: outcomes[decision], outcomeAt: now(), 'dispute.status': 'decided', 'dispute.decision': decision, 'dispute.decidedAt': now() };
      if (decision === 'completed') set.completedAt = now(); // a new 7-day rating window from the decision
      const seat = await SeatRequest.findOneAndUpdate({ _id: seatId, 'dispute.status': 'open' }, { $set: set }, { session });
      if (!seat) throw errors.conflict('This dispute has already been decided.');
      const text = `The admin decided a ride dispute: ${decision === 'completed' ? 'completed' : decision === 'noShow' ? 'no-show' : 'not determined'}.`;
      await notify(seat.ownerId, 'ride.disputeDecided', text, '/rides?tab=offers', session);
      await notify(seat.riderId, 'ride.disputeDecided', text, `/rides/${seat.rideId}`, session);
    });
  }

  async function decideChallenge(seatId, decision) {
    if (!['keep', 'remove'].includes(decision)) throw errors.badRequest('Choose Keep rating or Remove rating.', { field: 'decision' });
    if (!isObjectId(seatId)) throw errors.notFound('This dispute is no longer available.');
    await withTransaction(async (session) => {
      const set = { 'challenge.status': decision === 'keep' ? 'kept' : 'removed', 'challenge.decidedAt': now() };
      if (decision === 'remove') Object.assign(set, { 'rating.stars': null, ratingRemoved: true });
      const seat = await SeatRequest.findOneAndUpdate({ _id: seatId, 'challenge.status': 'open' }, { $set: set }, { session });
      if (!seat) throw errors.conflict('This challenge has already been decided.');
      const text = `The admin reviewed a challenged rating: ${decision === 'keep' ? 'the rating was kept' : 'the rating was removed'}.`;
      await notify(seat.ownerId, 'ride.challengeDecided', text, '/rides?tab=offers', session);
      await notify(seat.riderId, 'ride.challengeDecided', text, `/rides/${seat.rideId}`, session);
    });
  }

  // HD-11: when a student leaves after departure, their seats still waiting for confirmation end
  // as Not completed (inside the coordinator's transaction). Ratings already given stay.
  async function closeOpenSeatsFor(userId, session) {
    const departed = await RideOffer.find({ departureAt: { $lte: now() } }).select('_id').session(session).lean();
    await SeatRequest.updateMany(
      { rideId: { $in: departed.map((r) => r._id) }, status: 'accepted', outcome: null, $or: [{ riderId: userId }, { ownerId: userId }] },
      { $set: { outcome: 'notCompleted', outcomeAt: now() } },
      { session },
    );
  }

  return {
    settleSeat,
    settleForUser,
    sweep,
    mark,
    rate,
    ratingSummaries,
    ratingsReceived,
    challengeRating,
    listDisputes,
    decideConfirmation,
    decideChallenge,
    closeOpenSeatsFor,
  };
}

module.exports = { createRideCompletion, CHALLENGE_GROUNDS };
