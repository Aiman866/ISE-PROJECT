// Public interface of the Rides module (Level 3). Depends on Profiles, the policy and
// Notifications (injected). Registers its contact-access provider with the policy.
const express = require('express');

const { createRideService } = require('./ride.service');
const { createRideCompletion } = require('./ride.completion');
const { createRideStats } = require('./ride.stats');

function createRidesModule(deps) {
  const completion = createRideCompletion(deps);
  // + count-only stats for the admin overview (HD-40)
  const service = { ...createRideService({ ...deps, completion }), ...completion, ...createRideStats(deps) };
  deps.policy.registerContactAccessProvider(service.contactAccessProvider);

  // ADR-005: periodic sweep with a native timer, plus one catch-up run at start-up. Started by
  // server.js only (tests drive the clock and call settle functions directly).
  function startSweep() {
    const run = () => completion.sweep().catch((err) => console.error('Ride sweep failed:', err.message));
    run();
    const timer = setInterval(run, deps.config.rides.sweepIntervalSeconds * 1000);
    timer.unref();
    return () => clearInterval(timer);
  }

  // HTTP layer only; mounted behind the central requireStudent middleware.
  const router = express.Router();
  router.get('/', async (req, res) => res.json(await service.search(req.user, req.query)));
  router.get('/mine', async (req, res) => res.json(await service.mine(req.user)));
  // S32: saved searches (declared before '/:id').
  router.get('/saved-searches', async (req, res) => res.json({ searches: await service.listSavedSearches(req.user.id) }));
  router.post('/saved-searches', async (req, res) => res.status(201).json({ search: await service.saveSearch(req.user.id, req.body) }));
  router.delete('/saved-searches/:id', async (req, res) => {
    await service.removeSavedSearch(req.user.id, req.params.id);
    res.status(204).end();
  });
  router.get('/ratings/received', async (req, res) => res.json({ ratings: await service.ratingsReceived(req.user) }));
  router.get('/reputation/:userId', async (req, res) => res.json(await service.reputation(req.user, req.params.userId))); // S26
  router.post('/', async (req, res) => res.status(201).json({ ride: await service.createOffer(req.user, req.body) }));
  router.post('/series', async (req, res) => res.status(201).json(await service.createSeries(req.user, req.body))); // S33
  router.post('/seats/:seatId/accept', async (req, res) => res.json({ seat: await service.acceptSeat(req.user, req.params.seatId) }));
  router.post('/seats/:seatId/reject', async (req, res) => {
    await service.rejectSeat(req.user, req.params.seatId);
    res.json({ ok: true });
  });
  router.post('/seats/:seatId/cancel', async (req, res) => {
    await service.cancelSeat(req.user, req.params.seatId);
    res.json({ ok: true });
  });
  // S14–S16: confirmation, rating, rating challenge.
  router.post('/seats/:seatId/mark', async (req, res) => {
    await service.mark(req.user, req.params.seatId, req.body?.mark);
    res.json({ ok: true });
  });
  router.post('/seats/:seatId/rating', async (req, res) => {
    await service.rate(req.user, req.params.seatId, Number(req.body?.stars));
    res.json({ ok: true });
  });
  router.post('/seats/:seatId/challenge', async (req, res) => {
    await service.challengeRating(req.user, req.params.seatId, req.body?.ground);
    res.json({ ok: true });
  });
  router.get('/:id', async (req, res) => res.json({ ride: await service.getOne(req.user, req.params.id) }));
  router.put('/:id', async (req, res) => res.json({ ride: await service.updateOffer(req.user, req.params.id, req.body) }));
  router.post('/:id/cancel', async (req, res) => {
    await service.cancelOffer(req.user, req.params.id);
    res.json({ ok: true });
  });
  router.post('/:id/seats', async (req, res) => res.status(201).json({ seat: await service.requestSeat(req.user, req.params.id) }));

  // Admin Ride Disputes (BR-27, AC-FR15-4/5); mounted at /api/admin behind requireAdmin.
  const adminRouter = express.Router();
  adminRouter.get('/disputes', async (req, res) => res.json({ disputes: await service.listDisputes() }));
  adminRouter.post('/disputes/:seatId/confirmation', async (req, res) => {
    await service.decideConfirmation(req.params.seatId, req.body?.decision);
    res.json({ ok: true });
  });
  adminRouter.post('/disputes/:seatId/challenge', async (req, res) => {
    await service.decideChallenge(req.params.seatId, req.body?.decision);
    res.json({ ok: true });
  });

  return { service, router, adminRouter, startSweep };
}

module.exports = { createRidesModule };
