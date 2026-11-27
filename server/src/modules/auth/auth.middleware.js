// Central authentication middleware (ADR-003, NFR-03). Mounted once at the entry point;
// it authenticates and tells a verified student from an admin. Resource-level permissions
// stay inside each module.
const { unauthorized, forbidden } = require('../../shared/errors');

function createAuthMiddleware({ service, config }) {
  const cookieName = config.auth.sessionCookieName;

  async function authenticate(req) {
    const user = await service.resolveSession(req.cookies?.[cookieName]);
    if (!user) throw unauthorized();
    req.user = user;
  }

  async function requireAuth(req, res, next) {
    await authenticate(req);
    next();
  }

  function requireRole(role) {
    return async (req, res, next) => {
      await authenticate(req);
      if (req.user.role !== role) {
        throw forbidden('You do not have access to this page.');
      }
      next();
    };
  }

  return {
    requireAuth,
    requireStudent: requireRole('student'),
    requireAdmin: requireRole('admin'),
  };
}

module.exports = { createAuthMiddleware };
