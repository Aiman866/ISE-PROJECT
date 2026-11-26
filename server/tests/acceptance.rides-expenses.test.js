// S17 traceability pass — PRD acceptance criteria for FR-08 … FR-12 run exactly as the PRD words them
// (Given / When / Then, the PRD's own data where it gives numbers). The rule-level tests in
// rides.test.js, ride-completion.test.js and expenses.test.js already cover the business rules; the
// S17 check found that 17 of these criteria were only covered in parts or (AC-FR11-7) not at all.
// Fake clock starts 2026-11-24 08:00 UTC (13:00 Pakistan time); the ride departs 2026-11-25 09:00 PKT.
const { startTestApp, stopTestApp, resetDatabase, studentWithProfile, signedInAdmin } = require('./helpers/testApp');

const HOUR = 60 * 60 * 1000;
const DEPARTURE = new Date('2026-11-25T04:00:00.000Z'); // 09:00 Pakistan time
const at = (ms) => new Date(DEPARTURE.getTime() + ms);
const offer = (overrides = {}) => ({ from: 'G-13', to: 'H-12', departureAt: '2026-11-25T09:00', seatsOffered: 2, ...overrides });

let ctx;
let owner;
let rider;
let rider2;

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  owner = await studentWithProfile(ctx, 'owner@nu.edu.pk', { name: 'Omar Owner', gender: 'Male', contactNumber: '03001112222' });
  rider = await studentWithProfile(ctx, 'rider@nu.edu.pk', { name: 'Rida Rider', gender: 'Female', contactNumber: '03003334444' });
  rider2 = await studentWithProfile(ctx, 'rider2@nu.edu.pk', { name: 'Hina Rider', gender: 'Female', contactNumber: '03005556666' });
});

afterAll(async () => {
  await stopTestApp();
});

const createRide = (student, body = offer()) => student.agent.post('/api/rides').send(body);
const search = async (student, query = '') => (await student.agent.get(`/api/rides${query}`).expect(200)).body.rides;
const requestSeat = async (student, rideId) => (await student.agent.post(`/api/rides/${rideId}/seats`).expect(201)).body.seat;
const accept = (seatId) => owner.agent.post(`/api/rides/seats/${seatId}/accept`).expect(200);
const freeSeats = async (rideId) => (await owner.agent.get(`/api/rides/${rideId}`).expect(200)).body.ride.freeSeats;
const contactOf = async (viewer, target) => (await viewer.agent.get(`/api/profiles/${target.userId}`).expect(200)).body.profile.contactNumber;
const notificationTypes = async (student) => (await student.agent.get('/api/notifications').expect(200)).body.notifications.map((n) => n.type);
const mySeats = async (student) => (await student.agent.get('/api/rides/mine').expect(200)).body.seats;
const mark = (student, seatId, value) => student.agent.post(`/api/rides/seats/${seatId}/mark`).send({ mark: value });
const rate = (student, seatId, stars) => student.agent.post(`/api/rides/seats/${seatId}/rating`).send({ stars });
const riderView = async (student, rideId) => (await student.agent.get(`/api/rides/${rideId}`).expect(200)).body.ride.mySeat.completion;

async function acceptedRide(riders = [rider]) {
  const ride = (await createRide(owner, offer({ seatsOffered: riders.length })).expect(201)).body.ride;
  const seats = [];
  for (const r of riders) {
    const seat = await requestSeat(r, ride.id);
    await accept(seat.id);
    seats.push(seat.id);
  }
  return { rideId: ride.id, seats };
}

describe('FR-08 Ride Offers', () => {
  test('AC-FR08-1 an offer with start, destination, date, time and seats appears in search with those details', async () => {
    const { ride } = (await createRide(owner, offer({ seatsOffered: 3 })).expect(201)).body;
    const [found] = await search(rider);
    expect(found).toMatchObject({ id: ride.id, from: 'G-13', to: 'H-12', seatsOffered: 3, freeSeats: 3 });
    expect(new Date(found.departureAt).toISOString()).toBe(DEPARTURE.toISOString());
  });

  test('AC-FR08-2 one accepted + one pending seat; owner cancels before departure → gone from search, both cancelled, both notified, contact ends', async () => {
    const ride = (await createRide(owner).expect(201)).body.ride;
    const accepted = await requestSeat(rider, ride.id);
    await accept(accepted.id);
    await requestSeat(rider2, ride.id); // stays pending
    expect(await contactOf(rider, owner)).toBe('03001112222');

    await owner.agent.post(`/api/rides/${ride.id}/cancel`).expect(200);

    const third = await studentWithProfile(ctx, 'third@nu.edu.pk', { name: 'Third Student' });
    expect(await search(third)).toEqual([]);
    expect((await mySeats(rider))[0].status).toBe('cancelled');
    expect((await mySeats(rider2))[0].status).toBe('cancelled');
    expect(await notificationTypes(rider)).toContain('ride.cancelled');
    expect(await notificationTypes(rider2)).toContain('ride.cancelled');
    expect(await contactOf(rider, owner)).toBeUndefined();
  });
});

describe('FR-09 Ride Offer search', () => {
  test('AC-FR09-1 destination + date filter shows only that destination on that date, with a free seat, not departed', async () => {
    const other = await studentWithProfile(ctx, 'other@nu.edu.pk', { name: 'Other Owner', gender: 'Male' });
    const wanted = (await createRide(owner).expect(201)).body.ride; // H-12, 25 Nov
    await createRide(owner, offer({ to: 'F-10', departureAt: '2026-11-25T10:00' })).expect(201); // other destination
    await createRide(owner, offer({ departureAt: '2026-11-26T09:00' })).expect(201); // other date
    const full = (await createRide(other, offer({ seatsOffered: 1 })).expect(201)).body.ride; // same destination/date, full
    await other.agent.post(`/api/rides/seats/${(await requestSeat(rider2, full.id)).id}/accept`).expect(200);
    const departed = (await createRide(other, offer({ departureAt: '2026-11-24T14:00' })).expect(201)).body.ride; // departs in 1 h

    ctx.clock.set(new Date('2026-11-24T09:30:00.000Z')); // 14:30 PKT: the 14:00 ride has departed
    const results = await search(rider, '?to=H-12&date=2026-11-25');
    expect(results.map((r) => r.id)).toEqual([wanted.id]);
    expect((await search(rider, '?to=H-12&date=2026-11-24')).map((r) => r.id)).not.toContain(departed.id);
  });

  test('AC-FR09-2 with the same-gender limit only owners of the rider\'s gender are shown', async () => {
    const femaleOwner = await studentWithProfile(ctx, 'fowner@nu.edu.pk', { name: 'Fatima Owner', gender: 'Female' });
    await createRide(owner).expect(201); // male owner
    const hers = (await createRide(femaleOwner).expect(201)).body.ride;
    expect((await search(rider)).length).toBe(2);
    expect((await search(rider, '?sameGender=true')).map((r) => r.id)).toEqual([hers.id]);
  });
});

describe('FR-10 Seat Requests', () => {
  test('AC-FR10-1 one free seat, two pending; owner accepts one → 0 seats, contact shared, the other cancelled', async () => {
    const ride = (await createRide(owner, offer({ seatsOffered: 1 })).expect(201)).body.ride;
    const first = await requestSeat(rider, ride.id);
    await requestSeat(rider2, ride.id);
    await accept(first.id);
    expect(await freeSeats(ride.id)).toBe(0);
    expect(await contactOf(rider, owner)).toBe('03001112222');
    expect((await mySeats(rider2))[0].status).toBe('cancelled');
    expect(await contactOf(rider2, owner)).toBeUndefined();
  });

  test('AC-FR10-2 rider cancels an accepted seat → one more free seat, owner notified, contact ends', async () => {
    const ride = (await createRide(owner).expect(201)).body.ride;
    const seat = await requestSeat(rider, ride.id);
    await accept(seat.id);
    expect(await freeSeats(ride.id)).toBe(1);
    await rider.agent.post(`/api/rides/seats/${seat.id}/cancel`).expect(200);
    expect(await freeSeats(ride.id)).toBe(2);
    expect(await notificationTypes(owner)).toContain('seat.cancelledByRider');
    expect(await contactOf(rider, owner)).toBeUndefined();
  });

  test('AC-FR10-3 owner rejects a pending request → rider notified, seats unchanged, no contact shared', async () => {
    const ride = (await createRide(owner).expect(201)).body.ride;
    const seat = await requestSeat(rider, ride.id);
    await owner.agent.post(`/api/rides/seats/${seat.id}/reject`).expect(200);
    expect(await notificationTypes(rider)).toContain('seat.rejected');
    expect(await freeSeats(ride.id)).toBe(2);
    expect(await contactOf(rider, owner)).toBeUndefined();
    expect(await contactOf(owner, rider)).toBeUndefined();
  });
});

describe('FR-11 Ride completion, no-shows and ratings', () => {
  test('AC-FR11-2 a ride cancelled before departure offers no confirmation or rating after the departure time', async () => {
    const { rideId, seats } = await acceptedRide();
    await owner.agent.post(`/api/rides/${rideId}/cancel`).expect(200);
    ctx.clock.set(at(HOUR));
    expect(await riderView(rider, rideId)).toBeNull();
    await mark(rider, seats[0], 'rode').expect(409);
    await rate(rider, seats[0], 5).expect(409);
  });

  // BR-23: apart from "both Rode", the outcome is set when the 48-hour window closes.
  test('AC-FR11-3 "I did not ride" → No-show, no rating, count 0 → 1, a later owner sees "No-shows: 1"', async () => {
    const { rideId, seats } = await acceptedRide();
    expect((await rider.agent.get('/api/rides/mine').expect(200)).body.myNoShows).toBe(0);
    ctx.clock.set(at(HOUR));
    await mark(rider, seats[0], 'didNotRide').expect(200);
    ctx.clock.set(at(48 * HOUR + 1));
    expect(await riderView(rider, rideId)).toMatchObject({ outcome: 'noShow', canRate: false });
    expect((await rider.agent.get('/api/rides/mine').expect(200)).body.myNoShows).toBe(1);

    const later = (await createRide(owner, offer({ departureAt: '2026-11-30T09:00' })).expect(201)).body.ride;
    await requestSeat(rider, later.id);
    const offers = (await owner.agent.get('/api/rides/mine').expect(200)).body.offers;
    expect(offers.find((o) => o.id === later.id).requests[0].noShows).toBe(1);
  });

  test('AC-FR11-4 rider "I rode", owner never marks → Not completed after 48 h, nothing counted, rider told; 48 h exactly accepted, later refused', async () => {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await mark(rider, seats[0], 'rode').expect(200);
    ctx.clock.set(at(48 * HOUR));
    await mark(rider, seats[0], 'rode').expect(200); // exactly at the limit: accepted
    ctx.clock.set(at(48 * HOUR + 1));
    await mark(owner, seats[0], 'rode').expect(409); // later: refused
    expect(await riderView(rider, rideId)).toMatchObject({ outcome: 'notCompleted', canRate: false });
    expect((await rider.agent.get('/api/rides/mine').expect(200)).body.myNoShows).toBe(0);
    expect(await notificationTypes(rider)).toContain('ride.notCompleted');
  });

  test('AC-FR11-5 4 stars changed to 2 within 24 h → one rating of 2; a second change or a change after 24 h is refused', async () => {
    const { rideId, seats } = await acceptedRide([rider, rider2]);
    ctx.clock.set(at(HOUR));
    for (const [i, r] of [rider, rider2].entries()) {
      await mark(owner, seats[i], 'rode').expect(200);
      await mark(r, seats[i], 'rode').expect(200);
    }
    await rate(rider, seats[0], 4).expect(200);
    await rate(rider2, seats[1], 4).expect(200);

    ctx.clock.set(at(2 * HOUR));
    await rate(rider, seats[0], 2).expect(200);
    await rate(rider, seats[0], 3).expect(409); // second change
    expect((await riderView(rider, rideId)).stars).toBe(2);

    ctx.clock.set(at(HOUR + 24 * HOUR + 1)); // rider2: just over 24 h after submitting
    await rate(rider2, seats[1], 2).expect(409);
    expect((await riderView(rider2, rideId)).stars).toBe(4);

    const received = (await owner.agent.get('/api/rides/ratings/received').expect(200)).body.ratings.map((r) => r.stars).sort();
    expect(received).toEqual([2, 4]); // one rating per rider, not added
  });

  test('AC-FR11-6 owner "No-show" + rider "I rode", unchanged for 48 h → Disputed, in the admin list with both marks, no rating', async () => {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await mark(owner, seats[0], 'noShow').expect(200);
    await mark(rider, seats[0], 'rode').expect(200);
    ctx.clock.set(at(48 * HOUR + 1));
    expect(await riderView(rider, rideId)).toMatchObject({ outcome: 'disputed', canRate: false });
    const admin = await signedInAdmin(ctx);
    const disputes = (await admin.get('/api/admin/disputes').expect(200)).body.disputes;
    expect(disputes).toEqual([expect.objectContaining({ seatId: seats[0], kind: 'confirmation', ownerMark: 'noShow', riderMark: 'rode' })]);
  });

  test('AC-FR11-7 same situation, owner changes to "Rode" before 48 h → Completed and the rider can rate', async () => {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await mark(owner, seats[0], 'noShow').expect(200);
    await mark(rider, seats[0], 'rode').expect(200);
    ctx.clock.set(at(47 * HOUR));
    await mark(owner, seats[0], 'rode').expect(200);
    expect(await riderView(rider, rideId)).toMatchObject({ outcome: 'completed', canRate: true });
    await rate(rider, seats[0], 5).expect(200);
    const admin = await signedInAdmin(ctx);
    expect((await admin.get('/api/admin/disputes').expect(200)).body.disputes).toEqual([]);
  });

  test('AC-FR11-8 challenge within 7 days only on a factual ground; it reaches the admin list and still counts while under review', async () => {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await mark(owner, seats[0], 'rode').expect(200);
    await mark(rider, seats[0], 'rode').expect(200);
    await rate(rider, seats[0], 1).expect(200);
    const challenge = (ground) => owner.agent.post(`/api/rides/seats/${seats[0]}/challenge`).send({ ground });
    await challenge('I disagree').expect(400);
    await challenge('outsideRules').expect(200);
    const admin = await signedInAdmin(ctx);
    const [item] = (await admin.get('/api/admin/disputes').expect(200)).body.disputes;
    expect(item).toMatchObject({ kind: 'challenge', ground: 'The rating was submitted outside the rules' });
    const viewer = await studentWithProfile(ctx, 'viewer@nu.edu.pk', { name: 'Viewer' });
    expect((await viewer.agent.get(`/api/rides/${rideId}`).expect(200)).body.ride.owner.rating.count).toBe(1);
  });

  test('AC-FR11-9 ratings 5 and 4 → "New – 2 ratings", no average; a third of 3 → 4.0 from 3; 0, 6 or no rating refused', async () => {
    const r3 = await studentWithProfile(ctx, 'r3@nu.edu.pk', { name: 'Rabia Rider' });
    const riders = [rider, rider2, r3];
    const { rideId, seats } = await acceptedRide(riders);
    ctx.clock.set(at(HOUR));
    for (const [i, r] of riders.entries()) {
      await mark(owner, seats[i], 'rode').expect(200);
      await mark(r, seats[i], 'rode').expect(200);
    }
    const viewer = await studentWithProfile(ctx, 'viewer@nu.edu.pk', { name: 'Viewer' });
    const ownerRating = async () => (await viewer.agent.get(`/api/rides/${rideId}`).expect(200)).body.ride.owner.rating;

    await rate(rider, seats[0], 5).expect(200);
    await rate(rider2, seats[1], 4).expect(200);
    expect(await ownerRating()).toEqual({ count: 2, average: null });

    await rate(r3, seats[2], 0).expect(400);
    await rate(r3, seats[2], 6).expect(400);
    await r3.agent.post(`/api/rides/seats/${seats[2]}/rating`).send({}).expect(400);
    await rate(r3, seats[2], 3).expect(200);
    expect(await ownerRating()).toEqual({ count: 3, average: 4 });
  });
});

describe('FR-12 Shared Expense recording', () => {
  let payer;
  let sara;
  let ali;

  async function connect(a, b, category = 'friend') {
    const sent = await a.agent.post('/api/connections/requests').send({ recipientId: b.userId, category }).expect(201);
    await b.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
  }

  beforeEach(async () => {
    payer = await studentWithProfile(ctx, 'payer@nu.edu.pk', { name: 'Paula Payer' });
    sara = await studentWithProfile(ctx, 'sara@nu.edu.pk', { name: 'Sara Share' });
    ali = await studentWithProfile(ctx, 'ali@nu.edu.pk', { name: 'Ali Share' });
    await connect(payer, sara);
    await connect(payer, ali, 'studyPartner');
  });

  const body = (amounts) => ({ title: 'Groceries', total: 3000, date: '2026-11-24', splitType: 'custom', participantIds: [sara.userId, ali.userId], amounts });

  test('AC-FR12-2 custom amounts that do not add up to the total → not saved, message says they must equal the total', async () => {
    const res = await payer.agent.post('/api/expenses').send(body({ [payer.userId]: 1500, [sara.userId]: 1000, [ali.userId]: 400 })).expect(400);
    expect(res.body.error).toMatch(/must add up to the total/);
    expect((await payer.agent.get('/api/expenses').expect(200)).body.expenses).toEqual([]);
  });

  test('AC-FR12-3 PKR 3,000 with two Connections, custom 1,500 / 1,000 / 500 → saved with those shares', async () => {
    const { expense } = (await payer.agent.post('/api/expenses').send(body({ [payer.userId]: 1500, [sara.userId]: 1000, [ali.userId]: 500 })).expect(201)).body;
    const amountOf = (student) => expense.shares.find((s) => s.userId === student.userId).amount;
    expect([amountOf(payer), amountOf(sara), amountOf(ali)]).toEqual([1500, 1000, 500]);
    expect(expense.total).toBe(3000);
  });
});
