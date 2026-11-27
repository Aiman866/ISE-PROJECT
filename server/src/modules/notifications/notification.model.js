// Data owned by the Notifications module (ADR-002). Only this module reads or writes it.
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipientId: { type: mongoose.Schema.Types.ObjectId, required: true },
    type: { type: String, required: true },
    text: { type: String, required: true }, // snapshot shown in the list
    link: { type: String, default: null }, // where it opens; the record may be gone later (EC-23)
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ recipientId: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema, 'notifications');

module.exports = { Notification };
