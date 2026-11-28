// Count-only figures for the admin overview (HD-40). Owned by Rooms.
const { RoomListing } = require('./room.model');
const { toObjectIds } = require('../auth/auth.stats');

function createRoomStats() {
  async function countsOverview() {
    const rows = await RoomListing.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]);
    return rows.reduce((acc, r) => ({ ...acc, [r._id]: r.n }), { active: 0, filled: 0 });
  }

  async function countsByUser(userIds) {
    const active = await RoomListing.find({ ownerId: { $in: toObjectIds(userIds) }, status: 'active' }).select('ownerId').lean();
    const owners = new Set(active.map((l) => String(l.ownerId)));
    return new Map(userIds.map((id) => [String(id), { activeListing: owners.has(String(id)) }]));
  }

  return { countsOverview, countsByUser };
}

module.exports = { createRoomStats };
