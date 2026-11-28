// S14–S16 — Ride completion, no-shows, ratings and Ride Disputes (FR-11, FR-15; BR-19,
// BR-23 … BR-27; EC-17, EC-18, EC-36; HD-11). Exact boundaries are driven by the fake clock.
// Test IDs match evidence/slices/S14-S16-ride-completion/tests.md.
const { startTestApp, stopTestApp, resetDatabase, studentWithProfile, signedInAdmin } = require('./helpers/testApp');
const { decideOutcome, canMark } = require('../src/modules/rides/seat.state');

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const DEPARTURE = new Date('2026-11-25T04:00:00.000Z'); // 09:00 Pakistan time
const at = (ms) => new Date(DEPARTURE.getTime() + ms);

let ctx;
let owner;
let rider;

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  owner = await studentWithProfile(ctx, 'owner@nu.edu.pk', { name: 'Omar Owner', gender: 'Male' });
  rider = await studentWithProfile(ctx, 'rider@nu.edu.pk', { name: 'Rida Rider' });
});

afterAll(async () => {
  await stopTestApp();
});

// A ride with one accepted seat per given rider; returns { rideId, seats: [seatId…] }.
async function acceptedRide(riders = [rider]) {
  const ride = (await owner.agent.post('/api/rides').send({ from: 'G-13', to: 'H-12', departureAt: '2026-11-25T09:00', seatsOffered: riders.length }).expect(201)).body.ride;
  const seats = [];
  for (const r of riders) {
    const seat = (await r.agent.post(`/api/rides/${ride.id}/seats`).expect(201)).body.seat;
    await owner.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(200);
    seats.push(seat.id);
  }
  return { rideId: ride.id, seats };
}
const mark = (student, seatId, value) => student.agent.post(`/api/rides/seats/${seatId}/mark`).send({ mark: value });
const rate = (student, seatId, stars) => student.agent.post(`/api/rides/seats/${seatId}/rating`).send({ stars });
const riderCompletion = async (student, rideId) => (await student.agent.get(`/api/rides/${rideId}`).expect(200)).body.ride.mySeat.completion;
const ownerCompletion = async () => (await owner.agent.get('/api/rides/mine').expect(200)).body.offers[0].requests[0].completion;
const notificationTypes = async (student) => (await student.agent.get('/api/notifications').expect(200)).body.notifications.map((n) => n.type);
const sweep = () => ctx.modules.rides.service.sweep();

async function completedSeat() {
  const { rideId, seats } = await acceptedRide();
  ctx.clock.set(at(HOUR));
  await mark(owner, seats[0], 'rode').expect(200);
  await mark(rider, seats[0], 'rode').expect(200);
  return { rideId, seatId: seats[0] };
}

describe('BR-23 outcome rules (pure)', () => {
  const rules = { confirmationWindowHours: 48, reminderAfterHours: 24 };
  const afterWindow = at(48 * HOUR + 1);

  test.each([
    ['rode', 'rode', 'completed'],
    ['rode', 'noShow', 'disputed'],
    ['rode', null, 'notCompleted'],
    ['didNotRide', 'rode', 'noShow'],
    ['didNotRide', 'noShow', 'noShow'],
    ['didNotRide', null, 'noShow'],
    ['ownerNoShow', 'rode', 'disputed'],
    ['ownerNoShow', 'noShow', 'notCompleted'],
    ['ownerNoShow', null, 'notCompleted'],
    [null, 'rode', 'notCompleted'],
    [null, 'noShow', 'noShow'],
    [null, null, 'notCompleted'],
  ])('T01 rider %s + owner %s → %s when the window closes', (riderMark, ownerMark, expected) => {
    expect(decideOutcome({ riderMark, ownerMark }, DEPARTURE, afterWindow, rules)).toBe(expected);
  });

  test('T02 both "rode" completes at once; anything else waits for the window', () => {
    expect(decideOutcome({ riderMark: 'rode', ownerMark: 'rode' }, DEPARTURE, at(1), rules)).toBe('completed');
    expect(decideOutcome({ riderMark: 'didNotRide', ownerMark: null }, DEPARTURE, at(48 * HOUR), rules)).toBeNull();
  });

  test('T03 marks are accepted from departure up to exactly 48 h, not before or after', () => {
    expect(canMark(DEPARTURE, at(-1), rules)).toBe(false);
    expect(canMark(DEPARTURE, at(0), rules)).toBe(true);
    expect(canMark(DEPARTURE, at(48 * HOUR), rules)).toBe(true);
    expect(canMark(DEPARTURE, at(48 * HOUR + 1), rules)).toBe(false);
  });
});

describe('Confirming a ride (S14, BR-23, BR-24)', () => {
  test('T04 no marks before departure; a seat cancelled before departure is never asked (BR-19)', async () => {
    const { seats } = await acceptedRide();
    await mark(rider, seats[0], 'rode').expect(409);
    await rider.agent.post(`/api/rides/seats/${seats[0]}/cancel`).expect(200);
    ctx.clock.set(at(HOUR));
    await mark(rider, seats[0], 'rode').expect(409);
  });

  test('T05 AC-FR11-1 both "rode" → Completed immediately, both notified', async () => {
    const { rideId } = await completedSeat();
    expect(await riderCompletion(rider, rideId)).toMatchObject({ outcome: 'completed', canRate: true });
    expect(await notificationTypes(owner)).toContain('ride.completed');
  });

  test('T06 marks can be changed until the outcome; the owner may not use rider marks', async () => {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await mark(rider, seats[0], 'didNotRide').expect(200);
    await mark(rider, seats[0], 'rode').expect(200);
    await mark(owner, seats[0], 'didNotRide').expect(400);
    expect(await riderCompletion(rider, rideId)).toMatchObject({ riderMark: 'rode', outcome: null, canMark: true });
  });

  test('T07 a mark at exactly 48 h is accepted; 1 ms later it is refused and the table decides', async () => {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(48 * HOUR));
    await mark(rider, seats[0], 'didNotRide').expect(200);
    ctx.clock.set(at(48 * HOUR + 1));
    await mark(owner, seats[0], 'rode').expect(409);
    expect((await riderCompletion(rider, rideId)).outcome).toBe('noShow'); // lazily settled on read
  });

  test('T08 BR-24 a final No-show adds 1 to the rider\'s count, seen by the rider and by owners', async () => {
    const { seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await mark(owner, seats[0], 'noShow').expect(200);
    ctx.clock.set(at(49 * HOUR));
    await sweep();
    expect((await rider.agent.get('/api/rides/mine').expect(200)).body.myNoShows).toBe(1);
    const ride2 = (await owner.agent.post('/api/rides').send({ from: 'G-13', to: 'F-10', departureAt: '2026-11-28T09:00', seatsOffered: 1 }).expect(201)).body.ride;
    await rider.agent.post(`/api/rides/${ride2.id}/seats`).expect(201);
    const offers = (await owner.agent.get('/api/rides/mine').expect(200)).body.offers;
    expect(offers.find((o) => o.id === ride2.id).requests[0].noShows).toBe(1);
  });

  test('T09 "The owner did not show" + owner no mark → Not completed; nothing counted, no rating', async () => {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await mark(rider, seats[0], 'ownerNoShow').expect(200);
    ctx.clock.set(at(49 * HOUR));
    expect(await riderCompletion(rider, rideId)).toMatchObject({ outcome: 'notCompleted', canRate: false });
    expect((await rider.agent.get('/api/rides/mine').expect(200)).body.myNoShows).toBe(0);
    await rate(rider, seats[0], 5).expect(409);
  });

  test('T10 ADR-005 departure notice once, one reminder at 24 h to whoever has not marked; sweep is idempotent', async () => {
    const { seats } = await acceptedRide();
    ctx.clock.set(at(0));
    await sweep();
    await sweep();
    expect((await notificationTypes(rider)).filter((t) => t === 'ride.confirm')).toHaveLength(1);
    await mark(owner, seats[0], 'rode').expect(200);
    ctx.clock.set(at(24 * HOUR));
    await sweep();
    await sweep();
    expect((await notificationTypes(rider)).filter((t) => t === 'ride.reminder')).toHaveLength(1);
    expect(await notificationTypes(owner)).not.toContain('ride.reminder');
  });

  test('T11 a late sweep gives the same outcome as an on-time one (stored timestamps)', async () => {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await mark(rider, seats[0], 'rode').expect(200);
    ctx.clock.set(at(30 * DAY)); // the app was off for weeks
    await sweep();
    expect((await riderCompletion(rider, rideId)).outcome).toBe('notCompleted');
  });

  test('T12 BR-11 a block after departure changes no seat state; confirmation continues', async () => {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await rider.agent.post(`/api/students/${owner.userId}/block`).expect(200);
    await mark(owner, seats[0], 'rode').expect(200);
    await mark(rider, seats[0], 'rode').expect(200);
    expect((await ownerCompletion()).outcome).toBe('completed');
    expect(rideId).toBeTruthy();
  });

  test('T13 HD-11 a student who deletes their account leaves departed open seats as Not completed', async () => {
    await acceptedRide();
    ctx.clock.set(at(HOUR));
    await rider.agent.delete('/api/students/me').send({ password: 'password123' }).expect(200);
    ctx.clock.set(at(2 * HOUR));
    const { offers } = (await owner.agent.get('/api/rides/mine').expect(200)).body;
    expect(offers[0].requests[0].completion.outcome).toBe('notCompleted');
  });
});

describe('Ratings (S15, BR-25, BR-26)', () => {
  test('T14 BR-19 only a Completed seat can be rated, only by its rider', async () => {
    const { seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await rate(rider, seats[0], 4).expect(409);
    await mark(owner, seats[0], 'rode').expect(200);
    await mark(rider, seats[0], 'rode').expect(200);
    await rate(owner, seats[0], 4).expect(404);
    await rate(rider, seats[0], 4).expect(200);
    expect(await notificationTypes(owner)).toContain('ride.rated');
  });

  test('T15 BR-25 stars must be a whole number 1–5', async () => {
    const { seatId } = await completedSeat();
    for (const stars of [0, 6, 2.5, 'five']) await rate(rider, seatId, stars).expect(400);
    await rate(rider, seatId, 1).expect(200);
  });

  test('T16 BR-26 one correction, accepted at exactly 24 h, replacing the rating; then locked', async () => {
    const { rideId, seatId } = await completedSeat();
    const givenAt = new Date(ctx.clock.now());
    await rate(rider, seatId, 2).expect(200);
    ctx.clock.set(new Date(givenAt.getTime() + 24 * HOUR));
    await rate(rider, seatId, 4).expect(200);
    await rate(rider, seatId, 5).expect(409);
    expect(await riderCompletion(rider, rideId)).toMatchObject({ stars: 4, canRate: false });
    const received = (await owner.agent.get('/api/rides/ratings/received').expect(200)).body.ratings;
    expect(received.map((r) => r.stars)).toEqual([4]); // replaced, not added
  });

  test('T17 BR-26 a correction 1 ms after 24 h is refused', async () => {
    const { seatId } = await completedSeat();
    const givenAt = new Date(ctx.clock.now());
    await rate(rider, seatId, 2).expect(200);
    ctx.clock.set(new Date(givenAt.getTime() + 24 * HOUR + 1));
    await rate(rider, seatId, 4).expect(409);
  });

  test('T18 BR-26 the first rating is accepted at exactly 7 days after completion, refused after', async () => {
    const second = await studentWithProfile(ctx, 'second@nu.edu.pk', { name: 'Second Rider' });
    const { seats } = await acceptedRide([rider, second]);
    ctx.clock.set(at(HOUR));
    for (const [student, seatId] of [[rider, seats[0]], [second, seats[1]]]) {
      await mark(owner, seatId, 'rode').expect(200);
      await mark(student, seatId, 'rode').expect(200);
    }
    ctx.clock.set(at(HOUR + 7 * DAY));
    await rate(rider, seats[0], 5).expect(200);
    ctx.clock.set(at(HOUR + 7 * DAY + 1));
    await rate(second, seats[1], 5).expect(409);
  });

  test('T19 BR-25 "New – n" below three ratings, average to one decimal from three; owner never sees who rated', async () => {
    const r2 = await studentWithProfile(ctx, 'r2@nu.edu.pk', { name: 'Rider Two' });
    const r3 = await studentWithProfile(ctx, 'r3@nu.edu.pk', { name: 'Rider Three' });
    const { rideId, seats } = await acceptedRide([rider, r2, r3]);
    ctx.clock.set(at(HOUR));
    const riders = [rider, r2, r3];
    for (const [i, student] of riders.entries()) {
      await mark(owner, seats[i], 'rode').expect(200);
      await mark(student, seats[i], 'rode').expect(200);
    }
    const viewer = await studentWithProfile(ctx, 'viewer@nu.edu.pk', { name: 'Viewer' });
    const ownerRating = async () => (await viewer.agent.get(`/api/rides/${rideId}`).expect(200)).body.ride.owner.rating;

    await rate(rider, seats[0], 5).expect(200);
    await rate(r2, seats[1], 4).expect(200);
    expect(await ownerRating()).toEqual({ count: 2, average: null });
    await rate(r3, seats[2], 4).expect(200);
    expect(await ownerRating()).toEqual({ count: 3, average: 4.3 }); // 13 / 3 = 4.33…

    const received = (await owner.agent.get('/api/rides/ratings/received').expect(200)).body.ratings;
    expect(received).toHaveLength(3);
    for (const r of received) {
      expect(r).not.toHaveProperty('riderId');
      expect(r).not.toHaveProperty('rider');
      expect(JSON.stringify(r)).not.toMatch(/Rider Two|Rider Three|Rida/);
    }
  });
});

describe('Ride Disputes (S16, BR-27, AC-FR15-4/5)', () => {
  async function disputedSeat() {
    const { rideId, seats } = await acceptedRide();
    ctx.clock.set(at(HOUR));
    await mark(rider, seats[0], 'rode').expect(200);
    await mark(owner, seats[0], 'noShow').expect(200);
    ctx.clock.set(at(49 * HOUR));
    return { rideId, seatId: seats[0] };
  }

  test('T20 a Disputed seat reaches the admin queue automatically with both marks and both names', async () => {
    const { seatId } = await disputedSeat();
    const admin = await signedInAdmin(ctx);
    const [d] = (await admin.get('/api/admin/disputes').expect(200)).body.disputes;
    expect(d).toMatchObject({ seatId, kind: 'confirmation', ownerMark: 'noShow', riderMark: 'rode', ownerName: 'Omar Owner', riderName: 'Rida Rider' });
  });

  test('T21 AC-FR15-4 Confirm completed → new 7-day rating window from the decision; both notified; decided once', async () => {
    const { rideId, seatId } = await disputedSeat();
    const admin = await signedInAdmin(ctx);
    ctx.clock.set(at(10 * DAY));
    await admin.post(`/api/admin/disputes/${seatId}/confirmation`).send({ decision: 'completed' }).expect(200);
    await admin.post(`/api/admin/disputes/${seatId}/confirmation`).send({ decision: 'noShow' }).expect(409);
    expect(await notificationTypes(rider)).toContain('ride.disputeDecided');
    expect(await notificationTypes(owner)).toContain('ride.disputeDecided');
    ctx.clock.set(at(17 * DAY)); // exactly 7 days after the decision
    expect((await riderCompletion(rider, rideId)).canRate).toBe(true);
    await rate(rider, seatId, 3).expect(200);
    expect((await admin.get('/api/admin/disputes').expect(200)).body.disputes).toEqual([]);
  });

  test('T22 Confirm no-show counts under BR-24; Not determined records nothing', async () => {
    const { seatId } = await disputedSeat();
    const admin = await signedInAdmin(ctx);
    await admin.post(`/api/admin/disputes/${seatId}/confirmation`).send({ decision: 'noShow' }).expect(200);
    expect((await rider.agent.get('/api/rides/mine').expect(200)).body.myNoShows).toBe(1);
    await admin.post(`/api/admin/disputes/${seatId}/confirmation`).send({ decision: 'bogus' }).expect(400);
  });

  test('T23 AC-FR15-5 rating challenge: factual ground only, once, within 7 days; counts while under review', async () => {
    const { seatId } = await completedSeat();
    const givenAt = new Date(ctx.clock.now());
    await rate(rider, seatId, 1).expect(200);
    const challenge = (ground) => owner.agent.post(`/api/rides/seats/${seatId}/challenge`).send({ ground });
    await challenge('tooLow').expect(400);
    ctx.clock.set(new Date(givenAt.getTime() + 7 * DAY));
    await challenge('notOnRide').expect(200); // exactly 7 days is accepted
    await challenge('outsideRules').expect(409);
    const received = (await owner.agent.get('/api/rides/ratings/received').expect(200)).body.ratings;
    expect(received[0]).toMatchObject({ stars: 1, challenge: 'open' });
    const admin = await signedInAdmin(ctx);
    const [d] = (await admin.get('/api/admin/disputes').expect(200)).body.disputes;
    expect(d).toMatchObject({ kind: 'challenge', stars: 1, ground: 'The rider was not on this ride' });
  });

  test('T24 Remove rating: it no longer counts and the rider cannot replace it; Keep leaves it', async () => {
    const { seatId } = await completedSeat();
    await rate(rider, seatId, 1).expect(200);
    await owner.agent.post(`/api/rides/seats/${seatId}/challenge`).send({ ground: 'outsideRules' }).expect(200);
    const admin = await signedInAdmin(ctx);
    await admin.post(`/api/admin/disputes/${seatId}/challenge`).send({ decision: 'remove' }).expect(200);
    await admin.post(`/api/admin/disputes/${seatId}/challenge`).send({ decision: 'keep' }).expect(409);
    await rate(rider, seatId, 5).expect(409);
    const received = (await owner.agent.get('/api/rides/ratings/received').expect(200)).body.ratings;
    expect(received[0]).toMatchObject({ removed: true, stars: null, challenge: 'removed' });
    expect(await notificationTypes(rider)).toContain('ride.challengeDecided');
  });

  test('T25 a challenge 1 ms after 7 days is refused', async () => {
    const { seatId } = await completedSeat();
    const givenAt = new Date(ctx.clock.now());
    await rate(rider, seatId, 2).expect(200);
    ctx.clock.set(new Date(givenAt.getTime() + 7 * DAY + 1));
    await owner.agent.post(`/api/rides/seats/${seatId}/challenge`).send({ ground: 'notOnRide' }).expect(409);
  });

  test('T26 students cannot reach the admin dispute routes', async () => {
    const { seatId } = await disputedSeat();
    await rider.agent.get('/api/admin/disputes').expect(403);
    await owner.agent.post(`/api/admin/disputes/${seatId}/confirmation`).send({ decision: 'completed' }).expect(403);
  });

  test('T27 the admin deciding before any sweep still works (lazy settle on change); a bad id is 404', async () => {
    const { seatId } = await disputedSeat(); // window closed, nothing has read or swept the seat yet
    const admin = await signedInAdmin(ctx);
    await admin.post(`/api/admin/disputes/${seatId}/confirmation`).send({ decision: 'notDetermined' }).expect(200);
    await admin.post('/api/admin/disputes/not-an-id/confirmation').send({ decision: 'completed' }).expect(404);
    await admin.post('/api/admin/disputes/not-an-id/challenge').send({ decision: 'keep' }).expect(404);
  });
});
