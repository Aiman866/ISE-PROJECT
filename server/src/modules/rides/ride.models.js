// Data owned by the Rides module (ADR-002). Only Rides changes seat counts, Seat Request status
// and (from S14) seat outcomes (architecture §6.7).
const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const rideOfferSchema = new mongoose.Schema(
  {
    ownerId: { type: ObjectId, required: true },
    from: { type: String, required: true },
    to: { type: String, required: true },
    departureAt: { type: Date, required: true }, // UTC; entered in Pakistan time (D-06)
    seatsOffered: { type: Number, required: true },
    acceptedSeats: { type: Number, default: 0 }, // kept in the same transaction as the seats (ADR-002)
    status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// BR-07 (HD-03): one active offer per owner per departure date+time — concurrency-safe.
rideOfferSchema.index(
  { ownerId: 1, departureAt: 1 },
  { unique: true, partialFilterExpression: { status: 'active' }, name: 'no_overlapping_offers' },
);
rideOfferSchema.index({ status: 1, to: 1, departureAt: 1 });

const SEAT_STATUSES = ['pending', 'accepted', 'rejected', 'cancelled'];

const seatRequestSchema = new mongoose.Schema(
  {
    rideId: { type: ObjectId, required: true },
    ownerId: { type: ObjectId, required: true },
    riderId: { type: ObjectId, required: true },
    status: { type: String, enum: SEAT_STATUSES, default: 'pending' },
    open: { type: Boolean, default: true }, // true while pending or accepted
    respondedAt: { type: Date, default: null },

    // ---- ride completion (S14, BR-23/BR-24): seat state machine owned by Rides ----
    ownerMark: { type: String, enum: ['rode', 'noShow'], default: null },
    riderMark: { type: String, enum: ['rode', 'didNotRide', 'ownerNoShow'], default: null },
    outcome: { type: String, enum: ['completed', 'noShow', 'disputed', 'notCompleted'], default: null },
    outcomeAt: { type: Date, default: null },
    completedAt: { type: Date, default: null }, // start of the 7-day rating window (BR-26)
    departureNotified: { type: Boolean, default: false }, // time-triggered notices sent once
    reminderSent: { type: Boolean, default: false },

    // ---- rating (S15, BR-25/BR-26) — at most one per seat, one correction ----
    rating: {
      stars: { type: Number, default: null },
      givenAt: { type: Date, default: null },
      correctedAt: { type: Date, default: null },
    },
    ratingRemoved: { type: Boolean, default: false }, // removed by the admin; cannot be replaced

    // ---- disputes (S16, BR-27) — one of each kind per seat ----
    dispute: {
      status: { type: String, enum: ['open', 'decided'], default: null },
      decision: { type: String, default: null },
      decidedAt: { type: Date, default: null },
    },
    challenge: {
      status: { type: String, enum: ['open', 'kept', 'removed'], default: null },
      ground: { type: String, default: null },
      createdAt: { type: Date, default: null },
      decidedAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

// One open (pending or accepted) request per rider per ride.
seatRequestSchema.index(
  { rideId: 1, riderId: 1 },
  { unique: true, partialFilterExpression: { open: true }, name: 'one_open_seat_per_rider' },
);
seatRequestSchema.index({ riderId: 1, status: 1 });
seatRequestSchema.index({ ownerId: 1, status: 1 });

const RideOffer = mongoose.model('RideOffer', rideOfferSchema, 'rideOffers');
const SeatRequest = mongoose.model('SeatRequest', seatRequestSchema, 'seatRequests');

module.exports = { RideOffer, SeatRequest };
