// Notifications module (Level 1, FR-14). Depends on nothing.
// Other modules raise notifications only through `notify`, inside their own transaction
// (pass the session) so the change and its notification are saved together (ADR-004 §3.4).
// Pull model: students read the list when they open it — no push channel (EC-23).
const express = require('express');
const mongoose = require('mongoose');

const { Notification } = require('./notification.model');
const { badRequest } = require('../../shared/errors');

const toView = (doc) => ({
  id: doc._id.toString(),
  type: doc.type,
  text: doc.text,
  link: doc.link,
  createdAt: doc.createdAt,
});

function createNotificationService() {
  async function notify({ recipientId, type, text, link = null }, session) {
    await Notification.create([{ recipientId, type, text, link }], { session });
  }

  async function listFor(userId) {
    const docs = await Notification.find({ recipientId: userId }).sort({ createdAt: -1 }).limit(100).lean();
    return docs.map(toView);
  }

  // EC-24: only the notifications the student actually saw are cleared.
  async function clear(userId, ids) {
    if (!Array.isArray(ids) || ids.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      throw badRequest('Send the ids of the notifications to clear.', { field: 'ids' });
    }
    await Notification.deleteMany({ recipientId: userId, _id: { $in: ids } });
  }

  // EC-23: a deleted or removed account's notifications go with it (Lifecycle coordinator).
  async function deleteAllFor(userId, session) {
    await Notification.deleteMany({ recipientId: userId }, { session });
  }

  return { notify, listFor, clear, deleteAllFor };
}

function createNotificationsModule() {
  const service = createNotificationService();

  // HTTP layer only; mounted behind the central requireStudent middleware.
  const router = express.Router();
  router.get('/', async (req, res) => {
    res.json({ notifications: await service.listFor(req.user.id) });
  });
  router.post('/clear', async (req, res) => {
    await service.clear(req.user.id, req.body?.ids);
    res.status(204).end();
  });

  return { service, router };
}

module.exports = { createNotificationsModule };
