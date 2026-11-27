// Profiles business rules (FR-02, BR-02, BR-21) and the read interface other modules use.
// Level 1: depends only on the Contact Visibility policy (injected), imports no feature module.
const mongoose = require('mongoose');

const { Profile } = require('./profile.model');
const { validateProfileInput } = require('./profile.validation');
const { parsePhotoDataUrl } = require('./photo.validation');
const { notFound } = require('../../shared/errors');
const options = require('../../config/optionLists');

// ---- BR-21: which fields each match category needs ---------------------------------------

const CATEGORY_FIELDS = {
  friend: ['interests', 'availability'],
  studyPartner: ['degree', 'semester', 'studyHabit', 'availability'],
  roommate: ['budget', 'preferredLocation', 'cleanliness', 'sleepHabit', 'smoking'],
};

const FIELD_LABELS = {
  interests: 'Interests',
  availability: 'Availability',
  degree: 'Degree',
  semester: 'Semester',
  studyHabit: 'Study habit',
  budget: 'Budget',
  preferredLocation: 'Preferred area',
  cleanliness: 'Cleanliness',
  sleepHabit: 'Sleep habit',
  smoking: 'Smoking',
};

const ROOMMATE_FIELDS = new Set(CATEGORY_FIELDS.roommate);
const filled = (value) => value !== null && value !== undefined && value !== '';

// Interests and availability count as filled only with at least one choice (BR-21.4).
function isFieldFilled(profile, field) {
  const value = ROOMMATE_FIELDS.has(field) ? profile.roommate?.[field] : profile[field];
  return Array.isArray(value) ? value.length > 0 : filled(value);
}

function missingFields(profile, category) {
  return CATEGORY_FIELDS[category].filter((field) => !isFieldFilled(profile, field)).map((f) => FIELD_LABELS[f]);
}

function categoryCompleteness(profile) {
  return Object.fromEntries(
    Object.keys(CATEGORY_FIELDS).map((category) => [category, missingFields(profile, category).length === 0]),
  );
}

// S25 (PRD D-27): profile strength = share of the matching fields (every category's fields,
// BR-21) plus the optional photo that are filled; tips name the missing fields per category.
// Decided here, where the BR-21 field lists live — the client only displays it.
const STRENGTH_FIELDS = [...new Set(Object.values(CATEGORY_FIELDS).flat())];

function profileStrength(profile) {
  const items = [
    ...STRENGTH_FIELDS.map((field) => ({ key: field, label: FIELD_LABELS[field], done: isFieldFilled(profile, field) })),
    { key: 'photo', label: 'Profile photo', done: (profile.photoVersion ?? 0) > 0 },
  ];
  const done = items.filter((i) => i.done).length;
  return {
    percent: Math.floor((done * 200 + items.length) / (items.length * 2)), // whole percent, half-up
    items,
    tips: Object.keys(CATEGORY_FIELDS)
      .map((category) => ({ category, missing: missingFields(profile, category) }))
      .filter((tip) => tip.missing.length > 0),
  };
}

// ---- views --------------------------------------------------------------------------------

const roommateView = (doc) => ({
  budget: doc.roommate?.budget ?? null,
  preferredLocation: doc.roommate?.preferredLocation ?? null,
  cleanliness: doc.roommate?.cleanliness ?? null,
  sleepHabit: doc.roommate?.sleepHabit ?? null,
  smoking: doc.roommate?.smoking ?? null,
});

const photoUrlFor = (doc, path) => (doc.photoVersion > 0 ? `${path}?v=${doc.photoVersion}` : null);

// The owner's own view, including their own contact number.
function toOwnProfile(doc) {
  return {
    matchReadiness: categoryCompleteness(doc),
    strength: profileStrength(doc), // S25
    memberSince: doc.registeredAt ?? null, // S26
    userId: doc.userId.toString(),
    university: doc.university,
    name: doc.name,
    gender: doc.gender,
    degree: doc.degree,
    semester: doc.semester,
    contactNumber: doc.contactNumber,
    interests: doc.interests,
    availability: doc.availability,
    studyHabit: doc.studyHabit,
    roommate: roommateView(doc),
    photoUrl: photoUrlFor(doc, '/api/profiles/me/photo'),
    updatedAt: doc.updatedAt,
  };
}

// What another verified student may see (NFR-03): never the contact number or the email.
function toPublicProfile(doc) {
  const userId = doc.userId.toString();
  return {
    userId,
    university: doc.university,
    name: doc.name,
    degree: doc.degree,
    semester: doc.semester,
    interests: doc.interests,
    availability: doc.availability,
    studyHabit: doc.studyHabit,
    roommate: roommateView(doc),
    photoUrl: photoUrlFor(doc, `/api/profiles/${userId}/photo`),
    memberSince: doc.registeredAt ?? null, // S26 trust badge (PRD D-28)
  };
}

// Fields Matching needs; never the contact number or photo bytes.
const MATCH_PROJECTION =
  'userId university name gender degree semester interests availability studyHabit roommate registeredAt photoVersion';

function toMatchProfile(doc) {
  return {
    ...doc,
    userId: doc.userId.toString(),
    // Profiles created before S03 have no registeredAt: fall back to the account id's timestamp.
    registeredAt: doc.registeredAt ?? new mongoose.Types.ObjectId(doc.userId).getTimestamp(),
    photoUrl: photoUrlFor(doc, `/api/profiles/${doc.userId}/photo`),
  };
}

const NO_LONGER_AVAILABLE = 'This profile is no longer available.';

// User text used in a regular expression is escaped so ".*" or "(" are matched literally.
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value) && String(value).length === 24;

function createProfileService({ config, policy }) {
  const limits = config.profile;

  function getOptions() {
    return {
      genders: options.GENDERS,
      degrees: options.DEGREES,
      semesters: { min: limits.semesterMin, max: limits.semesterMax },
      interests: options.INTERESTS,
      days: options.DAYS,
      dayParts: options.DAY_PARTS,
      studyHabits: options.STUDY_HABITS,
      areas: options.AREAS,
      roomAmenities: options.ROOM_AMENITIES, // S31
      listingFor: options.LISTING_FOR, // S31
      sleepHabits: options.SLEEP_HABITS,
      limits: {
        nameMinLength: limits.nameMinLength,
        nameMaxLength: limits.nameMaxLength,
        budgetMin: limits.budgetMin,
        budgetMax: limits.budgetMax,
        cleanlinessMin: limits.cleanlinessMin,
        cleanlinessMax: limits.cleanlinessMax,
      },
    };
  }

  // ---- own profile ------------------------------------------------------------------------

  async function getOwnProfile(userId) {
    const doc = await Profile.findOne({ userId });
    if (!doc) throw notFound('You have not created your profile yet.');
    return toOwnProfile(doc);
  }

  // Creates the profile on first save, updates it afterwards. University and registration date
  // are taken from the signed-in account only when the profile is created (BR-02, BR-22).
  async function saveOwnProfile(user, input) {
    const fields = validateProfileInput(input, limits, {
      university: user.university,
      email: user.email,
    });
    const doc = await Profile.findOneAndUpdate(
      { userId: user.id },
      {
        $set: fields,
        $setOnInsert: { userId: user.id, university: user.university, registeredAt: user.registeredAt ?? null },
      },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );
    return toOwnProfile(doc);
  }

  // ---- photo (HD-28) ----------------------------------------------------------------------

  async function setOwnPhoto(userId, dataUrl) {
    const photo = parsePhotoDataUrl(dataUrl, limits);
    const doc = await Profile.findOneAndUpdate(
      { userId },
      { $set: { photo }, $inc: { photoVersion: 1 } },
      { returnDocument: 'after' },
    );
    if (!doc) throw notFound('Create your profile before adding a photo.');
    return toOwnProfile(doc);
  }

  async function removeOwnPhoto(userId) {
    const doc = await Profile.findOneAndUpdate(
      { userId },
      { $unset: { photo: 1 }, $set: { photoVersion: 0 } },
      { returnDocument: 'after' },
    );
    if (!doc) throw notFound('You have not created your profile yet.');
    return toOwnProfile(doc);
  }

  async function readPhoto(userId) {
    const doc = await Profile.findOne({ userId }).select('+photo.data +photo.contentType');
    if (!doc?.photo?.data) throw notFound('No photo.');
    return { data: doc.photo.data, contentType: doc.photo.contentType };
  }

  const getOwnPhoto = (userId) => readPhoto(userId);

  // ---- other students (always through the Contact Visibility policy) ----------------------

  async function assertVisible(viewerId, targetUserId) {
    if (!isObjectId(targetUserId) || !(await policy.canViewProfile(viewerId, targetUserId))) {
      throw notFound(NO_LONGER_AVAILABLE);
    }
  }

  // The contact number is added only when the policy says so (accepted Connection or seat),
  // evaluated now — so revoking access takes effect immediately (NFR-03, ADR-003).
  async function getPublicProfile(viewerId, targetUserId) {
    await assertVisible(viewerId, targetUserId);
    const doc = await Profile.findOne({ userId: targetUserId });
    if (!doc) throw notFound(NO_LONGER_AVAILABLE);
    const view = toPublicProfile(doc);
    if (await policy.canViewContact(viewerId, targetUserId)) view.contactNumber = doc.contactNumber;
    return view;
  }

  // Bulk read for lists (connections, requests): visible students only, contact where allowed.
  async function getPublicProfiles(viewerId, userIds) {
    const ids = [...new Set((userIds ?? []).map(String))].filter(isObjectId).slice(0, 50);
    const visible = await policy.filterVisible(viewerId, ids);
    const [docs, contactIds] = await Promise.all([
      Profile.find({ userId: { $in: visible } }),
      policy.contactVisibleIds(viewerId, visible),
    ]);
    return docs.map((doc) => {
      const view = toPublicProfile(doc);
      if (contactIds.has(view.userId)) view.contactNumber = doc.contactNumber;
      return view;
    });
  }

  async function getPublicPhoto(viewerId, targetUserId) {
    await assertVisible(viewerId, targetUserId);
    return readPhoto(targetUserId);
  }

  // ---- interface for Matching (S03) and Rooms (S08) --------------------------------------

  async function getProfileForMatching(userId) {
    const doc = await Profile.findOne({ userId }).select(MATCH_PROJECTION).lean();
    return doc ? toMatchProfile(doc) : null;
  }

  // Bulk version for Room Listing search: one query for all listers (NFR-02). Returns a Map by
  // user id; students without a profile are simply absent.
  async function getProfilesForMatching(userIds) {
    const ids = [...new Set(userIds.map(String))].filter(isObjectId);
    const docs = await Profile.find({ userId: { $in: ids } }).select(MATCH_PROJECTION).lean();
    return new Map(docs.map((doc) => [String(doc.userId), toMatchProfile(doc)]));
  }

  // One query: every other profile that matches the optional filters. Completeness for the
  // category (BR-21.2) is then checked with the same rule used everywhere else.
  async function findMatchCandidates({ excludeUserId, category, degree, semester, gender, nameQuery }) {
    const query = { userId: { $ne: excludeUserId } };
    if (degree) query.degree = degree;
    if (semester) query.semester = semester;
    if (gender) query.gender = gender; // BR-14 same-gender limit
    // D-22: case-insensitive "name contains"; the text is escaped so it is matched literally.
    if (nameQuery) query.name = { $regex: escapeRegExp(nameQuery), $options: 'i' };
    const docs = await Profile.find(query).select(MATCH_PROJECTION).lean();
    return docs.filter((doc) => missingFields(doc, category).length === 0).map(toMatchProfile);
  }

  // Minimal identity (name + university only — no photo, no contact) for lists the owner of a
  // relationship is entitled to see even when the policy hides the profile, e.g. "students I
  // blocked" (D-20). Not exposed as an HTTP route; used by the Lifecycle coordinator.
  async function getBasicIdentities(userIds) {
    const ids = [...new Set(userIds.map(String))].filter(isObjectId);
    const docs = await Profile.find({ userId: { $in: ids } }).select('userId name university').lean();
    return new Map(docs.map((d) => [String(d.userId), { name: d.name, university: d.university }]));
  }

  // ---- account deletion / removal (BR-12, EC-25) — called by the Lifecycle coordinator ------

  async function deleteProfile(userId, session) {
    await Profile.deleteOne({ userId }, { session });
  }

  return {
    getOptions,
    getOwnProfile,
    saveOwnProfile,
    setOwnPhoto,
    removeOwnPhoto,
    getOwnPhoto,
    getPublicProfile,
    getPublicProfiles,
    getPublicPhoto,
    getProfileForMatching,
    getProfilesForMatching,
    findMatchCandidates,
    missingFields,
    fieldLabels: FIELD_LABELS, // S24: display names for the Match Score breakdown
    deleteProfile,
    getBasicIdentities,
  };
}

module.exports = { createProfileService, categoryCompleteness, missingFields };
