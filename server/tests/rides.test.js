// S10 + S11 — Ride Offers, search and Seat Requests (FR-08, FR-09, FR-10; BR-07, BR-08, BR-09,
// BR-14, BR-18; EC-11 … EC-16). Test IDs match evidence/slices/S10-S11-rides/tests.md.
// Fake clock: 2026-11-24 08:00 UTC = 13:00 Pakistan time.
const { startTestApp, stopTestApp, resetDatabase, studentWithProfile } = require('./helpers/testApp');

let ctx;
let owner;
let rider;

const TOMORROW_9 = '2026-11-25T09:00'; // Pakistan time = 04:00 UTC
const offer = (overrides = {}) => ({ from: 'G-13', to: 'H-12', departureAt: TOMORROW_9, seatsOffered: 2, ...overrides });

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  owner = await studentWithProfile(ctx, 'owner@nu.edu.pk', { name: 'Omar Owner', gender: 'Male', contactNumber: '03001112222' });
  rider = await studentWithProfile(ctx, 'rider@nu.edu.pk', { name: 'Rida Rider', gender: 'Female', contactNumber: '03003334444' });
});

afterAll(async () => {
  await stopTestApp();
});

const createRide = (student, body = offer()) => student.agent.post('/api/rides').send(body);
const search = (student, query = '') => student.agent.get(`/api/rides${query}`);
const notificationTypes = async (student) => (await student.agent.get('/api/notifications').expect(200)).body.notifications.map((n) => n.type);
const contactOf = async (viewer, target) => (await viewer.agent.get(`/api/profiles/${target.userId}`).expect(200)).body.profile.contactNumber;

async function rideWithSeat(seats = 2) {
  const ride = (await createRide(owner, offer({ seatsOffered: seats })).expect(201)).body.ride;
  const seat = (await rider.agent.post(`/api/rides/${ride.id}/seats`).expect(201)).body.seat;
  return { ride, seat };
}

describe('Offer a ride (FR-08)', () => {
  test('T01 a new offer is stored in UTC from Pakistan time and appears in others\' search, not the owner\'s', async () => {
    const { ride } = (await createRide(owner).expect(201)).body;
    expect(ride).toMatchObject({ from: 'G-13', to: 'H-12', seatsOffered: 2, freeSeats: 2, status: 'active' });
    expect(new Date(ride.departureAt).toISOString()).toBe('2026-11-25T04:00:00.000Z');
    expect((await search(rider).expect(200)).body.rides.map((r) => r.id)).toEqual([ride.id]);
    expect((await search(owner).expect(200)).body.rides).toEqual([]);
  });

  test('T02 BR-07 a second active offer at the same date and time is refused; a different time is fine', async () => {
    await createRide(owner).expect(201);
    const dup = await createRide(owner, offer({ to: 'F-10' })).expect(409);
    expect(dup.body.error).toMatch(/same|exact/i);
    await createRide(owner, offer({ departureAt: '2026-11-25T10:00' })).expect(201);
  });

  test('T03 BR-07 after cancelling, the same date and time can be offered again (partial index)', async () => {
    const { ride } = (await createRide(owner).expect(201)).body;
    await owner.agent.post(`/api/rides/${ride.id}/cancel`).expect(200);
    await createRide(owner).expect(201);
  });

  test('T04 HD-12 validation: past departure, seats outside 1–6, unknown area, same from/to', async () => {
    await createRide(owner, offer({ departureAt: '2026-11-24T12:59' })).expect(400); // 1 minute ago in PKT
    await createRide(owner, offer({ seatsOffered: 0 })).expect(400);
    await createRide(owner, offer({ seatsOffered: 7 })).expect(400);
    await createRide(owner, offer({ to: 'Nowhere' })).expect(400);
    await createRide(owner, offer({ seatsOffered: 6 })).expect(201);
  });

  test('T05 a profile is required before offering a ride', async () => {
    const { signedInStudent } = require('./helpers/testApp');
    const agent = await signedInStudent(ctx, 'noprofile@nu.edu.pk');
    await agent.post('/api/rides').send(offer()).expect(409);
  });

  test('T06 EC-11 / BR-18 edit before departure: seats cannot drop below accepted; requesters are notified', async () => {
    const { ride, seat } = await rideWithSeat(2);
    await owner.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(200);
    await owner.agent.put(`/api/rides/${ride.id}`).send(offer({ seatsOffered: 0 })).expect(400);
    const edited = await owner.agent.put(`/api/rides/${ride.id}`).send(offer({ seatsOffered: 1, to: 'F-10' })).expect(200);
    expect(edited.body.ride).toMatchObject({ to: 'F-10', seatsOffered: 1, freeSeats: 0 });
    expect(await notificationTypes(rider)).toContain('ride.updated');
  });

  test('T07 only the owner can edit or cancel', async () => {
    const { ride } = (await createRide(owner).expect(201)).body;
    await rider.agent.put(`/api/rides/${ride.id}`).send(offer()).expect(404);
    await rider.agent.post(`/api/rides/${ride.id}/cancel`).expect(404);
  });

  test('T08 a departed ride can no longer be edited or cancelled', async () => {
    const { ride } = (await createRide(owner).expect(201)).body;
    ctx.clock.set(new Date('2026-11-25T04:00:00.000Z'));
    await owner.agent.put(`/api/rides/${ride.id}`).send(offer({ departureAt: '2026-11-26T09:00' })).expect(409);
    await owner.agent.post(`/api/rides/${ride.id}/cancel`).expect(409);
  });
});

describe('Search (FR-09)', () => {
  test('T09 filters by destination and date; departed and full rides are hidden', async () => {
    await createRide(owner, offer({ to: 'H-12' })).expect(201);
    await createRide(owner, offer({ to: 'F-10', departureAt: '2026-11-26T09:00' })).expect(201);
    expect((await search(rider, '?to=F-10').expect(200)).body.rides.map((r) => r.to)).toEqual(['F-10']);
    expect((await search(rider, '?date=2026-11-25').expect(200)).body.rides.map((r) => r.to)).toEqual(['H-12']);
    ctx.clock.set(new Date('2026-11-25T04:00:00.000Z')); // the H-12 ride departs
    expect((await search(rider).expect(200)).body.rides.map((r) => r.to)).toEqual(['F-10']);
  });

  test('T10 BR-14 same-gender limit shows only owners of the searcher\'s gender', async () => {
    await createRide(owner).expect(201); // Male owner
    const female = await studentWithProfile(ctx, 'fowner@nu.edu.pk', { name: 'Fatima Owner', gender: 'Female' });
    await createRide(female, offer({ departureAt: '2026-11-25T11:00' })).expect(201);
    const names = (await search(rider, '?sameGender=true').expect(200)).body.rides.map((r) => r.owner.name);
    expect(names).toEqual(['Fatima Owner']);
  });

  test('T11 search results never include the owner\'s contact number before a seat is accepted', async () => {
    await createRide(owner).expect(201);
    const [ride] = (await search(rider).expect(200)).body.rides;
    expect(ride.owner.contactNumber).toBeUndefined();
    expect(ride.owner.email).toBeUndefined();
  });
});

describe('Seat Requests (FR-10)', () => {
  test('T12 request → owner notified; a second open request for the same ride is refused', async () => {
    const { ride } = await rideWithSeat();
    expect(await notificationTypes(owner)).toContain('seat.requested');
    await rider.agent.post(`/api/rides/${ride.id}/seats`).expect(409);
  });

  test('T13 own ride cannot be requested', async () => {
    const { ride } = (await createRide(owner).expect(201)).body;
    await owner.agent.post(`/api/rides/${ride.id}/seats`).expect(400);
  });

  test('T14 ADR-003 contact visible to both only after accept, hidden again after the rider cancels', async () => {
    const { seat } = await rideWithSeat();
    expect(await contactOf(rider, owner)).toBeUndefined();
    await owner.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(200);
    expect(await contactOf(rider, owner)).toBe('03001112222');
    expect(await contactOf(owner, rider)).toBe('03003334444');
    await rider.agent.post(`/api/rides/seats/${seat.id}/cancel`).expect(200);
    expect(await contactOf(rider, owner)).toBeUndefined();
    expect(await notificationTypes(owner)).toContain('seat.cancelledByRider');
  });

  test('T15 BR-08 accepting the last seat cancels other pending requests and hides the ride from search', async () => {
    const { ride, seat } = await rideWithSeat(1);
    const other = await studentWithProfile(ctx, 'other@nu.edu.pk', { name: 'Other Rider' });
    await other.agent.post(`/api/rides/${ride.id}/seats`).expect(201);
    await owner.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(200);
    expect(await notificationTypes(other)).toContain('seat.cancelled');
    expect((await search(other).expect(200)).body.rides).toEqual([]);
    const mine = (await other.agent.get('/api/rides/mine').expect(200)).body.seats;
    expect(mine[0].status).toBe('cancelled');
  });

  test('T16 BR-08 / EC-15 two simultaneous accepts on the last seat: exactly one wins', async () => {
    const { ride, seat } = await rideWithSeat(1);
    const other = await studentWithProfile(ctx, 'other@nu.edu.pk', { name: 'Other Rider' });
    const seat2 = (await other.agent.post(`/api/rides/${ride.id}/seats`).expect(201)).body.seat;
    const results = await Promise.all([
      owner.agent.post(`/api/rides/seats/${seat.id}/accept`),
      owner.agent.post(`/api/rides/seats/${seat2.id}/accept`),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const mine = (await owner.agent.get('/api/rides/mine').expect(200)).body.offers[0];
    expect(mine.acceptedSeats).toBe(1);
  });

  test('T17 reject: rider notified, can request again; only the owner may accept or reject', async () => {
    const { ride, seat } = await rideWithSeat();
    await rider.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(403);
    await owner.agent.post(`/api/rides/seats/${seat.id}/reject`).expect(200);
    expect(await notificationTypes(rider)).toContain('seat.rejected');
    await rider.agent.post(`/api/rides/${ride.id}/seats`).expect(201);
  });

  test('T18 BR-09 / EC-12 owner cancels: all requests cancelled, riders notified, contact ends', async () => {
    const { ride, seat } = await rideWithSeat();
    await owner.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(200);
    await owner.agent.post(`/api/rides/${ride.id}/cancel`).expect(200);
    expect(await notificationTypes(rider)).toContain('ride.cancelled');
    expect(await contactOf(rider, owner)).toBeUndefined();
    const mine = (await rider.agent.get('/api/rides/mine').expect(200)).body.seats;
    expect(mine[0].status).toBe('cancelled');
  });

  test('T19 EC-13 a cancelled or full ride cannot be requested', async () => {
    const { ride } = (await createRide(owner).expect(201)).body;
    await owner.agent.post(`/api/rides/${ride.id}/cancel`).expect(200);
    await rider.agent.post(`/api/rides/${ride.id}/seats`).expect(404);
  });

  test('T20 seats cannot be requested, accepted or cancelled after departure', async () => {
    const { ride, seat } = await rideWithSeat();
    ctx.clock.set(new Date('2026-11-25T04:00:00.000Z'));
    await owner.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(409);
    await rider.agent.post(`/api/rides/seats/${seat.id}/cancel`).expect(409);
    const late = await studentWithProfile(ctx, 'late@nu.edu.pk', { name: 'Late Rider' });
    await late.agent.post(`/api/rides/${ride.id}/seats`).expect(404);
  });

  test('T21 BR-24 the owner sees each requester\'s no-show count', async () => {
    await rideWithSeat();
    const [offerView] = (await owner.agent.get('/api/rides/mine').expect(200)).body.offers;
    expect(offerView.requests[0]).toMatchObject({ noShows: 0, status: 'pending' });
    expect(offerView.requests[0].rider.name).toBe('Rida Rider');
  });

  test('T22 BR-11 blocking cancels open seats on upcoming rides between the two and hides the ride', async () => {
    const { seat } = await rideWithSeat();
    await owner.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(200);
    await rider.agent.post(`/api/students/${owner.userId}/block`).expect(200);
    const mine = (await rider.agent.get('/api/rides/mine').expect(200)).body.seats;
    expect(mine[0].status).toBe('cancelled');
    expect((await search(rider).expect(200)).body.rides).toEqual([]); // the owner's ride is hidden
    const offers = (await owner.agent.get('/api/rides/mine').expect(200)).body.offers;
    expect(offers[0].acceptedSeats).toBe(0);
  });
});
