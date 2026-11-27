// HTTP layer only: read the request, call the service, shape the response and session cookie.

function createAuthController({ service, config }) {
  const { sessionCookieName, sessionDays } = config.auth;

  const cookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.isProduction,
    path: '/',
  };

  function startSession(res, user) {
    res.cookie(sessionCookieName, service.createSessionToken(user), {
      ...cookieOptions,
      maxAge: sessionDays * 24 * 60 * 60 * 1000,
    });
  }

  return {
    async register(req, res) {
      const result = await service.register(req.body ?? {});
      res.status(201).json(result);
    },

    async verify(req, res) {
      const user = await service.verify(req.body ?? {});
      startSession(res, user);
      res.json({ user });
    },

    async resendCode(req, res) {
      const result = await service.resendCode(req.body ?? {});
      res.json(result);
    },

    async signIn(req, res) {
      const user = await service.signIn(req.body ?? {});
      startSession(res, user);
      res.json({ user });
    },

    signOut(req, res) {
      res.clearCookie(sessionCookieName, cookieOptions);
      res.status(204).end();
    },

    me(req, res) {
      res.json({ user: req.user });
    },
  };
}

module.exports = { createAuthController };
