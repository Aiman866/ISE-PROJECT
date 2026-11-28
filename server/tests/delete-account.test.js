// S13 — Delete account, and the same cascade for admin removal (FR-02, FR-15; BR-12, BR-15,
// BR-16, BR-17; EC-03, EC-25; D-11; AC-FR02-3, AC-FR15-1).
// Test IDs match evidence/slices/S13-delete-account/tests.md.
const request = require('supertest');

const { startTestApp, stopTestApp, resetDatabase, studentWithProfile, signedInStudent, signedInAdmin } = require('./helpers/testApp');
const { Report } = require('../src/modules/administration/report.model');
const { User } = require('../src/modules/auth/auth.models');

let ctx;
let leaver;
let friend;

const PASSWORD = 'password123'; // the helper's default
const rm = { budget: 15000, preferredLocation: 'H-12', cleanliness: 4, sleepHabit: 'Early', smoking: false };

async function connect(a, b, category = 'friend') {
  const sent = await a.agent.post('/api/connections/requests').send({ recipientId: b.userId, category }).expect(201);
  await b.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
}
const notificationTypes = async (student) => (await student.agent.get('/api/notifications').expect(200)).body.notifications.map((n) => n.type);
const deleteMe = (student, password = PASSWORD) => student.agent.delete('/api/students/me').send({ password });

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  leaver = await studentWithProfile(ctx, 'leaver@nu.edu.pk', { name: 'Lena Leaver', roommate: rm });
  friend = await studentWithProfile(ctx, 'friend@nu.edu.pk', { name: 'Fiza Friend', roommate: rm });
});

afterAll(async () => {
  await stopTestApp();
});

describe('Delete my account (FR-02)', () => {
  test('T01 the password must be re-entered; a wrong one changes nothing', async () => {
    await deleteMe(leaver, 'wrong-password').expect(400);
    await leaver.agent.delete('/api/students/me').send({}).expect(400); // no password at all
    await leaver.agent.get('/api/profiles/me').expect(200);
  });

  test('T02 deletion signs the student out; the account can no longer sign in', async () => {
    await deleteMe(leaver).expect(200);
    await leaver.agent.get('/api/profiles/me').expect(401);
    await request(ctx.app).post('/api/auth/login').send({ email: 'leaver@nu.edu.pk', password: PASSWORD }).expect(401);
    expect(await User.exists({ email: 'leaver@nu.edu.pk' })).toBeNull();
  });

  test('T03 D-11 the same email may register again as a new account (unlike admin removal)', async () => {
    await deleteMe(leaver).expect(200);
    await signedInStudent(ctx, 'leaver@nu.edu.pk');
  });

  test('T04 AC-FR02-3 Connection, pending request and Room Listing are removed; the requester is told', async () => {
    await connect(leaver, friend);
    const third = await studentWithProfile(ctx, 'third@nu.edu.pk', { name: 'Third', roommate: rm });
    await leaver.agent.post('/api/connections/requests').send({ recipientId: third.userId, category: 'friend' }).expect(201);
    const listing = (await leaver.agent.post('/api/rooms').send({ location: 'H-12', rentShare: 12000, moveInDate: '2026-11-25', placesAvailable: 1 }).expect(201)).body.listing;
    await third.agent.post(`/api/rooms/${listing.id}/request`).expect(201);

    await deleteMe(leaver).expect(200);

    expect((await friend.agent.get('/api/connections').expect(200)).body.connections).toEqual([]);
    expect((await third.agent.get('/api/connections/requests').expect(200)).body).toMatchObject({ incoming: [], outgoing: [] });
    expect((await third.agent.get('/api/rooms').expect(200)).body.listings).toEqual([]);
    expect(await notificationTypes(third)).toContain('room.unavailable');
    await friend.agent.get(`/api/profiles/${leaver.userId}`).expect(404);
  });

  test('T05 AC-FR02-3 an upcoming Ride Offer is cancelled and its riders told; the leaver\'s seat elsewhere is freed', async () => {
    const ride = (await leaver.agent.post('/api/rides').send({ from: 'G-13', to: 'H-12', departureAt: '2026-11-25T09:00', seatsOffered: 2 }).expect(201)).body.ride;
    await friend.agent.post(`/api/rides/${ride.id}/seats`).expect(201);
    const friendsRide = (await friend.agent.post('/api/rides').send({ from: 'G-13', to: 'F-10', departureAt: '2026-11-26T09:00', seatsOffered: 1 }).expect(201)).body.ride;
    const seat = (await leaver.agent.post(`/api/rides/${friendsRide.id}/seats`).expect(201)).body.seat;
    await friend.agent.post(`/api/rides/seats/${seat.id}/accept`).expect(200);

    await deleteMe(leaver).expect(200);

    expect(await notificationTypes(friend)).toEqual(expect.arrayContaining(['ride.cancelled', 'seat.cancelledByRider']));
    const mine = (await friend.agent.get('/api/rides/mine').expect(200)).body;
    expect(mine.seats[0].status).toBe('cancelled');
    expect(mine.offers[0]).toMatchObject({ acceptedSeats: 0, freeSeats: 1 });
  });

  test('T06 BR-12 / BR-16 Shared Expenses stay, with the leaver shown as "Deleted student"; their paid-by expense is frozen', async () => {
    await connect(leaver, friend);
    const asParticipant = (await friend.agent.post('/api/expenses').send({ title: 'Groceries', total: 900, date: '2026-11-24', splitType: 'equal', participantIds: [leaver.userId] }).expect(201)).body.expense;
    const asPayer = (await leaver.agent.post('/api/expenses').send({ title: 'Internet', total: 2000, date: '2026-11-24', splitType: 'equal', participantIds: [friend.userId] }).expect(201)).body.expense;

    await deleteMe(leaver).expect(200);

    const list = (await friend.agent.get('/api/expenses').expect(200)).body.expenses;
    const kept = list.find((e) => e.id === asParticipant.id);
    expect(kept.shares.map((s) => (s.deleted ? 'Deleted student' : s.userId))).toEqual([friend.userId, 'Deleted student']);
    const frozen = list.find((e) => e.id === asPayer.id);
    expect(frozen).toMatchObject({ payerDeleted: true, payerId: null, youOwe: 1000, canEdit: false });
  });

  test('T07 BR-17 open reports about the student are closed (reporter not notified)', async () => {
    await friend.agent.post('/api/reports').send({ reportedUserId: leaver.userId, reason: 'Inappropriate messages on WhatsApp.' }).expect(201);
    await deleteMe(leaver).expect(200);
    expect((await Report.findOne({ reportedUserId: leaver.userId })).status).toBe('closed');
    // The admin still sees it as history: closed, with the account shown as deleted.
    const admin = await signedInAdmin(ctx);
    const [shown] = (await admin.get('/api/admin/reports').expect(200)).body.reports;
    expect(shown).toMatchObject({ status: 'closed', reported: { status: 'deleted' } });
    expect(await notificationTypes(friend)).not.toContain('report.reviewed');
  });

  test('T08 blocks involving the leaver are removed', async () => {
    await friend.agent.post(`/api/students/${leaver.userId}/block`).expect(200);
    await deleteMe(leaver).expect(200);
    expect((await friend.agent.get('/api/students/blocked').expect(200)).body.blocked).toEqual([]);
  });
});

describe('Admin removal uses the same cascade (EC-25, AC-FR15-1)', () => {
  test('T09 removal also deletes the listing and cancels the upcoming ride; email stays blocked (BR-15)', async () => {
    await leaver.agent.post('/api/rooms').send({ location: 'H-12', rentShare: 12000, moveInDate: '2026-11-25', placesAvailable: 1 }).expect(201);
    const ride = (await leaver.agent.post('/api/rides').send({ from: 'G-13', to: 'H-12', departureAt: '2026-11-25T09:00', seatsOffered: 2 }).expect(201)).body.ride;
    await friend.agent.post(`/api/rides/${ride.id}/seats`).expect(201);
    const report = (await friend.agent.post('/api/reports').send({ reportedUserId: leaver.userId, reason: 'Fake listing, asked for advance.' }).expect(201)).body.report;

    const admin = await signedInAdmin(ctx);
    await admin.post(`/api/admin/reports/${report.id}/remove-account`).expect(200);

    expect((await friend.agent.get('/api/rooms').expect(200)).body.listings).toEqual([]);
    expect((await friend.agent.get('/api/rides').expect(200)).body.rides).toEqual([]);
    expect(await notificationTypes(friend)).toContain('ride.cancelled');
    await request(ctx.app).post('/api/auth/register').send({ email: 'leaver@nu.edu.pk', password: PASSWORD }).expect((res) => {
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
