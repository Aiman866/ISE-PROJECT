// Count-only figure for the admin overview (HD-40). Owned by Profiles: reads only Profiles.
const { Profile } = require('./profile.model');

function createProfileStats() {
  return { countProfiles: () => Profile.countDocuments({}) };
}

module.exports = { createProfileStats };
