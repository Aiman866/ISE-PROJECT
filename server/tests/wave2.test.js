// Wave 2 test phase (HD-45 → HD-49): automated checks for the server side of S24–S35.
// S23 (landing), S28 (dashboard, client-only composition) and S29 (UI feel) have no server code;
// they were checked in the browser (see their slice records).
// Fake clock: 2026-11-24 08:00 UTC = Tuesday 13:00 Pakistan time.
const mongoose = require('mongoose');
const request = require('supertest');

const { startTestApp, stopTestApp, resetDatabase, studentWithProfile, signedInAdmin } = require('./helpers/testApp');
const { bestFit, budgetFit, moveInFit } = require('../src/modules/matching/engine/bestFit');
const { rational, toNumber } = require('../src/modules/matching/engine/rational');

let ctx;
const TOMORROW = '2026-11-25';
const rm = (budget, preferredLocation = 'H-12', cleanliness = 4, sleepHabit = 'Early', smoking = false) => ({ budget, preferredLocation, cleanliness, sleepHabit, smoking });
const friendFields = { interests: ['Coding', 'Cricket', 'Music'], availability: ['Mon-E', 'Wed-E'], studyHabit: 'Pair study' };

beforeAll(async () => {
  ctx = await startTestApp();
});
beforeEach(async () => {
  await resetDatabase(ctx);
});
afterAll(async () => {
  await stopTestApp();
});

async function connect(a, b, category = 'friend') {
  const sent = await a.agent.post('/api/connections/requests').send({ recipientId: b.userId, category }).expect(201);
  await b.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
}
const notificationTypes = async (s) => (await s.agent.get('/api/notifications').expect(200)).body.notifications.map((n) => n.type);
const listing = (overrides = {}) => ({ location: 'H-12', rentShare: 12000, moveInDate: TOMORROW, placesAvailable: 1, ...overrides });

// ---- S24 "Why this match" breakdown (D-26) --------------------------------------------------------
describe('S24 Why-this-match breakdown (D-26)', () => {
  test('W24-1 each friend match has one row per field; points add up to the score; labels from Profiles', async () => {
    const me = await studentWithProfile(ctx, 'me@nu.edu.pk', { name: 'Me', ...friendFields });
    await studentWithProfile(ctx, 'b@nu.edu.pk', { name: 'Bee', interests: ['Coding', 'Music', 'Art'], availability: ['Mon-E'] });
    const [r] = (await me.agent.get('/api/matches?category=friend').expect(200)).body.results;
    expect(r.breakdown.map((b) => [b.field, b.label, b.weight])).toEqual([
      ['interests', 'Interests', 70],
      ['availability', 'Availability', 30],
    ]);
    expect(r.breakdown.reduce((s, b) => s + b.points, 0)).toBe(r.score); // 35 + 15 = 50
    expect(r.breakdown.map((b) => b.match)).toEqual([50, 50]);
  });

  test('W24-2 scored room listings carry a breakdown; listings without a score do not (BR-21.3)', async () => {
    const seeker = await studentWithProfile(ctx, 'seek@nu.edu.pk', { name: 'Seeker', roommate: rm(15000) });
    const full = await studentWithProfile(ctx, 'full@nu.edu.pk', { name: 'Full', roommate: rm(15000) });
    const none = await studentWithProfile(ctx, 'none@nu.edu.pk', { name: 'NoRoommateFields' });
    await full.agent.post('/api/rooms').send(listing()).expect(201);
    await none.agent.post('/api/rooms').send(listing({ rentShare: 11000 })).expect(201);
    const ls = (await seeker.agent.get('/api/rooms').expect(200)).body.listings;
    const scored = ls.find((l) => l.score !== null);
    expect(scored.breakdown).toHaveLength(5);
    expect(scored.breakdown.reduce((s, b) => s + b.points, 0)).toBe(scored.score);
    expect(ls.find((l) => l.score === null).breakdown).toBeUndefined();
  });
});

// ---- S25 Profile strength (D-27) --------------------------------------------------------------------
describe('S25 Profile strength (D-27)', () => {
  test('W25-1 5 of 11 items filled → 45 %, tips name the missing roommate fields and the photo', async () => {
    const me = await studentWithProfile(ctx, 'me@nu.edu.pk', { name: 'Me', ...friendFields });
    const { strength } = (await me.agent.get('/api/profiles/me').expect(200)).body.profile;
    expect(strength.items).toHaveLength(11);
    expect(strength.percent).toBe(45); // 5/11 = 45.45 → 45 (half-up)
    expect(strength.tips).toEqual([{ category: 'roommate', missing: ['Budget', 'Preferred area', 'Cleanliness', 'Sleep habit', 'Smoking'] }]);
    expect(strength.items.find((i) => i.key === 'photo').done).toBe(false);
  });

  test('W25-2 all matching fields → 91 % (photo missing) and no category tips; another student never sees strength', async () => {
    const me = await studentWithProfile(ctx, 'me@nu.edu.pk', { name: 'Me', ...friendFields, roommate: rm(15000) });
    const other = await studentWithProfile(ctx, 'o@nu.edu.pk', { name: 'Other' });
    const { strength } = (await me.agent.get('/api/profiles/me').expect(200)).body.profile;
    expect(strength.percent).toBe(91); // 10/11 = 90.9 → 91
    expect(strength.tips).toEqual([]);
    const seen = (await other.agent.get(`/api/profiles/${me.userId}`).expect(200)).body.profile;
    expect(seen).not.toHaveProperty('strength');
  });
});

// ---- S26 Trust badges (D-28) -------------------------------------------------------------------------
describe('S26 Trust badges (D-28)', () => {
  test('W26-1 public profile has memberSince; reputation = BR-25 rating + completed rides, never no-shows', async () => {
    const owner = await studentWithProfile(ctx, 'owner@nu.edu.pk', { name: 'Owner', gender: 'Male' });
    const rider = await studentWithProfile(ctx, 'rider@nu.edu.pk', { name: 'Rider' });
    const viewer = await studentWithProfile(ctx, 'viewer@nu.edu.pk', { name: 'Viewer' });
    const ride = (await owner.agent.post('/api/rides').send({ from: 'G-13', to: 'H-12', departureAt: '2026-11-25T09:00', seatsOffered: 1 }).expect(201)).body.ride;
    const seat = (await rider.agent.post(`/api/rides/${ride.id}/seats`).expect(201)).body.seat;
    await owner.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(200);
    ctx.clock.set(new Date('2026-11-25T05:00:00.000Z'));
    await owner.agent.post(`/api/rides/seats/${seat.id}/mark`).send({ mark: 'rode' }).expect(200);
    await rider.agent.post(`/api/rides/seats/${seat.id}/mark`).send({ mark: 'rode' }).expect(200);
    await rider.agent.post(`/api/rides/seats/${seat.id}/rating`).send({ stars: 5 }).expect(200);

    expect((await viewer.agent.get(`/api/profiles/${owner.userId}`).expect(200)).body.profile.memberSince).toBeTruthy();
    const rep = (await viewer.agent.get(`/api/rides/reputation/${owner.userId}`).expect(200)).body;
    expect(rep).toEqual({ rating: { count: 1, average: null }, completedRides: 1 }); // average only from 3 (BR-25)
    expect(JSON.stringify(rep)).not.toMatch(/noShow/i);
    expect((await viewer.agent.get(`/api/rides/reputation/${rider.userId}`).expect(200)).body.completedRides).toBe(1);
  });

  test('W26-2 unknown, malformed, blocked and signed-out requests are refused', async () => {
    const a = await studentWithProfile(ctx, 'a@nu.edu.pk', { name: 'Asma' });
    const b = await studentWithProfile(ctx, 'b@nu.edu.pk', { name: 'Bilal' });
    await a.agent.get('/api/rides/reputation/aaaaaaaaaaaaaaaaaaaaaaaa').expect(404);
    await a.agent.get('/api/rides/reputation/xyz').expect(404);
    await b.agent.post(`/api/students/${a.userId}/block`).expect(200);
    await a.agent.get(`/api/rides/reputation/${b.userId}`).expect(404);
    await b.agent.get(`/api/rides/reputation/${a.userId}`).expect(404);
    await request(ctx.app).get(`/api/rides/reputation/${a.userId}`).expect(401);
    await a.agent.get(`/api/rides/reputation/${a.userId}`).expect(200); // own badges
  });
});

// ---- S27 Settle-up (D-29) -------------------------------------------------------------------------------
describe('S27 Settle-up per person (D-29)', () => {
  test('W27-1 net per person from both sides; paid shares and settled bills drop out', async () => {
    const kamran = await studentWithProfile(ctx, 'k@nu.edu.pk', { name: 'Kamran' });
    const sara = await studentWithProfile(ctx, 's@nu.edu.pk', { name: 'Sara' });
    await connect(kamran, sara);
    const bill = (body) => ({ title: 'Groceries', total: 1500, date: '2026-11-24', splitType: 'equal', ...body });
    await kamran.agent.post('/api/expenses').send(bill({ participantIds: [sara.userId] })).expect(201); // Sara owes 750
    await sara.agent.post('/api/expenses').send(bill({ total: 500, participantIds: [kamran.userId] })).expect(201); // Kamran owes 250

    const k = (await kamran.agent.get('/api/expenses/settle-up').expect(200)).body;
    expect(k).toMatchObject({ owedToYou: 750, youOwe: 250 });
    expect(k.people).toEqual([{ userId: sara.userId, deleted: false, owesYou: 750, youOwe: 250, net: 500, bills: 2 }]);
    const s = (await sara.agent.get('/api/expenses/settle-up').expect(200)).body;
    expect(s.people[0]).toMatchObject({ userId: kamran.userId, net: -500 });

    const first = (await kamran.agent.get('/api/expenses').expect(200)).body.expenses.find((e) => e.total === 1500);
    await kamran.agent.post(`/api/expenses/${first.id}/shares/${sara.userId}/paid`).expect(200);
    expect((await kamran.agent.get('/api/expenses/settle-up').expect(200)).body.people[0]).toMatchObject({ owesYou: 0, youOwe: 250, net: -250, bills: 1 });
    await request(ctx.app).get('/api/expenses/settle-up').expect(401);
  });

  test('W27-2 a deleted participant is grouped as "Deleted student" (BR-16)', async () => {
    const payer = await studentWithProfile(ctx, 'p@nu.edu.pk', { name: 'Payer' });
    const gone = await studentWithProfile(ctx, 'g@nu.edu.pk', { name: 'Gone' });
    await connect(payer, gone);
    await payer.agent.post('/api/expenses').send({ title: 'Rent', total: 2000, date: '2026-11-24', splitType: 'equal', participantIds: [gone.userId] }).expect(201);
    await gone.agent.delete('/api/students/me').send({ password: 'password123' }).expect(200);
    const { people } = (await payer.agent.get('/api/expenses/settle-up').expect(200)).body;
    expect(people).toEqual([{ userId: null, deleted: true, owesYou: 1000, youOwe: 0, net: 1000, bills: 1 }]);
  });
});

// ---- S30 Admin charts (D-31) -----------------------------------------------------------------------------
describe('S30 Admin charts (D-31)', () => {
  test('W30-1 overview has sign-ups for 14 days (zero days included, PKT); students cannot read it', async () => {
    const s = await studentWithProfile(ctx, 'a@nu.edu.pk', { name: 'Asma' });
    ctx.clock.set(new Date()); // accounts get real creation times; look at today's window
    const admin = await signedInAdmin(ctx);
    const { signups } = (await admin.get('/api/admin/overview').expect(200)).body;
    expect(signups).toHaveLength(ctx.config.admin.signupChartDays);
    expect(signups.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.day) && Number.isInteger(d.n))).toBe(true);
    expect(signups.reduce((sum, d) => sum + d.n, 0)).toBeGreaterThanOrEqual(1);
    await s.agent.get('/api/admin/overview').expect(403);
  });
});

// ---- S31 Room listing details (D-32) -----------------------------------------------------------------------
describe('S31 Room listing details (D-32)', () => {
  test('W31-1 amenities validated and de-duplicated; who-can-apply validated', async () => {
    const lister = await studentWithProfile(ctx, 'l@nu.edu.pk', { name: 'Lister' });
    await lister.agent.post('/api/rooms').send(listing({ amenities: ['Pool'] })).expect(400);
    await lister.agent.post('/api/rooms').send(listing({ listingFor: 'Aliens' })).expect(400);
    const l = (await lister.agent.post('/api/rooms').send(listing({ amenities: ['Wi-Fi', 'AC', 'Wi-Fi'], listingFor: 'Female' })).expect(201)).body.listing;
    expect([l.amenities, l.listingFor]).toEqual([['Wi-Fi', 'AC'], 'Female']);
  });

  test('W31-2 girls-only listing hidden from boys and their request refused; must-have filter uses all chosen amenities', async () => {
    const lister = await studentWithProfile(ctx, 'l@nu.edu.pk', { name: 'Lister', gender: 'Female' });
    const girl = await studentWithProfile(ctx, 'g@nu.edu.pk', { name: 'Girl', gender: 'Female' });
    const boy = await studentWithProfile(ctx, 'b@nu.edu.pk', { name: 'Boy', gender: 'Male' });
    const l = (await lister.agent.post('/api/rooms').send(listing({ amenities: ['Wi-Fi', 'AC'], listingFor: 'Female' })).expect(201)).body.listing;
    const ids = async (s, q = '') => (await s.agent.get(`/api/rooms${q}`).expect(200)).body.listings.map((x) => x.id);
    expect(await ids(girl)).toEqual([l.id]);
    expect(await ids(boy)).toEqual([]);
    await boy.agent.post(`/api/rooms/${l.id}/request`).expect(404);
    expect(await ids(girl, '?amenities=Wi-Fi,AC')).toEqual([l.id]);
    expect(await ids(girl, '?amenities=Wi-Fi,Parking')).toEqual([]);
    await girl.agent.get('/api/rooms?amenities=Pool').expect(400);
  });

  test('W31-3 regression: a listing stored before S31 (no listingFor field) is still visible to everyone', async () => {
    const lister = await studentWithProfile(ctx, 'l@nu.edu.pk', { name: 'Lister' });
    const boy = await studentWithProfile(ctx, 'b@nu.edu.pk', { name: 'Boy', gender: 'Male' });
    await mongoose.connection.db.collection('roomListings').insertOne({
      ownerId: new mongoose.Types.ObjectId(lister.userId),
      location: 'H-12',
      rentShare: 12000,
      moveInDate: TOMORROW,
      placesAvailable: 1,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect((await boy.agent.get('/api/rooms').expect(200)).body.listings).toHaveLength(1);
  });
});

// ---- S32 Saved searches + alerts (D-33) ----------------------------------------------------------------------
describe('S32 Saved searches and alerts (D-33)', () => {
  const roomSearch = { location: 'H-12', budget: '20000', amenities: ['Wi-Fi'], sameGender: false };

  test('W32-1 save / list / delete; duplicate 409; empty 400; at most 5; another student\'s search 404', async () => {
    const a = await studentWithProfile(ctx, 'a@nu.edu.pk', { name: 'Asma' });
    const b = await studentWithProfile(ctx, 'b@nu.edu.pk', { name: 'Bilal' });
    const saved = (await a.agent.post('/api/rooms/saved-searches').send(roomSearch).expect(201)).body.search;
    await a.agent.post('/api/rooms/saved-searches').send(roomSearch).expect(409);
    await a.agent.post('/api/rooms/saved-searches').send({}).expect(400);
    for (const budget of ['10000', '11000', '12000', '13000']) await a.agent.post('/api/rooms/saved-searches').send({ budget }).expect(201);
    await a.agent.post('/api/rooms/saved-searches').send({ budget: '14000' }).expect(409); // 6th
    expect((await a.agent.get('/api/rooms/saved-searches').expect(200)).body.searches).toHaveLength(5);
    await b.agent.delete(`/api/rooms/saved-searches/${saved.id}`).expect(404);
    await a.agent.delete(`/api/rooms/saved-searches/${saved.id}`).expect(204);
    await a.agent.post('/api/rides/saved-searches').send({}).expect(400); // ride search needs a destination
  });

  test('W32-2 a new listing alerts matching searches once; gender rule (D-32) and blocks respected; no alert on edit', async () => {
    const lister = await studentWithProfile(ctx, 'l@nu.edu.pk', { name: 'Lister', gender: 'Female' });
    const girl = await studentWithProfile(ctx, 'g@nu.edu.pk', { name: 'Girl', gender: 'Female' });
    const boy = await studentWithProfile(ctx, 'b@nu.edu.pk', { name: 'Boy', gender: 'Male' });
    const blocked = await studentWithProfile(ctx, 'x@nu.edu.pk', { name: 'Blocked', gender: 'Female' });
    const pricey = await studentWithProfile(ctx, 'p@nu.edu.pk', { name: 'LowBudget', gender: 'Female' });
    for (const s of [girl, boy, blocked]) await s.agent.post('/api/rooms/saved-searches').send(roomSearch).expect(201);
    await girl.agent.post('/api/rooms/saved-searches').send({ location: 'H-12' }).expect(201); // second matching search
    await pricey.agent.post('/api/rooms/saved-searches').send({ budget: '10000' }).expect(201); // too cheap to match
    await lister.agent.post(`/api/students/${blocked.userId}/block`).expect(200);

    const l = (await lister.agent.post('/api/rooms').send(listing({ amenities: ['Wi-Fi'], listingFor: 'Female' })).expect(201)).body.listing;
    const count = async (s) => (await notificationTypes(s)).filter((t) => t === 'room.savedSearchMatch').length;
    expect(await count(girl)).toBe(1); // two matching searches, one alert
    expect(await count(boy)).toBe(0);
    expect(await count(blocked)).toBe(0);
    expect(await count(pricey)).toBe(0);
    await lister.agent.put(`/api/rooms/${l.id}`).send(listing({ amenities: ['Wi-Fi'], listingFor: 'Female', rentShare: 11000 })).expect(200);
    expect(await count(girl)).toBe(1);
  });

  test('W32-3 a new ride alerts a matching ride search (destination + day)', async () => {
    const owner = await studentWithProfile(ctx, 'o@nu.edu.pk', { name: 'Owner' });
    const rider = await studentWithProfile(ctx, 'r@nu.edu.pk', { name: 'Rider' });
    const otherDay = await studentWithProfile(ctx, 'd@nu.edu.pk', { name: 'OtherDay' });
    await rider.agent.post('/api/rides/saved-searches').send({ to: 'H-11' }).expect(201);
    await otherDay.agent.post('/api/rides/saved-searches').send({ to: 'H-11', date: '2026-11-30' }).expect(201);
    await owner.agent.post('/api/rides').send({ from: 'G-13', to: 'H-11', departureAt: '2026-11-25T09:00', seatsOffered: 2 }).expect(201);
    expect(await notificationTypes(rider)).toContain('ride.savedSearchMatch');
    expect(await notificationTypes(otherDay)).not.toContain('ride.savedSearchMatch');
  });

  test('W32-4 saved searches are deleted with the account (BR-12)', async () => {
    const a = await studentWithProfile(ctx, 'a@nu.edu.pk', { name: 'Asma' });
    await a.agent.post('/api/rooms/saved-searches').send(roomSearch).expect(201);
    await a.agent.post('/api/rides/saved-searches').send({ to: 'H-11' }).expect(201);
    await a.agent.delete('/api/students/me').send({ password: 'password123' }).expect(200);
    const db = mongoose.connection.db;
    expect(await db.collection('roomSavedSearches').countDocuments({})).toBe(0);
    expect(await db.collection('rideSavedSearches').countDocuments({})).toBe(0);
  });
});

// ---- S33 Return trip + repeating rides (D-34) ---------------------------------------------------------------------
describe('S33 Repeating rides (D-34)', () => {
  const series = (body) => ({ from: 'G-13', to: 'H-12', seatsOffered: 2, weeks: 1, ...body });

  test('W33-1 chosen weekdays become separate offers; a clashing day is skipped and listed', async () => {
    const owner = await studentWithProfile(ctx, 'o@nu.edu.pk', { name: 'Owner' });
    await owner.agent.post('/api/rides').send({ from: 'G-13', to: 'F-10', departureAt: '2026-11-26T08:00', seatsOffered: 1 }).expect(201); // Thu
    const res = (await owner.agent.post('/api/rides/series').send(series({ departureAt: '2026-11-25T08:00', repeatDays: ['Wed', 'Thu', 'Fri'] })).expect(201)).body;
    expect(res.created.map((r) => new Date(r.departureAt).toISOString())).toEqual(['2026-11-25T03:00:00.000Z', '2026-11-27T03:00:00.000Z']);
    expect(res.skipped).toEqual([{ departureAt: '2026-11-26T03:00:00.000Z', reason: 'you already have a ride at that time' }]);
  });

  test('W33-2 a past day is skipped (HD-12); nothing left → 409; bad weeks/days → 400', async () => {
    const owner = await studentWithProfile(ctx, 'o@nu.edu.pk', { name: 'Owner' });
    // Now = Tue 13:00 PKT, so Tue 09:00 is past; Wed 09:00 is created.
    const res = (await owner.agent.post('/api/rides/series').send(series({ departureAt: '2026-11-24T09:00', repeatDays: ['Tue', 'Wed'] })).expect(201)).body;
    expect(res.created).toHaveLength(1);
    expect(res.skipped).toEqual([{ departureAt: '2026-11-24T04:00:00.000Z', reason: 'in the past' }]);
    await owner.agent.post('/api/rides/series').send(series({ departureAt: '2026-11-24T09:00', repeatDays: ['Tue', 'Wed'] })).expect(409);
    await owner.agent.post('/api/rides/series').send(series({ departureAt: '2026-11-25T08:00', repeatDays: ['Wed'], weeks: 5 })).expect(400);
    await owner.agent.post('/api/rides/series').send(series({ departureAt: '2026-11-25T08:00', repeatDays: [] })).expect(400);
    await owner.agent.post('/api/rides/series').send(series({ departureAt: '2026-11-25T08:00', repeatDays: ['Funday'] })).expect(400);
  });

  test('W33-3 each day is a normal ride: its own seats; 4 weeks of weekdays = 20 offers', async () => {
    const owner = await studentWithProfile(ctx, 'o@nu.edu.pk', { name: 'Owner' });
    const res = (await owner.agent.post('/api/rides/series').send(series({ departureAt: '2026-11-25T07:30', repeatDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], weeks: 4 })).expect(201)).body;
    expect(res.created).toHaveLength(20 - 0); // 28 days from Wed 25 Nov: 20 weekdays
    expect(new Set(res.created.map((r) => r.id)).size).toBe(20);
    expect(res.created.every((r) => r.freeSeats === 2)).toBe(true);
  });
});

// ---- S34 Best fit (D-35) ------------------------------------------------------------------------------------------
describe('S34 Best fit (D-35)', () => {
  const params = { weights: { match: 70, budget: 20, moveIn: 10 }, moveInFullDays: 14, moveInZeroDays: 90 };

  test.each([
    [90, 14000, 15000, 7, 93, [63, 20, 10]],
    [90, 18000, 15000, 52, 84, [63, 16, 5]],
    [67.5, 14000, null, 100, 67, [47, 20, 0]],
    [100, 30000, 15000, 14, 80, [70, 0, 10]],
  ])('W34-1 engine: score %s, rent %s, budget %s, %s days → %s', (score, rent, budget, days, expected, parts) => {
    const r = bestFit({ scoreExact: rational(score * 2, 2), rent, budget, daysToMoveIn: days }, params);
    expect(r.display).toBe(expected);
    expect(r.parts.map((p) => p.points)).toEqual(parts);
  });

  test('W34-2 engine boundaries: budget fit and move-in fit', () => {
    expect(toNumber(budgetFit(15000, 15000))).toBe(1);
    expect(toNumber(budgetFit(30000, 15000))).toBe(0);
    expect(toNumber(budgetFit(45000, 15000))).toBe(0); // never negative
    expect(toNumber(moveInFit(14, params))).toBe(1);
    expect(toNumber(moveInFit(90, params))).toBe(0);
    expect(toNumber(moveInFit(52, params))).toBeCloseTo(0.5);
  });

  test('W34-3 API: default order is the Match Score order; sort=bestFit orders by Best fit; bad sort 400', async () => {
    const seeker = await studentWithProfile(ctx, 'seek@nu.edu.pk', { name: 'Seeker', roommate: rm(15000) });
    const twin = await studentWithProfile(ctx, 'twin@nu.edu.pk', { name: 'Twin', roommate: rm(15000) }); // 100 %
    const close = await studentWithProfile(ctx, 'close@nu.edu.pk', { name: 'Close', roommate: rm(15000, 'H-12', 4, 'Early', true) }); // 85 %
    await twin.agent.post('/api/rooms').send(listing({ rentShare: 30000 })).expect(201); // over budget
    await close.agent.post('/api/rooms').send(listing({ rentShare: 12000 })).expect(201);
    const byMatch = (await seeker.agent.get('/api/rooms').expect(200)).body;
    expect(byMatch.sort).toBe('match');
    expect(byMatch.listings.map((l) => l.owner.name)).toEqual(['Twin', 'Close']);
    const byFit = (await seeker.agent.get('/api/rooms?sort=bestFit').expect(200)).body;
    expect(byFit.listings.map((l) => [l.owner.name, l.score, l.bestFit.score])).toEqual([
      ['Close', 85, 90], // 59.5 + 20 + 10 = 89.5 → 90
      ['Twin', 100, 80], // 70 + 0 + 10
    ]);
    await seeker.agent.get('/api/rooms?sort=price').expect(400);
  });
});

// ---- S35 Roommate groups (D-36) -------------------------------------------------------------------------------------
describe('S35 Roommate groups (D-36)', () => {
  test('W35-1 group score = lowest pair; ordered by it; blocked pairs never grouped; incomplete searcher 409', async () => {
    const me = await studentWithProfile(ctx, 'me@nu.edu.pk', { name: 'Me', roommate: rm(15000) });
    const a = await studentWithProfile(ctx, 'a@nu.edu.pk', { name: 'Ann', roommate: rm(15000) });
    const b = await studentWithProfile(ctx, 'b@nu.edu.pk', { name: 'Bea', roommate: rm(15000) });
    const c = await studentWithProfile(ctx, 'c@nu.edu.pk', { name: 'Cat', roommate: rm(15000, 'H-12', 4, 'Early', true) });
    const { groups } = (await me.agent.get('/api/matches/groups').expect(200)).body;
    expect(groups.length).toBe(3); // 3 candidates → 3 pairs
    for (const g of groups) expect(g.score).toBe(Math.min(...g.pairs.map((p) => p.score)));
    expect(groups.map((g) => g.score)).toEqual([...groups.map((g) => g.score)].sort((x, y) => y - x));
    expect(groups[0].members.map((m) => m.name).sort()).toEqual(['Ann', 'Bea']); // 100/100/100

    await a.agent.post(`/api/students/${b.userId}/block`).expect(200);
    const after = (await me.agent.get('/api/matches/groups').expect(200)).body.groups;
    expect(after.some((g) => g.members.map((m) => m.userId).sort().join() === [a.userId, b.userId].sort().join())).toBe(false);

    const incomplete = await studentWithProfile(ctx, 'i@nu.edu.pk', { name: 'Incomplete' });
    await incomplete.agent.get('/api/matches/groups').expect(409);
    await me.agent.get('/api/matches/groups?sameGender=maybe').expect(400);
    expect(c.userId).toBeTruthy();
  });

  test('W35-2 same-gender limit keeps only students of the searcher\'s gender', async () => {
    const me = await studentWithProfile(ctx, 'me@nu.edu.pk', { name: 'Me', gender: 'Female', roommate: rm(15000) });
    await studentWithProfile(ctx, 'f1@nu.edu.pk', { name: 'F1', gender: 'Female', roommate: rm(15000) });
    await studentWithProfile(ctx, 'f2@nu.edu.pk', { name: 'F2', gender: 'Female', roommate: rm(15000) });
    await studentWithProfile(ctx, 'm1@nu.edu.pk', { name: 'M1', gender: 'Male', roommate: rm(15000) });
    const { groups } = (await me.agent.get('/api/matches/groups?sameGender=true').expect(200)).body;
    expect(groups).toHaveLength(1);
    expect(groups[0].members.map((m) => m.name).sort()).toEqual(['F1', 'F2']);
  });
});
