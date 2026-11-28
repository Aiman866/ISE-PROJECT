// Admin overview of platform activity (HD-40). Administration only assembles numbers: every
// count is computed by the module that owns the data, through its interface (count-only).
// Approved dependencies: Authentication, Profiles, Rooms, Rides (AGENTS §4.3) plus the two
// count-only arrows added by HD-40: Connections and Shared Expenses.
const mongoose = require('mongoose');

const { Report } = require('./report.model');
const { paginate } = require('../../shared/pagination');
const errors = require('../../shared/errors');

const REPORT_STATUSES = ['open', 'dismissed', 'actioned', 'closed'];

function createAdminOverview({ config, auth, profiles, connections, rooms, rides, expenses }) {
  async function overview() {
    const [students, withProfile, conn, roomCounts, rideCounts, expenseCounts, reportRows, signups] = await Promise.all([
      auth.countStudents(),
      profiles.countProfiles(),
      connections.countsOverview(),
      rooms.countsOverview(),
      rides.countsOverview(),
      expenses.countsOverview(),
      Report.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      auth.signupsByDay(), // S30 chart, counts only
    ]);
    const reports = Object.fromEntries(REPORT_STATUSES.map((s) => [s, reportRows.find((r) => r._id === s)?.n ?? 0]));
    return {
      students: { ...students, withProfile },
      connections: conn.connections,
      requests: conn.requests,
      blocks: conn.blocks,
      reports,
      rooms: roomCounts,
      rides: rideCounts,
      expenses: expenseCounts,
      signups,
    };
  }

  // Every student with their activity counts; search by name or email; one page at a time.
  // Counts are loaded only for the students on the requested page (one query per module).
  async function students(rawQuery = {}) {
    const q = typeof rawQuery.q === 'string' ? rawQuery.q.trim().toLowerCase() : '';
    if (q.length > config.matching.searchMaxLength) throw errors.badRequest('Search text is too long.', { field: 'q' });

    const accounts = await auth.listStudentAccounts();
    const names = await profiles.getBasicIdentities(accounts.map((a) => a.id));
    const rows = accounts
      .map((a) => ({ ...a, name: names.get(a.id)?.name ?? null }))
      .filter((a) => !q || a.email.includes(q) || (a.name ?? '').toLowerCase().includes(q));
    const { items, page } = paginate(rows, rawQuery.page, config.pagination.pageSize);

    const ids = items.map((a) => a.id);
    const [conn, roomCounts, rideCounts, expenseCounts, reportRows] = await Promise.all([
      connections.countsByUser(ids),
      rooms.countsByUser(ids),
      rides.countsByUser(ids),
      expenses.countsByUser(ids),
      Report.aggregate([
        { $match: { reportedUserId: { $in: items.map((a) => new mongoose.Types.ObjectId(a.id)) } } },
        { $group: { _id: '$reportedUserId', n: { $sum: 1 } } },
      ]),
    ]);
    const reportsAgainst = new Map(reportRows.map((r) => [String(r._id), r.n]));

    return {
      page,
      students: items.map((a) => ({
        ...a,
        ...conn.get(a.id),
        ...roomCounts.get(a.id),
        ...rideCounts.get(a.id),
        ...expenseCounts.get(a.id),
        reportsAgainst: reportsAgainst.get(a.id) ?? 0,
      })),
    };
  }

  return { overview, students };
}

module.exports = { createAdminOverview };
