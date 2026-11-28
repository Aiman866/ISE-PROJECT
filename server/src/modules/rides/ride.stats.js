// Count-only figures for the admin overview (HD-40). Owned by Rides (offers, seats, outcomes,
// ratings, disputes). Never says who rode with whom or who rated whom.
const { RideOffer, SeatRequest } = require('./ride.models');
const { toObjectIds } = require('../auth/auth.stats');

const byKey = (rows, zero) => rows.reduce((acc, r) => ({ ...acc, [r._id]: r.n }), zero);
const average = (sum, n) => Math.round((sum / n) * 10) / 10; // one decimal place (BR-25)

function createRideStats({ clock }) {
  async function countsOverview() {
    const now = clock.now();
    const [upcoming, departed, cancelled, seats, outcomes, ratings, openDisputes] = await Promise.all([
      RideOffer.countDocuments({ status: 'active', departureAt: { $gt: now } }),
      RideOffer.countDocuments({ status: 'active', departureAt: { $lte: now } }),
      RideOffer.countDocuments({ status: 'cancelled' }),
      SeatRequest.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      SeatRequest.aggregate([{ $match: { outcome: { $ne: null } } }, { $group: { _id: '$outcome', n: { $sum: 1 } } }]),
      SeatRequest.aggregate([{ $match: { 'rating.stars': { $ne: null } } }, { $group: { _id: null, n: { $sum: 1 }, sum: { $sum: '$rating.stars' } } }]),
      SeatRequest.countDocuments({ $or: [{ 'dispute.status': 'open' }, { 'challenge.status': 'open' }] }),
    ]);
    const r = ratings[0];
    return {
      upcoming,
      departed,
      cancelled,
      seats: byKey(seats, { pending: 0, accepted: 0, rejected: 0, cancelled: 0 }),
      outcomes: byKey(outcomes, { completed: 0, noShow: 0, disputed: 0, notCompleted: 0 }),
      ratings: { count: r?.n ?? 0, average: r ? average(r.sum, r.n) : null },
      openDisputes,
    };
  }

  async function countsByUser(userIds) {
    const ids = toObjectIds(userIds);
    const [offered, seats, noShows, ratings] = await Promise.all([
      RideOffer.aggregate([{ $match: { ownerId: { $in: ids } } }, { $group: { _id: '$ownerId', n: { $sum: 1 } } }]),
      SeatRequest.aggregate([{ $match: { riderId: { $in: ids }, status: 'accepted' } }, { $group: { _id: '$riderId', n: { $sum: 1 } } }]),
      SeatRequest.aggregate([{ $match: { riderId: { $in: ids }, outcome: 'noShow' } }, { $group: { _id: '$riderId', n: { $sum: 1 } } }]),
      SeatRequest.aggregate([
        { $match: { ownerId: { $in: ids }, 'rating.stars': { $ne: null } } },
        { $group: { _id: '$ownerId', n: { $sum: 1 }, sum: { $sum: '$rating.stars' } } },
      ]),
    ]);
    const map = new Map(userIds.map((id) => [String(id), { ridesOffered: 0, seatsTaken: 0, noShows: 0, rating: { count: 0, average: null } }]));
    for (const r of offered) map.get(String(r._id)).ridesOffered = r.n;
    for (const r of seats) map.get(String(r._id)).seatsTaken = r.n;
    for (const r of noShows) map.get(String(r._id)).noShows = r.n;
    for (const r of ratings) map.get(String(r._id)).rating = { count: r.n, average: average(r.sum, r.n) };
    return map;
  }

  return { countsOverview, countsByUser };
}

module.exports = { createRideStats };
