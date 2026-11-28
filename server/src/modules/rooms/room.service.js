// Room Listings (FR-06, FR-07, BR-06, BR-14, BR-21.3, EC-09, EC-10).
// Level 3: depends on Matching, Connections, Profiles, the policy and Notifications (injected).
// Never writes Connection Requests itself — it asks Connections (architecture §6.6).
const mongoose = require('mongoose');

const { RoomListing } = require('./room.model');
const { createRoomSavedSearches } = require('./room.savedSearch');
const { validateListingInput, parseSearchQuery, todayIn } = require('./room.validation');
const errors = require('../../shared/errors');
const { withTransaction } = require('../../infrastructure/transaction');
const { paginate } = require('../../shared/pagination');

const DUPLICATE_KEY = 11000;
const NO_LONGER_AVAILABLE = 'This listing is no longer available.';
const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value) && String(value).length === 24;

const toListingView = (doc, owner = null, score = null, breakdown = null) => ({
  id: String(doc._id),
  ownerId: String(doc.ownerId),
  location: doc.location,
  rentShare: doc.rentShare,
  moveInDate: doc.moveInDate,
  placesAvailable: doc.placesAvailable,
  amenities: doc.amenities ?? [],
  listingFor: doc.listingFor ?? 'Anyone',
  status: doc.status,
  createdAt: doc.createdAt,
  ...(owner && { owner }),
  score, // whole percent, or null = "Match Score not available" (BR-21.3)
  ...(breakdown && { breakdown }), // S24: per-field explanation from the Matching engine
});

function createRoomService({ config, clock, profiles, matching, connections, policy, notifications }) {
  const limits = config.rooms;
  const savedSearches = createRoomSavedSearches({ config, profiles, policy, notifications, parseSearchQuery }); // S32

  // ---- managing my listing (FR-07) ----------------------------------------------------------

  async function getMine(userId) {
    const docs = await RoomListing.find({ ownerId: userId }).sort({ createdAt: -1 }).limit(10).lean();
    return {
      active: docs.find((d) => d.status === 'active') ? toListingView(docs.find((d) => d.status === 'active')) : null,
      filled: docs.filter((d) => d.status === 'filled').map((d) => toListingView(d)),
    };
  }

  async function create(user, body) {
    if (!(await profiles.getProfileForMatching(user.id))) {
      throw errors.conflict('Create your profile before listing a room.');
    }
    const fields = validateListingInput(body, limits, clock.now());
    try {
      // S32: the listing and the saved-search alerts it triggers are written together.
      const doc = await withTransaction(async (session) => {
        const [created] = await RoomListing.create([{ ownerId: user.id, ...fields }], { session });
        await savedSearches.alertMatches(created, session);
        return created;
      });
      return toListingView(doc);
    } catch (err) {
      if (err.code === DUPLICATE_KEY) {
        throw errors.conflict('You already have an active listing. Only one active listing is allowed — edit it or mark it filled.');
      }
      throw err;
    }
  }

  async function findOwned(user, listingId) {
    const doc = isObjectId(listingId) ? await RoomListing.findById(listingId) : null;
    if (!doc || String(doc.ownerId) !== String(user.id)) throw errors.notFound(NO_LONGER_AVAILABLE);
    return doc;
  }

  async function update(user, listingId, body) {
    const doc = await findOwned(user, listingId);
    if (doc.status !== 'active') throw errors.conflict('A filled listing cannot be edited.');
    Object.assign(doc, validateListingInput(body, limits, clock.now()));
    await doc.save();
    return toListingView(doc);
  }

  // BR-06 / ADR-004 "Mark a Room Listing filled": status, cancelled requests and their
  // notifications commit together.
  async function closeListing(listingId, session, mutate) {
    await mutate();
    const senders = await connections.cancelPendingForListing(listingId, session);
    for (const senderId of senders) {
      await notifications.notify(
        {
          recipientId: senderId,
          type: 'room.unavailable',
          text: 'A room listing you sent a roommate request for is no longer available. Your request was cancelled.',
          link: '/rooms',
        },
        session,
      );
    }
  }

  async function markFilled(user, listingId) {
    await findOwned(user, listingId);
    await withTransaction((session) =>
      closeListing(listingId, session, async () => {
        const updated = await RoomListing.findOneAndUpdate(
          { _id: listingId, ownerId: user.id, status: 'active' },
          { $set: { status: 'filled', filledAt: clock.now() } },
          { session },
        );
        if (!updated) throw errors.conflict('This listing is already filled.');
      }),
    );
  }

  async function remove(user, listingId) {
    await findOwned(user, listingId);
    await withTransaction((session) =>
      closeListing(listingId, session, async () => {
        const result = await RoomListing.deleteOne({ _id: listingId, ownerId: user.id }, { session });
        if (result.deletedCount === 0) throw errors.notFound(NO_LONGER_AVAILABLE);
      }),
    );
  }

  // ---- search (FR-06) -----------------------------------------------------------------------

  async function search(user, rawQuery) {
    const filters = parseSearchQuery(rawQuery, limits);
    const query = { status: 'active', ownerId: { $ne: user.id } };
    if (filters.budget) query.rentShare = { $lte: filters.budget };
    if (filters.location) query.location = filters.location;
    if (filters.amenities.length > 0) query.amenities = { $all: filters.amenities }; // S31
    // S31 (HD-44 Q3): a girls-only / boys-only listing is hidden from students of the other gender;
    // a seeker without a profile (gender unknown) sees only 'Anyone' listings.
    const seekerGender = (await profiles.getProfileForMatching(user.id))?.gender ?? null;
    // Listings created before S31 have no `listingFor` field: they count as 'Anyone'.
    query.$or = [{ listingFor: { $in: ['Anyone', ...(seekerGender ? [seekerGender] : [])] } }, { listingFor: { $exists: false } }];
    const docs = await RoomListing.find(query).sort({ createdAt: -1 }).lean();

    // Students hidden by the policy (blocks) never appear; one lookup for all owners.
    const visibleOwners = new Set(await policy.filterVisible(user.id, docs.map((d) => String(d.ownerId))));
    let listers = [...(await profiles.getProfilesForMatching([...visibleOwners])).values()];

    if (filters.sameGender) {
      const seeker = await profiles.getProfileForMatching(user.id);
      if (!seeker) throw errors.conflict('Create your profile to use the same-gender limit.');
      listers = listers.filter((l) => l.gender === seeker.gender); // BR-14
    }

    // Listers in "newest listing first" order, so listings without a score keep that order.
    const listingByOwner = new Map(docs.map((d) => [String(d.ownerId), d]));
    listers.sort((a, b) => listingByOwner.get(b.userId).createdAt - listingByOwner.get(a.userId).createdAt);

    // S34: facts for the optional Best fit — rent and days until move-in, from the server clock (D-06).
    const today = Date.parse(`${todayIn(limits.timeZone, clock.now())}T00:00:00Z`);
    const facts = new Map(
      listers.map((l) => {
        const doc = listingByOwner.get(l.userId);
        return [l.userId, { rent: doc.rentShare, daysToMoveIn: Math.round((Date.parse(`${doc.moveInDate}T00:00:00Z`) - today) / 86400000) }];
      }),
    );
    const { seekerComplete, ranked: allRanked } = await matching.rankListers(user.id, listers, { facts, budget: filters.budget, sort: filters.sort });
    // One page of the ranked order (S21); profiles are loaded only for that page.
    const { items: ranked, page } = paginate(allRanked, rawQuery?.page, config.pagination.pageSize);
    const owners = new Map(
      (await profiles.getPublicProfiles(user.id, ranked.map((r) => r.userId))).map((p) => [p.userId, p]),
    );

    return {
      seekerComplete,
      sort: filters.sort,
      page,
      listings: ranked
        .filter((r) => owners.has(r.userId))
        .map((r) => ({ ...toListingView(listingByOwner.get(r.userId), owners.get(r.userId), r.score, r.breakdown), ...(r.bestFit && { bestFit: r.bestFit }) })),
    };
  }

  // Latest details of one active listing (EC-09).
  async function getOne(user, listingId) {
    const doc = isObjectId(listingId) ? await RoomListing.findById(listingId).lean() : null;
    if (!doc || doc.status !== 'active') throw errors.notFound(NO_LONGER_AVAILABLE);
    if (String(doc.ownerId) === String(user.id)) return toListingView(doc);
    if (!(await policy.canViewProfile(user.id, doc.ownerId))) throw errors.notFound(NO_LONGER_AVAILABLE);
    const [owner] = await profiles.getPublicProfiles(user.id, [String(doc.ownerId)]);
    return toListingView(doc, owner ?? null);
  }

  // FR-06 / AC-FR06-3: a roommate request that records this listing (D-08), created by Connections.
  async function requestRoommate(user, listingId) {
    const doc = isObjectId(listingId) ? await RoomListing.findById(listingId).lean() : null;
    if (!doc || doc.status !== 'active') throw errors.notFound(NO_LONGER_AVAILABLE);
    if (String(doc.ownerId) === String(user.id)) throw errors.badRequest('This is your own listing.');
    if ((doc.listingFor ?? 'Anyone') !== 'Anyone') {
      const seeker = await profiles.getProfileForMatching(user.id);
      if (seeker?.gender !== doc.listingFor) throw errors.notFound(NO_LONGER_AVAILABLE); // S31, HD-44 Q3
    }
    return connections.sendRequest(user, { recipientId: String(doc.ownerId), category: 'roommate', listingId: doc._id });
  }

  // Account deletion / removal (BR-12, called by the Lifecycle coordinator inside its
  // transaction): each listing's pending requests are cancelled with notice, then the listings go.
  async function deleteAllForOwner(userId, session) {
    await savedSearches.deleteForOwner(userId, session); // S32, BR-12
    const listings = await RoomListing.find({ ownerId: userId }).session(session).lean();
    for (const listing of listings) {
      await closeListing(listing._id, session, async () => {
        await RoomListing.deleteOne({ _id: listing._id }, { session });
      });
    }
  }

  return {
    listSavedSearches: savedSearches.list,
    saveSearch: savedSearches.save,
    removeSavedSearch: savedSearches.remove,
    getMine,
    create, update, markFilled, remove, search, getOne, requestRoommate, deleteAllForOwner };
}

module.exports = { createRoomService };
