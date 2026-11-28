// S22 — Admin overview of platform activity (HD-40). Every number is counted by the module that
// owns the data; only counts reach the admin, never who-with-whom.
// Test IDs match evidence/slices/S22-admin-overview/tests.md.
const { startTestApp, stopTestApp, resetDatabase, studentWithProfile, signedInAdmin } = require('./helpers/testApp');

let ctx;
let admin;
let ali;
let sara;
let hina;

async function connect(a, b, category) {
  const sent = await a.agent.post('/api/connections/requests').send({ recipientId: b.userId, category }).expect(201);
  await b.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
}

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  ali = await studentWithProfile(ctx, 'ali@nu.edu.pk', { name: 'Ali Khan', gender: 'Male', contactNumber: '03001110000' });
  sara = await studentWithProfile(ctx, 'sara@seecs.edu.pk', { name: 'Sara Malik' });
  hina = await studentWithProfile(ctx, 'hina@nu.edu.pk', { name: 'Hina Raza' });
  admin = await signedInAdmin(ctx);
});

afterAll(async () => {
  await stopTestApp();
});

// A small, known world: 2 connections, 1 pending request, 1 block, 1 report, 1 listing,
// 1 ride with 1 accepted seat, 1 bill (PKR 900 between Ali and Sara: Sara still owes 450).
async function buildWorld() {
  await connect(ali, sara, 'friend');
  await connect(ali, sara, 'studyPartner');
  await hina.agent.post('/api/connections/requests').send({ recipientId: ali.userId, category: 'friend' }).expect(201);
  await hina.agent.post(`/api/students/${sara.userId}/block`).expect(200);
  await sara.agent.post('/api/reports').send({ reportedUserId: hina.userId, reason: 'Rude messages on WhatsApp.' }).expect(201);
  await ali.agent.post('/api/rooms').send({ location: 'H-12', rentShare: 12000, moveInDate: '2026-11-25', placesAvailable: 1 }).expect(201);
  const ride = (await ali.agent.post('/api/rides').send({ from: 'G-13', to: 'H-12', departureAt: '2026-11-25T09:00', seatsOffered: 2 }).expect(201)).body.ride;
  const seat = (await sara.agent.post(`/api/rides/${ride.id}/seats`).expect(201)).body.seat;
  await ali.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(200);
  await ali.agent.post('/api/expenses').send({ title: 'Dinner', total: 900, date: '2026-11-24', splitType: 'equal', participantIds: [sara.userId] }).expect(201);
}

describe('Overview totals (AC-S22-1)', () => {
  test('T01 every figure matches the known world', async () => {
    await buildWorld();
    const { body } = await admin.get('/api/admin/overview').expect(200);
    expect(body.students).toMatchObject({ total: 3, verified: 3, unverified: 0, removed: 0, withProfile: 3, byUniversity: { FAST: 2, NUST: 1 } });
    expect(body.connections).toEqual({ friend: 1, studyPartner: 1, roommate: 0, total: 2 });
    expect(body.requests).toEqual({ friend: 1, studyPartner: 0, roommate: 0 });
    expect(body.blocks).toBe(1);
    expect(body.reports).toEqual({ open: 1, dismissed: 0, actioned: 0, closed: 0 });
    expect(body.rooms).toEqual({ active: 1, filled: 0 });
    expect(body.rides).toMatchObject({ upcoming: 1, departed: 0, cancelled: 0, seats: { accepted: 1, pending: 0 }, ratings: { count: 0, average: null }, openDisputes: 0 });
    expect(body.expenses).toEqual({ count: 1, open: 1, settled: 0, totalPkr: 900, outstandingPkr: 450 });
  });

  test('T02 an unverified account is counted separately', async () => {
    const request = require('supertest');
    await request(ctx.app).post('/api/auth/register').send({ email: 'new@nu.edu.pk', password: 'password123' }).expect(201);
    const { body } = await admin.get('/api/admin/overview').expect(200);
    expect(body.students).toMatchObject({ total: 4, verified: 3, unverified: 1 });
  });
});

describe('Students table (AC-S22-2)', () => {
  test('T03 each student\'s counts', async () => {
    await buildWorld();
    const { body } = await admin.get('/api/admin/students').expect(200);
    const row = (name) => body.students.find((s) => s.name === name);
    expect(row('Ali Khan')).toMatchObject({
      email: 'ali@nu.edu.pk',
      status: 'verified',
      university: 'FAST',
      connections: { friend: 1, studyPartner: 1, roommate: 0 },
      pendingRequests: 1,
      activeListing: true,
      ridesOffered: 1,
      seatsTaken: 0,
      bills: 1,
      reportsAgainst: 0,
    });
    expect(row('Sara Malik')).toMatchObject({ university: 'NUST', seatsTaken: 1, bills: 1, blocksMade: 0 });
    expect(row('Hina Raza')).toMatchObject({ reportsAgainst: 1, blocksMade: 1, pendingRequests: 1, bills: 0 });
  });

  test('T04 search by name or email (case-insensitive), 10 per page', async () => {
    for (let i = 0; i < 9; i += 1) await studentWithProfile(ctx, `extra${i}@nu.edu.pk`, { name: `Extra ${i}` });
    const all = (await admin.get('/api/admin/students').expect(200)).body;
    expect(all.page).toEqual({ number: 1, size: 10, total: 12, totalPages: 2 });
    expect((await admin.get('/api/admin/students?page=2').expect(200)).body.students).toHaveLength(2);
    expect((await admin.get('/api/admin/students?q=SARA').expect(200)).body.students.map((s) => s.name)).toEqual(['Sara Malik']);
    expect((await admin.get('/api/admin/students?q=seecs').expect(200)).body.students.map((s) => s.email)).toEqual(['sara@seecs.edu.pk']);
    await admin.get('/api/admin/students?page=0').expect(400);
  });
});

describe('Access and privacy (AC-S22-3, AC-S22-4)', () => {
  test('T05 students and signed-out users cannot see the overview or the table', async () => {
    const request = require('supertest');
    await ali.agent.get('/api/admin/overview').expect(403);
    await ali.agent.get('/api/admin/students').expect(403);
    await request(ctx.app).get('/api/admin/overview').expect(401);
  });

  test('T06 only counts: no contact numbers, no relationships, no rater or reporter ids', async () => {
    await buildWorld();
    const overview = JSON.stringify((await admin.get('/api/admin/overview').expect(200)).body);
    const table = (await admin.get('/api/admin/students').expect(200)).body.students;
    const text = overview + JSON.stringify(table);
    expect(text).not.toMatch(/0300111|contactNumber|passwordHash|reporterId/);
    const ali = table.find((s) => s.name === 'Ali Khan');
    expect(JSON.stringify(ali)).not.toContain(sara.userId); // no "connected to Sara"
  });
});
