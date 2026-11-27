const express = require('express');

function createAuthRouter({ controller, middleware }) {
  const router = express.Router();

  router.post('/register', controller.register);
  router.post('/verify', controller.verify);
  router.post('/resend', controller.resendCode);
  router.post('/login', controller.signIn);
  router.post('/logout', controller.signOut);
  router.get('/me', middleware.requireAuth, controller.me);

  return router;
}

module.exports = { createAuthRouter };
