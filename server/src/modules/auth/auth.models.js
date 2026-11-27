// Data owned by the Authentication module (ADR-002). No other module may import these models;
// other modules use the service interface exported from ./index.js.
const mongoose = require('mongoose');

const USER_ROLES = ['student', 'admin'];
const USER_STATUSES = ['unverified', 'verified', 'removed'];

const verificationSchema = new mongoose.Schema(
  {
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    sentAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, default: 'student' },
    university: { type: String, default: null },
    status: { type: String, enum: USER_STATUSES, default: 'unverified' },
    verification: { type: verificationSchema, default: null },
  },
  { timestamps: true },
);

const allowedEndingSchema = new mongoose.Schema(
  {
    ending: { type: String, required: true, unique: true, lowercase: true, trim: true },
    university: { type: String, required: true },
  },
  { timestamps: true },
);

const removedEmailSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  removedAt: { type: Date, required: true },
});

const User = mongoose.model('User', userSchema, 'users');
const AllowedEnding = mongoose.model('AllowedEnding', allowedEndingSchema, 'allowedEndings');
const RemovedEmail = mongoose.model('RemovedEmail', removedEmailSchema, 'removedEmails');

module.exports = { User, AllowedEnding, RemovedEmail };
