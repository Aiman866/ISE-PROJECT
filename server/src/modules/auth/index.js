// Public interface of the Authentication module (Level 1). Other modules and the app
// import only from this file — never the models.
const { createAuthService } = require('./auth.service');
const { createAuthController } = require('./auth.controller');
const { createAuthMiddleware } = require('./auth.middleware');
const { createAuthRouter } = require('./auth.routes');
const { createAuthStats } = require('./auth.stats');

function createAuthModule({ config, clock, mailer }) {
  // + count-only stats for the admin overview (HD-40)
  const service = { ...createAuthService({ config, clock, mailer }), ...createAuthStats({ config, clock }) };
  const controller = createAuthController({ service, config });
  const middleware = createAuthMiddleware({ service, config });
  const router = createAuthRouter({ controller, middleware });

  return { service, middleware, router };
}

module.exports = { createAuthModule };
