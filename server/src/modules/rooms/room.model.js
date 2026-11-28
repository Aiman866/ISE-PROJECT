// Data owned by the Rooms module (ADR-002). Only this module reads or writes it.
const mongoose = require('mongoose');

const roomListingSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, required: true },
    location: { type: String, required: true },
    rentShare: { type: Number, required: true }, // PKR per month
    moveInDate: { type: String, required: true }, // YYYY-MM-DD in Pakistan time (D-06)
    placesAvailable: { type: Number, required: true },
    status: { type: String, enum: ['active', 'filled'], default: 'active' },
    amenities: { type: [String], default: [] }, // S31, from ROOM_AMENITIES
    listingFor: { type: String, default: 'Anyone' }, // S31: 'Anyone' or a gender (HD-44 Q3)
    filledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// BR-06 enforced where the data lives: one active listing per student, even under concurrency.
roomListingSchema.index(
  { ownerId: 1 },
  { unique: true, partialFilterExpression: { status: 'active' }, name: 'one_active_listing_per_student' },
);
roomListingSchema.index({ status: 1, location: 1, rentShare: 1 });

const RoomListing = mongoose.model('RoomListing', roomListingSchema, 'roomListings');

module.exports = { RoomListing };
