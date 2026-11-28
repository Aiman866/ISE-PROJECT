// S32 (PRD D-33, HD-44 Q7): saved Ride Offer searches and their in-app alerts. Owned by Rides.
// When a ride is offered, matching saved searches get one notification each, written in the
// same transaction (ADR-004, pull model). Filters only; visibility rules apply.
const mongoose = require('mongoose');

const errors = require('../../shared/errors');

const { ObjectId } = mongoose.Schema.Types;
const rideSavedSearchSchema = new mongoose.Schema(
  {
    ownerId: { type: ObjectId, required: true, index: true },
    to: { type: String, required: true },
    date: { type: String, default: null }, // YYYY-MM-DD, Pakistan time (D-06); null = any day
    sameGender: { type: Boolean, default: false },
  },
  { timestamps: true },
);
const RideSavedSearch = mongoose.model('RideSavedSearch', rideSavedSearchSchema, 'rideSavedSearches');

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value) && String(value).length === 24;

function createRideSavedSearches({ config, profiles, policy, notifications, parseSearchQuery }) {
  const limits = config.rides;
  const view = (d) => ({ id: String(d._id), to: d.to, date: d.date, sameGender: d.sameGender, createdAt: d.createdAt });
  const localDay = (date) => new Date(date.getTime() + limits.utcOffsetMinutes * 60000).toISOString().slice(0, 10);

  async function list(userId) {
    return (await RideSavedSearch.find({ ownerId: userId }).sort({ createdAt: -1 }).lean()).map(view);
  }

  async function save(userId, body) {
    // The body is JSON, the parser expects query-string values: normalise booleans first.
    const sameGender = body?.sameGender === true || body?.sameGender === 'true' ? 'true' : undefined;
    const filters = parseSearchQuery({ ...(body ?? {}), sameGender }, limits); // validates destination, date, same-gender
    if (!filters.to) throw errors.badRequest('Choose a destination before saving a search.', { field: 'to' });
    const fields = { to: filters.to, date: body.date ? String(body.date) : null, sameGender: filters.sameGender };
    const existing = await RideSavedSearch.find({ ownerId: userId }).lean();
    if (existing.some((s) => s.to === fields.to && s.date === fields.date && s.sameGender === fields.sameGender)) {
      throw errors.conflict('You already saved this search.');
    }
    if (existing.length >= limits.maxSavedSearches) {
      throw errors.conflict(`You can keep up to ${limits.maxSavedSearches} saved searches. Delete one first.`);
    }
    return view(await RideSavedSearch.create({ ownerId: userId, ...fields }));
  }

  async function remove(userId, searchId) {
    const result = isObjectId(searchId) ? await RideSavedSearch.deleteOne({ _id: searchId, ownerId: userId }) : { deletedCount: 0 };
    if (result.deletedCount === 0) throw errors.notFound('This saved search no longer exists.');
  }

  // Called by Rides inside the offer-create transaction.
  async function alertMatches(ride, session) {
    const day = localDay(ride.departureAt);
    const matching = await RideSavedSearch.find({
      ownerId: { $ne: ride.ownerId },
      to: ride.to,
      $or: [{ date: null }, { date: day }],
    })
      .session(session)
      .lean();
    if (matching.length === 0) return;

    const people = await profiles.getProfilesForMatching([...new Set([...matching.map((s) => String(s.ownerId)), String(ride.ownerId)])]);
    const ownerGender = people.get(String(ride.ownerId))?.gender ?? null;
    const notified = new Set();
    for (const search of matching) {
      const riderId = String(search.ownerId);
      if (notified.has(riderId)) continue; // one alert per student per ride
      const gender = people.get(riderId)?.gender ?? null;
      if (search.sameGender && (!gender || gender !== ownerGender)) continue; // BR-14
      if (!(await policy.canViewProfile(riderId, String(ride.ownerId)))) continue; // blocks
      notified.add(riderId);
      await notifications.notify(
        {
          recipientId: riderId,
          type: 'ride.savedSearchMatch',
          text: `A new ride ${ride.from} → ${ride.to} on ${day} matches your saved search.`,
          link: `/rides/${ride._id}`,
        },
        session,
      );
    }
  }

  // Account deletion / removal (BR-12): saved searches go with the account.
  async function deleteForOwner(userId, session) {
    await RideSavedSearch.deleteMany({ ownerId: userId }, { session });
  }

  return { list, save, remove, alertMatches, deleteForOwner };
}

module.exports = { createRideSavedSearches, RideSavedSearch };
