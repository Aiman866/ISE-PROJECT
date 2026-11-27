// Public interface of the Connections module (Level 2). Depends on Authentication, the policy
// and Notifications (injected). Registers its contact-access provider with the policy.
const express = require('express');

const { createConnectionService } = require('./connection.service');
const { createConnectionStats } = require('./connection.stats');

function createConnectionsModule({ auth, policy, notifications }) {
  // + count-only stats for the admin overview (HD-40)
  const service = { ...createConnectionService({ auth, policy, notifications }), ...createConnectionStats() };
  policy.registerContactAccessProvider(service.contactAccessProvider);
  policy.registerBlockProvider(service.blockProvider);

  // HTTP layer only; mounted behind the central requireStudent middleware.
  const router = express.Router();

  router.post('/requests', async (req, res) => {
    res.status(201).json({ request: await service.sendRequest(req.user, req.body) });
  });
  router.get('/requests', async (req, res) => {
    res.json(await service.listPendingRequests(req.user.id));
  });
  router.post('/requests/:id/accept', async (req, res) => {
    res.json({ connection: await service.accept(req.user, req.params.id) });
  });
  router.post('/requests/:id/reject', async (req, res) => {
    await service.reject(req.user, req.params.id);
    res.json({ ok: true });
  });
  router.post('/requests/:id/withdraw', async (req, res) => {
    await service.withdraw(req.user, req.params.id);
    res.json({ ok: true });
  });
  router.get('/', async (req, res) => {
    res.json({ connections: await service.listConnections(req.user.id) });
  });
  router.delete('/with/:userId/:category', async (req, res) => {
    await service.removeConnection(req.user, req.params.userId, req.params.category);
    res.status(204).end();
  });
  router.get('/with/:userId', async (req, res) => {
    res.json(await service.relationshipWith(req.user.id, req.params.userId));
  });

  return { service, router };
}

module.exports = { createConnectionsModule };
