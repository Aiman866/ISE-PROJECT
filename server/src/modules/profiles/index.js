// Public interface of the Profiles module (Level 1). Depends only on the Contact Visibility
// policy, which is injected by the composition root.
const { createProfileService } = require('./profile.service');
const { createProfileController } = require('./profile.controller');
const { createProfileRouter } = require('./profile.routes');
const { createProfileStats } = require('./profile.stats');

function createProfilesModule({ config, policy }) {
  // + count-only stats for the admin overview (HD-40)
  const service = { ...createProfileService({ config, policy }), ...createProfileStats() };
  const controller = createProfileController({ service });
  const router = createProfileRouter({ controller });

  return { service, router };
}

module.exports = { createProfilesModule };
