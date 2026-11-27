// Public interface of the Matching module (Level 2). Depends on Profiles and the policy only.
const express = require('express');

const { createMatchingService } = require('./matching.service');

function createMatchingModule({ config, profiles, policy }) {
  const service = createMatchingService({ config, profiles, policy });

  // HTTP layer only; mounted behind the central requireStudent middleware.
  const router = express.Router();
  router.get('/groups', async (req, res) => res.json(await service.findGroups(req.user, req.query))); // S35
  router.get('/', async (req, res) => {
    res.json(await service.findMatches(req.user, req.query));
  });

  return { service, router };
}

module.exports = { createMatchingModule };
