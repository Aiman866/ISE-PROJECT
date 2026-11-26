// Central configuration (ASR-11, AGENTS.md §11).
// Every changeable business value lives here as a named value — no magic numbers in modules.
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env'), quiet: true });

const env = process.env.NODE_ENV || 'development';

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name} (see .env.example)`);
  }
  return value;
}

function list(value) {
  return (value || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

const config = {
  env,
  isProduction: env === 'production',
  port: Number(process.env.PORT) || 4000,

  mongo: {
    url: required('MONGO_URL'),
    // Tests use a separate database on the same Atlas cluster (context review D4).
    dbName: env === 'test' ? 'verified_student_platform_test' : 'verified_student_platform',
  },

  auth: {
    jwtSecret: required('JWT_SECRET'),
    sessionCookieName: 'session',
    sessionDays: 7,
    // Lower cost in tests only, to keep the suite fast; same algorithm.
    bcryptRounds: env === 'test' ? 4 : 10,
    passwordMinLength: 8,
  },

  // PRD D-15 (OQ-12): code values.
  verification: {
    codeLength: 6,
    codeValidityMinutes: 10,
    maxWrongAttempts: 5,
    resendWaitSeconds: 60,
  },

  // PRD D-03: profile input limits.
  profile: {
    nameMinLength: 2,
    nameMaxLength: 60,
    semesterMin: 1,
    semesterMax: 8,
    budgetMin: 1000,
    budgetMax: 200000,
    cleanlinessMin: 1,
    cleanlinessMax: 5,
    contactNumberPattern: /^03\d{9}$/,
    // Optional photo (HD-28, revises PRD D-12): resized in the browser, stored with the profile.
    photoMaxBytes: 200 * 1024,
    photoTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },

  // PRD D-03: Room Listing limits (FR-07).
  rooms: {
    maxSavedSearches: 5, // S32 (PRD D-33)
    rentMin: 1000,
    rentMax: 200000,
    placesMin: 1,
    placesMax: 10,
    timeZone: 'Asia/Karachi', // PRD D-06: dates are entered and compared in Pakistan time
  },

  // Ride Offers (FR-08, PRD D-03, D-06).
  rides: {
    maxSavedSearches: 5, // S32 (PRD D-33)
    seriesMaxWeeks: 4, // S33 (PRD D-34, HD-44 Q4)
    seatsMin: 1,
    seatsMax: 6,
    utcOffsetMinutes: 300, // Pakistan Standard Time, UTC+5, no daylight saving
    // BR-23 … BR-27 (client-confirmed CD-06 … CD-12): named values, never magic numbers.
    confirmationWindowHours: 48,
    reminderAfterHours: 24,
    ratingWindowDays: 7,
    ratingCorrectionHours: 24,
    challengeWindowDays: 7,
    minRatingsForAverage: 3,
    sweepIntervalSeconds: 60, // periodic settle sweep (ADR-005)
  },

  // Shared Expenses (FR-12, PRD D-03).
  expenses: {
    totalMin: 1,
    totalMax: 1000000,
    titleMinLength: 2,
    titleMaxLength: 80,
    maxParticipants: 20,
  },

  // S21 (HD-39): results per page for Matches, Room Listing and Ride Offer search.
  pagination: {
    pageSize: 10,
  },

  // PRD D-03: report reason length.
  reports: {
    reasonMinLength: 10,
    reasonMaxLength: 500,
  },

  // BR-20 / BR-22 (client-confirmed CD-01..CD-05). Fields are listed in BR-22 tie-break order,
  // which is also descending weight. Weights per category add up to 100.
  matching: {
    categories: {
      friend: [
        { field: 'interests', weight: 70 },
        { field: 'availability', weight: 30 },
      ],
      studyPartner: [
        { field: 'studyHabit', weight: 35 },
        { field: 'availability', weight: 30 },
        { field: 'degree', weight: 20 },
        { field: 'semester', weight: 15 },
      ],
      roommate: [
        { field: 'preferredLocation', weight: 25 },
        { field: 'budget', weight: 25 },
        { field: 'cleanliness', weight: 20 },
        { field: 'sleepHabit', weight: 15 },
        { field: 'smoking', weight: 15 },
      ],
    },
    // Similarity parameters (BR-20).
    semesterOneApart: { numerator: 1, denominator: 2 },
    sleepAdjacent: { numerator: 1, denominator: 2 },
    // S35 (PRD D-36, HD-44 Q6): roommate trios from the searcher's top candidates.
    groups: {
      candidates: 10, // top roommate matches considered (10 → 45 pairs)
      shown: 5, // trios returned
    },
    // S34 (PRD D-35, HD-44 Q5): optional Room Listing "Best fit" sort.
    bestFit: {
      weights: { match: 70, budget: 20, moveIn: 10 },
      moveInFullDays: 14, // moving in within two weeks counts fully
      moveInZeroDays: 90, // three months or later counts nothing
    },
    enabledCategories: ['friend', 'studyPartner', 'roommate'],
    // BR-14: categories where the searcher may turn on the same-gender limit (Room Listings and
    // Ride Offers apply it in their own modules).
    sameGenderCategories: ['roommate'],
    // PRD D-22: name search in match results.
    searchMaxLength: 60,
  },

  mail: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },

  // PRD D-07: the single admin account is created at start-up from deployment settings.
  admin: {
    email: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || '',
    signupChartDays: 14, // S30: days shown in the admin sign-ups chart
    chartTimeZone: 'Asia/Karachi', // PRD D-06
  },

  // HD-23: extra endings for team testing, development only — never seeded in tests or production.
  devAllowedEndings: env === 'development' ? list(process.env.DEV_ALLOWED_ENDINGS) : [],
};

module.exports = config;
