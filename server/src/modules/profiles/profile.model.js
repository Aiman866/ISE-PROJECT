// Data owned by the Profiles module (ADR-002). Only this module reads or writes it.
const mongoose = require('mongoose');

const roommateSchema = new mongoose.Schema(
  {
    budget: { type: Number, default: null },
    preferredLocation: { type: String, default: null },
    cleanliness: { type: Number, default: null },
    sleepHabit: { type: String, default: null },
    smoking: { type: Boolean, default: null },
  },
  { _id: false },
);

const profileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
    university: { type: String, required: true },
    // Copied from the account at creation (BR-22 tie-break) so Matching need not read accounts.
    registeredAt: { type: Date, default: null },
    name: { type: String, required: true, trim: true },
    gender: { type: String, required: true },
    degree: { type: String, required: true },
    semester: { type: Number, required: true },
    contactNumber: { type: String, required: true },
    interests: { type: [String], default: [] },
    availability: { type: [String], default: [] },
    studyHabit: { type: String, default: null },
    roommate: { type: roommateSchema, default: () => ({}) },
    // Photo bytes are never loaded unless explicitly selected (keeps list reads small).
    photo: {
      data: { type: Buffer, select: false },
      contentType: { type: String, select: false },
    },
    photoVersion: { type: Number, default: 0 }, // 0 = no photo; bumps on every change (cache busting)
  },
  { timestamps: true },
);

// Matching filters by degree and semester (NFR-02: one indexed query).
profileSchema.index({ degree: 1, semester: 1 });

const Profile = mongoose.model('Profile', profileSchema, 'profiles');

module.exports = { Profile };
