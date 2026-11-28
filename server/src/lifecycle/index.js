// Lifecycle coordinator — Level 5 (architecture §5.2, ADR-004).
// Handles the use cases that touch many modules: block / unblock / blocked list (S06, S19),
// admin removal (S07) and delete account (S13). It serves their endpoints, enforces their
// resource authorization, starts the transaction and only ORCHESTRATES: every consequence is
// implemented once, in the owning module, and receives the session. No feature module calls
// the coordinator.
const express = require('express');
const mongoose = require('mongoose');

const errors = require('../shared/errors');
const { withTransaction } = require('../infrastructure/transaction');

function createLifecycleCoordinator({
  config,
  auth,
  profiles,
  connections,
  rooms,
  rides,
  expenses,
  notifications,
  administration,
}) {
  const { sessionCookieName } = config.auth;

  // ---- block (BR-05, ADR-004 "Block" row) --------------------------------------------------
  // Upcoming shared ride seats are cancelled (BR-11); departed rides and Shared Expenses are
  // deliberately untouched (BR-11, HD-10). No notification is sent (HD-33).
  async function block(user, targetUserId) {
    if (String(targetUserId) === String(user.id)) {
      throw errors.badRequest('You cannot block yourself.');
    }
    if (!mongoose.Types.ObjectId.isValid(targetUserId) || !(await auth.isActiveStudent(targetUserId))) {
      throw errors.notFound('This student is no longer available.');
    }
    await withTransaction(async (session) => {
      await connections.recordBlock(user.id, targetUserId, session);
      await connections.cancelPendingBetween(user.id, targetUserId, session);
      await connections.removeConnectionsBetween(user.id, targetUserId, session);
      await rides.cancelUpcomingSeatsBetween(user.id, targetUserId, session); // BR-11
    });
    return { blocked: true };
  }

  // ---- unblock + blocked list (D-20, approved as coordinator use cases in HD-35) ------------
  async function unblock(user, targetUserId) {
    await connections.unblock(user.id, targetUserId);
    return { unblocked: true };
  }

  // Names for "students I blocked": block ids come from Connections, a name/university-only read
  // from Profiles. Composed here because neither module may read the other (ADR-004).
  async function blockedList(user) {
    const blocked = await connections.listBlockedBy(user.id);
    const identities = await profiles.getBasicIdentities(blocked.map((b) => b.userId));
    return blocked.map((b) => ({
      userId: b.userId,
      blockedAt: b.blockedAt,
      ...(identities.get(b.userId) ?? { name: 'Student no longer on the platform', university: null }),
    }));
  }

  // ---- shared deletion steps (BR-12, EC-03) — self-deletion and admin removal (EC-25) -------
  // Each consequence lives in its owning module and receives the session; this only orders them.
  async function removeStudentData(userId, session) {
    await rooms.deleteAllForOwner(userId, session); // listings + their pending requests (notified)
    await rides.removeUpcomingForUser(userId, session); // upcoming rides / seats; departed kept (EC-36)
    await rides.closeOpenSeatsFor(userId, session); // departed, still unconfirmed → Not completed (HD-11)
    await connections.removeAllForUser(userId, session); // requests, Connections, blocks
    await expenses.anonymiseUser(userId, session); // "Deleted student"; paid-by expenses frozen (BR-16)
    await profiles.deleteProfile(userId, session); // profile + photo
    await notifications.deleteAllFor(userId, session); // EC-23
  }

  // ---- delete my account (FR-02, BR-12, BR-17, D-11, AC-FR02-3) ----------------------------
  async function deleteOwnAccount(user, password) {
    await auth.confirmPassword(user.id, password);
    await withTransaction(async (session) => {
      await removeStudentData(user.id, session);
      await administration.closeReportsAbout(user.id, 'closed', session, { notifyReporters: false }); // BR-17
      await auth.deleteOwnAccount(user.id, session); // the email may register again (D-11)
    });
    return { deleted: true };
  }

  // ---- admin removal (FR-15, BR-15, EC-25, AC-FR15-1) --------------------------------------
  async function removeReportedAccount(reportId) {
    const report = await administration.getOpenReport(reportId);
    const email = await withTransaction(async (session) => {
      const removedEmail = await auth.removeAccount(report.reportedUserId, session);
      await removeStudentData(report.reportedUserId, session);
      await administration.closeReportsAbout(report.reportedUserId, 'actioned', session);
      return removedEmail;
    });
    // Only after commit: email cannot be part of a database transaction (ADR-004, HD-13).
    const emailSent = await auth.sendRemovalEmail(email);
    return { removed: true, emailSent };
  }

  // Mounted at /api/students behind requireStudent: a student acts only for themselves.
  const studentRouter = express.Router();
  studentRouter.delete('/me', async (req, res) => {
    const result = await deleteOwnAccount(req.user, req.body?.password);
    res.clearCookie(sessionCookieName, { httpOnly: true, sameSite: 'strict', path: '/' });
    res.json(result);
  });
  studentRouter.get('/blocked', async (req, res) => {
    res.json({ blocked: await blockedList(req.user) });
  });
  studentRouter.post('/:userId/block', async (req, res) => {
    res.json(await block(req.user, req.params.userId));
  });
  studentRouter.delete('/:userId/block', async (req, res) => {
    res.json(await unblock(req.user, req.params.userId));
  });

  // Mounted at /api/admin behind requireAdmin.
  const adminRouter = express.Router();
  adminRouter.post('/reports/:id/remove-account', async (req, res) => {
    res.json(await removeReportedAccount(req.params.id));
  });

  return { block, unblock, blockedList, removeReportedAccount, deleteOwnAccount, studentRouter, adminRouter };
}

module.exports = { createLifecycleCoordinator };
