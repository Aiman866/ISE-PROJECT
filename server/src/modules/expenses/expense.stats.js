// Count-only figures for the admin overview (HD-40). Owned by Shared Expenses. Totals only,
// never who owes whom.
const { SharedExpense } = require('./expense.model');
const { toObjectIds } = require('../auth/auth.stats');

function createExpenseStats() {
  async function countsOverview() {
    const [rows, owed] = await Promise.all([
      SharedExpense.aggregate([{ $group: { _id: '$status', n: { $sum: 1 }, total: { $sum: '$total' } } }]),
      SharedExpense.aggregate([
        { $unwind: '$shares' },
        { $match: { 'shares.isPayer': false, 'shares.paid': false } },
        { $group: { _id: null, sum: { $sum: '$shares.amount' } } },
      ]),
    ]);
    const get = (status) => rows.find((r) => r._id === status) ?? { n: 0, total: 0 };
    return {
      count: get('open').n + get('settled').n,
      open: get('open').n,
      settled: get('settled').n,
      totalPkr: get('open').total + get('settled').total,
      outstandingPkr: owed[0]?.sum ?? 0,
    };
  }

  // Number of bills each student takes part in (as payer or participant).
  async function countsByUser(userIds) {
    const ids = toObjectIds(userIds);
    const rows = await SharedExpense.aggregate([
      { $match: { 'shares.userId': { $in: ids } } },
      { $unwind: '$shares' },
      { $match: { 'shares.userId': { $in: ids } } },
      { $group: { _id: '$shares.userId', n: { $sum: 1 } } },
    ]);
    const map = new Map(userIds.map((id) => [String(id), { bills: 0 }]));
    for (const r of rows) map.get(String(r._id)).bills = r.n;
    return map;
  }

  return { countsOverview, countsByUser };
}

module.exports = { createExpenseStats };
