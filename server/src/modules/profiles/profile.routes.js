const express = require('express');

// Mounted behind the central requireStudent middleware in app.js.
// The photo route has its own, larger body limit (registered in app.js before the global parser).
function createProfileRouter({ controller }) {
  const router = express.Router();

  router.get('/options', controller.options);
  router.get('/me', controller.getMine);
  router.put('/me', controller.saveMine);
  router.get('/me/photo', controller.getMyPhoto);
  router.put('/me/photo', controller.setMyPhoto);
  router.delete('/me/photo', controller.removeMyPhoto);
  // Other students' profiles — after the "/me" routes so "me" is never read as an id.
  router.get('/', controller.getStudents); // ?ids=a,b,c (bulk, policy-guarded)
  router.get('/:userId', controller.getStudent);
  router.get('/:userId/photo', controller.getStudentPhoto);

  return router;
}

module.exports = { createProfileRouter };
