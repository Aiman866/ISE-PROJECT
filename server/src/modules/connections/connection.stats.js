// Count-only figures for the admin overview (HD-40). Owned by Connections. Only numbers leave
// this module, never who is connected to whom.
const { ConnectionRequest, Connection, Block, CATEGORIES } = require('./connection.models');
const { toObjectIds } = require('../auth/auth.stats');

const zeroCategories = () => Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
const byCategory = (rows) => rows.reduce((acc, r) => ({ ...acc, [r._id]: r.n }), zeroCategories());

function createConnectionStats() {
  async function countsOverview() {
    const [connections, requests, blocks] = await Promise.all([
      Connection.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }]),
      ConnectionRequest.aggregate([{ $match: { status: 'pending' } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
      Block.countDocuments({}),
    ]);
    const c = byCategory(connections);
    return { connections: { ...c, total: CATEGORIES.reduce((s, k) => s + c[k], 0) }, requests: byCategory(requests), blocks };
  }

  // One aggregation per collection for the whole page of students (no per-student queries).
  async function countsByUser(userIds) {
    const ids = toObjectIds(userIds);
    const [connections, sent, received, blocks] = await Promise.all([
      Connection.aggregate([
        { $match: { userIds: { $in: ids } } },
        { $unwind: '$userIds' },
        { $match: { userIds: { $in: ids } } },
        { $group: { _id: { user: '$userIds', category: '$category' }, n: { $sum: 1 } } },
      ]),
      ConnectionRequest.aggregate([{ $match: { status: 'pending', senderId: { $in: ids } } }, { $group: { _id: '$senderId', n: { $sum: 1 } } }]),
      ConnectionRequest.aggregate([{ $match: { status: 'pending', recipientId: { $in: ids } } }, { $group: { _id: '$recipientId', n: { $sum: 1 } } }]),
      Block.aggregate([{ $match: { blockerId: { $in: ids } } }, { $group: { _id: '$blockerId', n: { $sum: 1 } } }]),
    ]);
    const map = new Map(userIds.map((id) => [String(id), { connections: zeroCategories(), pendingRequests: 0, blocksMade: 0 }]));
    for (const r of connections) map.get(String(r._id.user)).connections[r._id.category] = r.n;
    for (const r of [...sent, ...received]) map.get(String(r._id)).pendingRequests += r.n;
    for (const r of blocks) map.get(String(r._id)).blocksMade = r.n;
    return map;
  }

  return { countsOverview, countsByUser };
}

module.exports = { createConnectionStats };
