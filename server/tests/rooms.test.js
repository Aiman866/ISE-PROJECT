// S08 — Room Listings: list, manage, search and request (FR-06, FR-07).
// Test IDs match evidence/slices/S08-room-listings/tests.md. Fake clock: 2026-11-24 (Pakistan time).
const request = require('supertest');

const { startTestApp, stopTestApp, resetDatabase, studentWithProfile } = require('./helpers/testApp');
const { ConnectionRequest } = require('../src/modules/connections/connection.models');

let ctx;
let seeker;

const TODAY = '2026-11-24';
const TOMORROW = '2026-11-25';
const YESTERDAY = '2026-11-23';
const rm = (budget, preferredLocation, cleanliness, sleepHabit, smoking) => ({ budget, preferredLocation, cleanliness, sleepHabit, smoking });
const listing = (overrides = {}) => ({ location: 'H-12', rentShare: 12000, moveInDate: TOMORROW, placesAvailable: 1, ...overrides });

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  seeker = await studentWithProfile(ctx, 'seeker@nu.edu.pk', {
    name: 'Seeker',
    gender: 'Female',
    roommate: rm(15000, 'H-12', 4, 'Early', false),
  });
});

afterAll(async () => {
  await stopTestApp();
});

async function lister(email, name, extra = {}) {
  return studentWithProfile(ctx, email, { name, gender: 'Female', roommate: rm(15000, 'H-12', 4, 'Early', true), ...extra });
}
const createListing = (student, body = listing()) => student.agent.post('/api/rooms').send(body);
const searchRooms = (student, query = '') => student.agent.get(`/api/rooms${query}`);
const summary = (res) => res.body.listings.map((l) => [l.owner.name, l.rentShare, l.location, l.score]);

describe('Manage a listing (FR-07)', () => {
  test('T01 AC-FR07-1 a new listing appears in other students\' search', async () => {
    const farah = await lister('farah@nu.edu.pk', 'Farah');
    const created = await createListing(farah).expect(201);
    expect(created.body.listing).toMatchObject({ location: 'H-12', rentShare: 12000, moveInDate: TOMORROW, placesAvailable: 1, status: 'active' });
    const res = await searchRooms(seeker).expect(200);
    expect(summary(res)).toEqual([['Farah', 12000, 'H-12', 85]]);
    expect((await searchRooms(farah).expect(200)).body.listings).toEqual([]); // never your own
  });

  test('T02 AC-FR07-2 mark filled: gone from search, request cancelled + sender notified, no new request', async () => {
    const farah = await lister('farah@nu.edu.pk', 'Farah');
    const { id } = (await createListing(farah).expect(201)).body.listing;
    await seeker.agent.post(`/api/rooms/${id}/request`).expect(201);

    await farah.agent.post(`/api/rooms/${id}/filled`).expect(200);

    expect((await searchRooms(seeker).expect(200)).body.listings).toEqual([]);
    expect((await ConnectionRequest.findOne({ listingId: id })).status).toBe('cancelled');
    const notes = (await seeker.agent.get('/api/notifications').expect(200)).body.notifications;
    expect(notes.map((n) => n.type)).toContain('room.unavailable');
    const again = await seeker.agent.post(`/api/rooms/${id}/request`).expect(404);
    expect(again.body.error).toBe('This listing is no longer available.');
  });

  test('T03 AC-FR07-3 a second active listing is refused; after filling, a new one is allowed', async () => {
    const farah = await lister('farah@nu.edu.pk', 'Farah');
    const { id } = (await createListing(farah).expect(201)).body.listing;
    const res = await createListing(farah, listing({ location: 'G-13' })).expect(409);
    expect(res.body.error).toMatch(/only one active listing/i);
    await farah.agent.post(`/api/rooms/${id}/filled`).expect(200);
    await createListing(farah, listing({ location: 'G-13' })).expect(201);
  });

  test('T04 concurrency: two creates at the same moment -> exactly one listing', async () => {
    const farah = await lister('farah@nu.edu.pk', 'Farah');
    const results = await Promise.all([createListing(farah), createListing(farah, listing({ location: 'G-13' }))]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  test('T05 edit and update places; only while active; only the owner', async () => {
    const farah = await lister('farah@nu.edu.pk', 'Farah');
    const { id } = (await createListing(farah).expect(201)).body.listing;
    const edited = await farah.agent.put(`/api/rooms/${id}`).send(listing({ rentShare: 13000, placesAvailable: 2 })).expect(200);
    expect(edited.body.listing).toMatchObject({ rentShare: 13000, placesAvailable: 2 });

    await seeker.agent.put(`/api/rooms/${id}`).send(listing()).expect(404);
    await seeker.agent.post(`/api/rooms/${id}/filled`).expect(404);
    await seeker.agent.delete(`/api/rooms/${id}`).expect(404);

    await farah.agent.post(`/api/rooms/${id}/filled`).expect(200);
    await farah.agent.put(`/api/rooms/${id}`).send(listing()).expect(409);
    await farah.agent.post(`/api/rooms/${id}/filled`).expect(409);
  });

  test('T06 delete cancels the listing\'s pending requests with notice; my listings view', async () => {
    const farah = await lister('farah@nu.edu.pk', 'Farah');
    const { id } = (await createListing(farah).expect(201)).body.listing;
    await seeker.agent.post(`/api/rooms/${id}/request`).expect(201);
    expect((await farah.agent.get('/api/rooms/mine').expect(200)).body.active.id).toBe(id);

    await farah.agent.delete(`/api/rooms/${id}`).expect(204);
    expect((await ConnectionRequest.findOne({ listingId: id })).status).toBe('cancelled');
    expect((await farah.agent.get('/api/rooms/mine').expect(200)).body.active).toBeNull();
    await seeker.agent.get(`/api/rooms/${id}`).expect(404);
  });

  test('T07 a roommate request NOT from this listing is not cancelled when it is filled', async () => {
    const farah = await lister('farah@nu.edu.pk', 'Farah');
    const { id } = (await createListing(farah).expect(201)).body.listing;
    await seeker.agent.post('/api/connections/requests').send({ recipientId: farah.userId, category: 'roommate' }).expect(201);
    await farah.agent.post(`/api/rooms/${id}/filled`).expect(200);
    expect((await ConnectionRequest.findOne({ senderId: seeker.userId })).status).toBe('pending');
  });

  test('a profile is required to create a listing', async () => {
    const { signedInStudent } = require('./helpers/testApp');
    const fresh = await signedInStudent(ctx, 'fresh@nu.edu.pk');
    await fresh.post('/api/rooms').send(listing()).expect(409);
  });
});

describe('Validation (PRD D-03, D-06)', () => {
  test.each([
    ['rentShare', 999, 400],
    ['rentShare', 1000, 201],
    ['rentShare', 200000, 201],
    ['rentShare', 200001, 400],
    ['placesAvailable', 0, 400],
    ['placesAvailable', 1, 201],
    ['placesAvailable', 10, 201],
    ['placesAvailable', 11, 400],
    ['moveInDate', YESTERDAY, 400],
    ['moveInDate', TODAY, 201],
    ['moveInDate', '2026-02-30', 400],
    ['moveInDate', 'next week', 400],
    ['location', 'Lahore', 400],
  ])('T08 BVA/EP %s = %s -> %i', async (field, value, status) => {
    const safe = `${field}-${value}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const farah = await lister(`farah-${safe}@nu.edu.pk`, 'Farah');
    await createListing(farah, listing({ [field]: value })).expect(status);
  });
});

describe('Search (FR-06)', () => {
  test('T09 AC-FR06-1 budget 15,000 + area H-12 shows only the 12,000 listing in H-12, with details and score', async () => {
    const a = await lister('a@nu.edu.pk', 'Cheap H-12');
    const b = await lister('b@nu.edu.pk', 'Expensive H-12');
    const c = await lister('c@nu.edu.pk', 'Cheap G-13');
    await createListing(a, listing({ rentShare: 12000, location: 'H-12' })).expect(201);
    await createListing(b, listing({ rentShare: 18000, location: 'H-12' })).expect(201);
    await createListing(c, listing({ rentShare: 12000, location: 'G-13' })).expect(201);

    const res = await searchRooms(seeker, '?budget=15000&location=H-12').expect(200);
    expect(summary(res)).toEqual([['Cheap H-12', 12000, 'H-12', 85]]);
    expect(res.body.listings[0].owner.roommate).toEqual(rm(15000, 'H-12', 4, 'Early', true));
    expect(JSON.stringify(res.body)).not.toMatch(/0300\d{7}|@/);
  });

  test('T10 AC-FR06-2 same-gender limit shows only same-gender listers', async () => {
    const f = await lister('f@nu.edu.pk', 'Female lister', { gender: 'Female' });
    const m = await lister('m@nu.edu.pk', 'Male lister', { gender: 'Male' });
    await createListing(f).expect(201);
    await createListing(m).expect(201);
    expect((await searchRooms(seeker).expect(200)).body.listings).toHaveLength(2);
    const res = await searchRooms(seeker, '?sameGender=true').expect(200);
    expect(res.body.listings.map((l) => l.owner.name)).toEqual(['Female lister']);
  });

  test('T11 AC-FR06-3 a roommate request from a listing reaches the lister and records the listing', async () => {
    const farah = await lister('farah@nu.edu.pk', 'Farah');
    const { id } = (await createListing(farah).expect(201)).body.listing;
    await seeker.agent.post(`/api/rooms/${id}/request`).expect(201);
    const incoming = (await farah.agent.get('/api/connections/requests').expect(200)).body.incoming;
    expect(incoming).toEqual([expect.objectContaining({ userId: seeker.userId, category: 'roommate' })]);
    expect(String((await ConnectionRequest.findOne({ senderId: seeker.userId })).listingId)).toBe(id);
    await farah.agent.post(`/api/rooms/${id}/request`).expect(400); // own listing
  });

  test('T12 AC-FR06-4 85% listing first; lister without roommate fields after it, no score, still requestable', async () => {
    const noFields = await studentWithProfile(ctx, 'nofields@nu.edu.pk', { name: 'No roommate fields', gender: 'Female' });
    const hamza = await lister('hamza@nu.edu.pk', 'Eighty-five');
    await createListing(noFields).expect(201); // newer listings do not jump ahead of scored ones
    await createListing(hamza).expect(201);

    const res = await searchRooms(seeker).expect(200);
    expect(res.body.listings.map((l) => [l.owner.name, l.score])).toEqual([
      ['Eighty-five', 85],
      ['No roommate fields', null],
    ]);
    await seeker.agent.post(`/api/rooms/${res.body.listings[1].id}/request`).expect(201);
  });

  test('a seeker without roommate fields still sees listings, all without scores', async () => {
    const incomplete = await studentWithProfile(ctx, 'incomplete@nu.edu.pk', { name: 'Incomplete seeker' });
    await createListing(await lister('farah@nu.edu.pk', 'Farah')).expect(201);
    const res = await searchRooms(incomplete).expect(200);
    expect(res.body.seekerComplete).toBe(false);
    expect(res.body.listings.map((l) => l.score)).toEqual([null]);
  });

  test('listings of a student who blocked me are hidden', async () => {
    const farah = await lister('farah@nu.edu.pk', 'Farah');
    await createListing(farah).expect(201);
    await farah.agent.post(`/api/students/${seeker.userId}/block`).expect(200);
    expect((await searchRooms(seeker).expect(200)).body.listings).toEqual([]);
  });

  test.each([['?budget=999'], ['?budget=abc'], ['?location=Lahore'], ['?sameGender=maybe']])(
    'T13 EP invalid search filter %s -> 400',
    async (query) => {
      await searchRooms(seeker, query).expect(400);
    },
  );

  test('T14 signed out -> 401', async () => {
    await request(ctx.app).get('/api/rooms').expect(401);
    await request(ctx.app).post('/api/rooms').send(listing()).expect(401);
  });
});
