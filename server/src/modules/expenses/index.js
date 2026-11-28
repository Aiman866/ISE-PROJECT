// Public interface of the Shared Expenses module (Level 3). Depends on Connections and
// Notifications (injected).
const express = require('express');

const { createExpenseService } = require('./expense.service');
const { createExpenseStats } = require('./expense.stats');

function createExpensesModule(deps) {
  // + count-only stats for the admin overview (HD-40)
  const service = { ...createExpenseService(deps), ...createExpenseStats() };

  // HTTP layer only; mounted behind the central requireStudent middleware.
  const router = express.Router();
  router.get('/', async (req, res) => res.json({ expenses: await service.listMine(req.user.id) }));
  router.get('/settle-up', async (req, res) => res.json(await service.settleUp(req.user.id))); // S27 (before /:id)
  router.post('/', async (req, res) => res.status(201).json({ expense: await service.create(req.user, req.body) }));
  router.get('/:id', async (req, res) => res.json({ expense: await service.getOne(req.user.id, req.params.id) }));
  router.put('/:id', async (req, res) => res.json({ expense: await service.update(req.user, req.params.id, req.body) }));
  router.delete('/:id', async (req, res) => {
    await service.remove(req.user, req.params.id);
    res.status(204).end();
  });
  router.post('/:id/shares/:userId/paid', async (req, res) =>
    res.json({ expense: await service.markPaid(req.user, req.params.id, req.params.userId) }),
  );

  return { service, router };
}

module.exports = { createExpensesModule };
