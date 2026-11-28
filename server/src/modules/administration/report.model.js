// Data owned by the Administration module (ADR-002). Only this module reads or writes it.
// The reporter's identity is stored for the admin but never reaches student-facing responses (BR-13).
const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const REPORT_STATUSES = ['open', 'dismissed', 'actioned', 'closed'];

const reportSchema = new mongoose.Schema(
  {
    reporterId: { type: ObjectId, required: true },
    reportedUserId: { type: ObjectId, required: true },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: REPORT_STATUSES, default: 'open' },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// One open report per reporter about the same student (prevents repeated reports).
reportSchema.index(
  { reporterId: 1, reportedUserId: 1 },
  { unique: true, partialFilterExpression: { status: 'open' }, name: 'one_open_report_per_pair' },
);
reportSchema.index({ status: 1, createdAt: -1 });

const Report = mongoose.model('Report', reportSchema, 'reports');

module.exports = { Report };
