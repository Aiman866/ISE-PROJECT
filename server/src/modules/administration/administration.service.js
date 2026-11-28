// Reports (FR-05, BR-13, BR-17) and admin functions (FR-15).
// Level 4: may depend on Authentication, Profiles, Rooms, Rides, Notifications (injected).
// Reads with admin authority — never through student visibility rules.
const mongoose = require('mongoose');

const { Report } = require('./report.model');
const errors = require('../../shared/errors');
const { withTransaction } = require('../../infrastructure/transaction');

const DUPLICATE_KEY = 11000;
const REVIEWED_TEXT = 'Your report was reviewed by the admin. Thank you for helping keep the platform safe.';

function createAdministrationService({ config, auth, notifications }) {
  const { reasonMinLength, reasonMaxLength } = config.reports;

  // ---- students: submit a report ------------------------------------------------------------

  // Nothing is returned that could identify anyone, and the reported student is not told
  // (BR-13). Reporting works even after a block (BR-17).
  async function submitReport(user, { reportedUserId, reason } = {}) {
    if (String(reportedUserId) === String(user.id)) {
      throw errors.badRequest('You cannot report yourself.', { field: 'reportedUserId' });
    }
    if (!mongoose.Types.ObjectId.isValid(reportedUserId) || !(await auth.isActiveStudent(reportedUserId))) {
      throw errors.notFound('This student is no longer available.');
    }
    const text = typeof reason === 'string' ? reason.trim() : '';
    if (text.length < reasonMinLength || text.length > reasonMaxLength) {
      throw errors.badRequest(`Please describe the problem in ${reasonMinLength}–${reasonMaxLength} characters.`, {
        field: 'reason',
      });
    }
    try {
      const report = await Report.create({ reporterId: user.id, reportedUserId, reason: text });
      return { id: report._id.toString(), status: report.status };
    } catch (err) {
      if (err.code === DUPLICATE_KEY) {
        throw errors.conflict('You already have an open report about this student. The admin will review it.');
      }
      throw err;
    }
  }

  // ---- admin: review reports ----------------------------------------------------------------

  // Admin view: includes the reporter (admins may see it; students never can).
  async function listReports() {
    const reports = await Report.find().sort({ status: -1, createdAt: -1 }).limit(200).lean();
    const accounts = await auth.getAccountSummaries(
      [...new Set(reports.flatMap((r) => [String(r.reporterId), String(r.reportedUserId)]))],
    );
    const account = (id) => accounts.get(String(id)) ?? { id: String(id), email: null, status: 'deleted' };
    return reports.map((r) => ({
      id: r._id.toString(),
      reason: r.reason,
      status: r.status,
      createdAt: r.createdAt,
      reviewedAt: r.reviewedAt,
      reporter: account(r.reporterId),
      reported: account(r.reportedUserId),
    }));
  }

  // Used by the Lifecycle coordinator before an admin removal.
  async function getOpenReport(reportId) {
    const report = mongoose.Types.ObjectId.isValid(reportId) ? await Report.findById(reportId).lean() : null;
    if (!report) throw errors.notFound('Report not found.');
    if (report.status !== 'open') throw errors.conflict('This report has already been reviewed.');
    return { id: String(report._id), reportedUserId: String(report.reportedUserId) };
  }

  // AC-FR15-3: the reported account stays unchanged; the reporter is told it was reviewed.
  async function dismissReport(reportId) {
    await getOpenReport(reportId);
    await withTransaction(async (session) => {
      const report = await Report.findOneAndUpdate(
        { _id: reportId, status: 'open' },
        { $set: { status: 'dismissed', reviewedAt: new Date() } },
        { session, returnDocument: 'after' },
      );
      if (!report) throw errors.conflict('This report has already been reviewed.');
      await notifications.notify(
        { recipientId: report.reporterId, type: 'report.reviewed', text: REVIEWED_TEXT },
        session,
      );
    });
  }

  // Admin removal (called by the Lifecycle coordinator inside its transaction): every open
  // report about the removed student is closed as actioned and each reporter is told.
  async function closeReportsAbout(userId, status, session, { notifyReporters = true } = {}) {
    const open = await Report.find({ reportedUserId: userId, status: 'open' }).session(session).lean();
    await Report.updateMany(
      { reportedUserId: userId, status: 'open' },
      { $set: { status, reviewedAt: new Date() } },
      { session },
    );
    if (notifyReporters) {
      for (const report of open) {
        await notifications.notify(
          { recipientId: report.reporterId, type: 'report.reviewed', text: REVIEWED_TEXT },
          session,
        );
      }
    }
    return open.length;
  }

  // ---- admin: allowed email endings (owned by Authentication) --------------------------------

  const listEndings = () => auth.listAllowedEndings();
  const addEnding = (input) => auth.addAllowedEnding(input);
  const removeEnding = (ending) => auth.removeAllowedEnding(ending);

  return {
    submitReport,
    listReports,
    getOpenReport,
    dismissReport,
    closeReportsAbout,
    listEndings,
    addEnding,
    removeEnding,
  };
}

module.exports = { createAdministrationService };
