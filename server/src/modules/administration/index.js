// Public interface of the Administration module (Level 4).
// Two routers: one for students (submit a report), one for the admin (review + email endings).
// "Remove account" is served by the Lifecycle coordinator (it touches many modules).
const express = require('express');

const { createAdministrationService } = require('./administration.service');
const { createAdminOverview } = require('./overview');

function createAdministrationModule({ config, auth, notifications, profiles, connections, rooms, rides, expenses }) {
  const service = createAdministrationService({ config, auth, notifications });
  const overview = createAdminOverview({ config, auth, profiles, connections, rooms, rides, expenses });

  // Mounted at /api/reports behind requireStudent.
  const studentRouter = express.Router();
  studentRouter.post('/', async (req, res) => {
    res.status(201).json({ report: await service.submitReport(req.user, req.body) });
  });

  // Mounted at /api/admin behind requireAdmin.
  const adminRouter = express.Router();
  adminRouter.get('/overview', async (req, res) => res.json(await overview.overview())); // HD-40
  adminRouter.get('/students', async (req, res) => res.json(await overview.students(req.query))); // HD-40
  adminRouter.get('/reports', async (req, res) => {
    res.json({ reports: await service.listReports() });
  });
  adminRouter.post('/reports/:id/dismiss', async (req, res) => {
    await service.dismissReport(req.params.id);
    res.json({ ok: true });
  });
  adminRouter.get('/email-endings', async (req, res) => {
    res.json({ endings: await service.listEndings() });
  });
  adminRouter.post('/email-endings', async (req, res) => {
    res.status(201).json({ ending: await service.addEnding(req.body) });
  });
  adminRouter.delete('/email-endings/:ending', async (req, res) => {
    await service.removeEnding(req.params.ending);
    res.status(204).end();
  });

  return { service, studentRouter, adminRouter };
}

module.exports = { createAdministrationModule };
