// Data owned by the Shared Expenses module (ADR-002). Participants are references that can
// resolve to "Deleted student" (userId null + deleted flag), never copies of profile data.
const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const shareSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, default: null }, // null once the student deleted their account (BR-12)
    deleted: { type: Boolean, default: false },
    isPayer: { type: Boolean, default: false },
    amount: { type: Number, required: true }, // whole PKR
    paid: { type: Boolean, default: false },
    paidAt: { type: Date, default: null },
  },
  { _id: false },
);

const sharedExpenseSchema = new mongoose.Schema(
  {
    payerId: { type: ObjectId, default: null },
    payerDeleted: { type: Boolean, default: false }, // BR-16: a deleted payer's expense is frozen
    title: { type: String, required: true, trim: true },
    total: { type: Number, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD (D-06)
    splitType: { type: String, enum: ['equal', 'custom'], required: true },
    shares: { type: [shareSchema], required: true },
    status: { type: String, enum: ['open', 'settled'], default: 'open' },
    settledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

sharedExpenseSchema.index({ 'shares.userId': 1, createdAt: -1 });

const SharedExpense = mongoose.model('SharedExpense', sharedExpenseSchema, 'sharedExpenses');

module.exports = { SharedExpense };
