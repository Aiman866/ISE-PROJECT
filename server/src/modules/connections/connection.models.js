// Data owned by the Connections module (ADR-002). Only this module reads or writes it.
// Blocks (S06) will live here too.
const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const CATEGORIES = ['friend', 'studyPartner', 'roommate'];
const REQUEST_STATUSES = ['pending', 'accepted', 'rejected', 'withdrawn', 'cancelled'];

// The same key for A→B and B→A, so "one pending request per pair" covers both directions (D-09).
function pairKeyOf(a, b) {
  return [String(a), String(b)].sort().join(':');
}

const connectionRequestSchema = new mongoose.Schema(
  {
    senderId: { type: ObjectId, required: true },
    recipientId: { type: ObjectId, required: true },
    pairKey: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, required: true },
    status: { type: String, enum: REQUEST_STATUSES, default: 'pending' },
    listingId: { type: ObjectId, default: null }, // set for roommate requests from a Room Listing (D-08)
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// BR-03 enforced where the data lives: at most one *pending* request per pair per category,
// even when both students press "Connect" at the same moment (EC-05).
connectionRequestSchema.index(
  { pairKey: 1, category: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' }, name: 'one_pending_per_pair_category' },
);
connectionRequestSchema.index({ recipientId: 1, status: 1 });
connectionRequestSchema.index({ senderId: 1, status: 1 });

const connectionSchema = new mongoose.Schema(
  {
    userIds: { type: [ObjectId], required: true }, // sorted pair
    pairKey: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

connectionSchema.index({ pairKey: 1, category: 1 }, { unique: true });
connectionSchema.index({ userIds: 1 });

// BR-05: a Block record is the only thing blocking writes; visibility is decided at read time
// by the policy through this module's block provider (ADR-003).
const blockSchema = new mongoose.Schema(
  {
    blockerId: { type: ObjectId, required: true },
    blockedId: { type: ObjectId, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

blockSchema.index({ blockerId: 1, blockedId: 1 }, { unique: true });
blockSchema.index({ blockedId: 1 });

const ConnectionRequest = mongoose.model('ConnectionRequest', connectionRequestSchema, 'connectionRequests');
const Connection = mongoose.model('Connection', connectionSchema, 'connections');
const Block = mongoose.model('Block', blockSchema, 'blocks');

module.exports = { ConnectionRequest, Connection, Block, CATEGORIES, pairKeyOf };
