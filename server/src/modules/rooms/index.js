// Public interface of the Rooms module (Level 3). Depends on Matching, Connections, Profiles,
// the policy and Notifications — all injected by the composition root.
const express = require('express');

const { createRoomService } = require('./room.service');
const { createRoomStats } = require('./room.stats');

function createRoomsModule(deps) {
  // + count-only stats for the admin overview (HD-40)
  const service = { ...createRoomService(deps), ...createRoomStats() };

  // HTTP layer only; mounted behind the central requireStudent middleware.
  const router = express.Router();
  router.get('/', async (req, res) => {
    res.json(await service.search(req.user, req.query));
  });
  // S32: saved searches (declared before '/:id').
  router.get('/saved-searches', async (req, res) => res.json({ searches: await service.listSavedSearches(req.user.id) }));
  router.post('/saved-searches', async (req, res) => res.status(201).json({ search: await service.saveSearch(req.user.id, req.body) }));
  router.delete('/saved-searches/:id', async (req, res) => {
    await service.removeSavedSearch(req.user.id, req.params.id);
    res.status(204).end();
  });
  router.get('/mine', async (req, res) => {
    res.json(await service.getMine(req.user.id));
  });
  router.post('/', async (req, res) => {
    res.status(201).json({ listing: await service.create(req.user, req.body) });
  });
  router.get('/:id', async (req, res) => {
    res.json({ listing: await service.getOne(req.user, req.params.id) });
  });
  router.put('/:id', async (req, res) => {
    res.json({ listing: await service.update(req.user, req.params.id, req.body) });
  });
  router.post('/:id/filled', async (req, res) => {
    await service.markFilled(req.user, req.params.id);
    res.json({ ok: true });
  });
  router.delete('/:id', async (req, res) => {
    await service.remove(req.user, req.params.id);
    res.status(204).end();
  });
  router.post('/:id/request', async (req, res) => {
    res.status(201).json({ request: await service.requestRoommate(req.user, req.params.id) });
  });

  return { service, router };
}

module.exports = { createRoomsModule };
