// S32 (PRD D-33, HD-44 Q7): saved Room Listing searches and their in-app alerts. Owned by Rooms.
// When a listing is created, matching saved searches get one notification each, written in the
// same transaction (ADR-004, pull model). Filters only — never scores; visibility rules apply.
const mongoose = require('mongoose');

const errors = require('../../shared/errors');

const { ObjectId } = mongoose.Schema.Types;
const roomSavedSearchSchema = new mongoose.Schema(
  {
    ownerId: { type: ObjectId, required: true, index: true },
    budget: { type: Number, default: null },
    location: { type: String, default: null },
    sameGender: { type: Boolean, default: false },
    amenities: { type: [String], default: [] },
  },
  { timestamps: true },
);
const RoomSavedSearch = mongoose.model('RoomSavedSearch', roomSavedSearchSchema, 'roomSavedSearches');

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value) && String(value).length === 24;
const sameFilters = (a, b) =>
  a.budget === b.budget && a.location === b.location && a.sameGender === b.sameGender && [...a.amenities].sort().join() === [...b.amenities].sort().join();

function createRoomSavedSearches({ config, profiles, policy, notifications, parseSearchQuery }) {
  const limits = config.rooms;
  const view = (d) => ({
    id: String(d._id),
    budget: d.budget,
    location: d.location,
    sameGender: d.sameGender,
    amenities: d.amenities,
    createdAt: d.createdAt,
  });

  async function list(userId) {
    return (await RoomSavedSearch.find({ ownerId: userId }).sort({ createdAt: -1 }).lean()).map(view);
  }

  async function save(userId, body) {
    const amenities = Array.isArray(body?.amenities) ? body.amenities.join(',') : body?.amenities;
    // The body is JSON, the parser expects query-string values: normalise booleans first.
    const sameGender = body?.sameGender === true || body?.sameGender === 'true' ? 'true' : undefined;
    const filters = parseSearchQuery({ ...body, amenities, sameGender }, limits);
    if (!filters.budget && !filters.location && filters.amenities.length === 0) {
      throw errors.badRequest('Choose a budget, an area or an amenity before saving a search.');
    }
    const existing = await RoomSavedSearch.find({ ownerId: userId }).lean();
    if (existing.some((s) => sameFilters(s, filters))) throw errors.conflict('You already saved this search.');
    if (existing.length >= limits.maxSavedSearches) {
      throw errors.conflict(`You can keep up to ${limits.maxSavedSearches} saved searches. Delete one first.`);
    }
    return view(await RoomSavedSearch.create({ ownerId: userId, ...filters }));
  }

  async function remove(userId, searchId) {
    const result = isObjectId(searchId) ? await RoomSavedSearch.deleteOne({ _id: searchId, ownerId: userId }) : { deletedCount: 0 };
    if (result.deletedCount === 0) throw errors.notFound('This saved search no longer exists.');
  }

  // Called by Rooms inside the listing-create transaction.
  async function alertMatches(listing, session) {
    const candidates = await RoomSavedSearch.find({
      ownerId: { $ne: listing.ownerId },
      $and: [{ $or: [{ budget: null }, { budget: { $gte: listing.rentShare } }] }, { $or: [{ location: null }, { location: listing.location }] }],
    })
      .session(session)
      .lean();
    const matching = candidates.filter((s) => s.amenities.every((a) => listing.amenities.includes(a)));
    if (matching.length === 0) return;

    const people = await profiles.getProfilesForMatching([...new Set([...matching.map((s) => String(s.ownerId)), String(listing.ownerId)])]);
    const listerGender = people.get(String(listing.ownerId))?.gender ?? null;
    const notified = new Set();
    for (const search of matching) {
      const seekerId = String(search.ownerId);
      if (notified.has(seekerId)) continue; // one alert per student per listing
      const gender = people.get(seekerId)?.gender ?? null;
      if (listing.listingFor !== 'Anyone' && gender !== listing.listingFor) continue; // D-32
      if (search.sameGender && (!gender || gender !== listerGender)) continue; // BR-14
      if (!(await policy.canViewProfile(seekerId, String(listing.ownerId)))) continue; // blocks
      notified.add(seekerId);
      await notifications.notify(
        {
          recipientId: seekerId,
          type: 'room.savedSearchMatch',
          text: `A new room in ${listing.location} (PKR ${listing.rentShare.toLocaleString()}/month) matches your saved search.`,
          link: '/rooms',
        },
        session,
      );
    }
  }

  // Account deletion / removal (BR-12): saved searches go with the account.
  async function deleteForOwner(userId, session) {
    await RoomSavedSearch.deleteMany({ ownerId: userId }, { session });
  }

  return { list, save, remove, alertMatches, deleteForOwner };
}

module.exports = { createRoomSavedSearches, RoomSavedSearch };
