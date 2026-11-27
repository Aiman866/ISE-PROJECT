// Count-only figures for the admin overview (HD-40). Owned by Authentication: reads only Users.
const mongoose = require('mongoose');

const { User } = require('./auth.models');

function createAuthStats({ config, clock } = {}) {
  // S30 (PRD D-31): new student accounts per day (Pakistan time) for the last N days, counts only.
  async function signupsByDay() {
    const days = config.admin.signupChartDays;
    const tz = config.admin.chartTimeZone;
    const dayKey = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(date); // YYYY-MM-DD
    const today = clock.now();
    const keys = Array.from({ length: days }, (_, i) => dayKey(new Date(today.getTime() - (days - 1 - i) * 86400000)));
    const since = new Date(today.getTime() - days * 86400000);
    const rows = await User.aggregate([
      { $match: { role: 'student', createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } }, n: { $sum: 1 } } },
    ]);
    const counts = new Map(rows.map((r) => [r._id, r.n]));
    return keys.map((day) => ({ day, n: counts.get(day) ?? 0 }));
  }

  async function countStudents() {
    const rows = await User.aggregate([
      { $match: { role: 'student' } },
      { $group: { _id: { status: '$status', university: '$university' }, n: { $sum: 1 } } },
    ]);
    const out = { total: 0, verified: 0, unverified: 0, removed: 0, byUniversity: {} };
    for (const { _id, n } of rows) {
      out.total += n;
      out[_id.status] = (out[_id.status] ?? 0) + n;
      if (_id.status === 'verified' && _id.university) out.byUniversity[_id.university] = (out.byUniversity[_id.university] ?? 0) + n;
    }
    return out;
  }

  // Every student account (newest first) for the admin's student table: no passwords or codes.
  async function listStudentAccounts() {
    const users = await User.find({ role: 'student' }).select('email status university createdAt').sort({ createdAt: -1 }).lean();
    return users.map((u) => ({ id: String(u._id), email: u.email, status: u.status, university: u.university, registeredAt: u.createdAt }));
  }

  return { countStudents, listStudentAccounts, signupsByDay };
}

// Shared by the stats helpers: valid ids as ObjectIds for aggregation matches.
const toObjectIds = (ids) => ids.filter((id) => mongoose.Types.ObjectId.isValid(id)).map((id) => new mongoose.Types.ObjectId(String(id)));

module.exports = { createAuthStats, toObjectIds };
