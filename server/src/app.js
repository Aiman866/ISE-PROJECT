// Composition root: builds the Express app and wires modules with their dependencies.
// Dependencies (config, clock, mailer) are passed in so tests can replace them.
const fs = require('fs');
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');

const { createAuthModule } = require('./modules/auth');
const { createProfilesModule } = require('./modules/profiles');
const { createMatchingModule } = require('./modules/matching');
const { createNotificationsModule } = require('./modules/notifications');
const { createConnectionsModule } = require('./modules/connections');
const { createAdministrationModule } = require('./modules/administration');
const { createRoomsModule } = require('./modules/rooms');
const { createRidesModule } = require('./modules/rides');
const { createExpensesModule } = require('./modules/expenses');
const { createLifecycleCoordinator } = require('./lifecycle');
const { createContactVisibilityPolicy } = require('./policy/contactVisibility');
const { errorHandler, notFoundHandler } = require('./shared/errorHandler');

const CLIENT_BUILD_DIR = path.resolve(__dirname, '../../client/dist');

function createApp({ config, clock, mailer }) {
  const app = express();
  app.disable('x-powered-by');
  // Photo uploads (base64 data URL, ≤200 KB image) get a larger limit; everything else 100 KB.
  app.use('/api/profiles/me/photo', express.json({ limit: '300kb' }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // Level 0 first, then upwards; each module receives only what the dependency table allows
  // (ADR-004). Connections registers its block and contact-access providers with the policy;
  // Rides (S11) will register another contact-access provider.
  const policy = createContactVisibilityPolicy();
  const auth = createAuthModule({ config, clock, mailer }); // L1
  const notifications = createNotificationsModule(); // L1
  const profiles = createProfilesModule({ config, policy }); // L1
  const matching = createMatchingModule({ config, profiles: profiles.service, policy }); // L2
  const connections = createConnectionsModule({
    auth: auth.service,
    policy,
    notifications: notifications.service,
  }); // L2
  const rooms = createRoomsModule({
    config,
    clock,
    profiles: profiles.service,
    matching: matching.service,
    connections: connections.service,
    policy,
    notifications: notifications.service,
  }); // L3
  const rides = createRidesModule({
    config,
    clock,
    profiles: profiles.service,
    policy,
    notifications: notifications.service,
  }); // L3
  const expenses = createExpensesModule({
    config,
    clock,
    connections: connections.service,
    notifications: notifications.service,
  }); // L3
  const administration = createAdministrationModule({
    config,
    auth: auth.service,
    notifications: notifications.service,
    profiles: profiles.service,
    rooms: rooms.service,
    rides: rides.service,
    // HD-40: count-only arrows approved by the team (admin overview).
    connections: connections.service,
    expenses: expenses.service,
  }); // L4
  const lifecycle = createLifecycleCoordinator({
    config,
    auth: auth.service,
    profiles: profiles.service,
    connections: connections.service,
    rooms: rooms.service,
    rides: rides.service,
    expenses: expenses.service,
    notifications: notifications.service,
    administration: administration.service,
  }); // L5

  // Public auth routes; everything else passes the central authentication middleware here.
  const { requireStudent, requireAdmin } = auth.middleware;
  app.use('/api/auth', auth.router);
  app.use('/api/profiles', requireStudent, profiles.router);
  app.use('/api/matches', requireStudent, matching.router);
  app.use('/api/connections', requireStudent, connections.router);
  app.use('/api/notifications', requireStudent, notifications.router);
  app.use('/api/rooms', requireStudent, rooms.router);
  app.use('/api/rides', requireStudent, rides.router);
  app.use('/api/expenses', requireStudent, expenses.router);
  app.use('/api/reports', requireStudent, administration.studentRouter);
  app.use('/api/students', requireStudent, lifecycle.studentRouter);
  app.use('/api/admin', requireAdmin, administration.adminRouter, lifecycle.adminRouter, rides.adminRouter);

  app.use('/api', notFoundHandler);

  // Serve the built React app from the same origin (no CORS needed, architecture §14).
  if (fs.existsSync(CLIENT_BUILD_DIR)) {
    app.use(express.static(CLIENT_BUILD_DIR));
    app.get('/{*path}', (_req, res) => res.sendFile(path.join(CLIENT_BUILD_DIR, 'index.html')));
  }

  app.use(errorHandler);

  return {
    app,
    policy,
    lifecycle,
    modules: { auth, notifications, profiles, matching, connections, rooms, rides, expenses, administration },
  };
}

module.exports = { createApp };
