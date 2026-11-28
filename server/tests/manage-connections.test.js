// S19 — Manage connections: blocked list, unblock, re-block, remove a Connection (PRD D-20, D-21).
// Test IDs match evidence/slices/S19-manage-connections/tests.md.
const request = require('supertest');
const mongoose = require('mongoose');

const { startTestApp, stopTestApp, resetDatabase, studentWithProfile } = require('./helpers/testApp');
const { Connection } = require('../src/modules/connections/connection.models');
const { Notification } = require('../src/modules/notifications/notification.model');

let ctx;
let ayesha;
let bilal;
let carol;

const COMPLETE = { interests: ['Coding'], availability: ['Mon-E'], studyHabit: 'Group study' };

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  ayesha = await studentWithProfile(ctx, 'ayesha@nu.edu.pk', { name: 'Ayesha Khan', contactNumber: '03001111111', ...COMPLETE });
  bilal = await studentWithProfile(ctx, 'bilal@nu.edu.pk', { name: 'Bilal Ahmed', contactNumber: '03002222222', ...COMPLETE });
  carol = await studentWithProfile(ctx, 'carol@seecs.edu.pk', { name: 'Carol Shah', ...COMPLETE });
});

afterAll(async () => {
  await stopTestApp();
});

const block = (from, to) => from.agent.post(`/api/students/${to.userId}/block`);
const unblock = (from, to) => from.agent.delete(`/api/students/${to.userId}/block`);
const blockedList = async (student) => (await student.agent.get('/api/students/blocked').expect(200)).body.blocked;

async function connect(a, b, category = 'friend') {
  const sent = await a.agent.post('/api/connections/requests').send({ recipientId: b.userId, category }).expect(201);
  await b.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
}

describe('Blocked list (D-20)', () => {
  test('T01 lists only the students I blocked, with name and university, no contact or photo', async () => {
    await block(ayesha, bilal).expect(200);
    await block(carol, ayesha).expect(200); // someone who blocked Ayesha is NOT in her list

    const list = await blockedList(ayesha);
    expect(list).toEqual([{ userId: bilal.userId, name: 'Bilal Ahmed', university: 'FAST', blockedAt: expect.any(String) }]);
    expect(JSON.stringify(list)).not.toMatch(/0300|photo|@/);
    expect(await blockedList(bilal)).toEqual([]);
  });
});

describe('Unblock and block again (D-20)', () => {
  test('T02 unblock restores visibility but not the old Connection; a new request is possible', async () => {
    await connect(ayesha, bilal);
    await block(ayesha, bilal).expect(200);
    await bilal.agent.get(`/api/profiles/${ayesha.userId}`).expect(404);

    await unblock(ayesha, bilal).expect(200);
    const profile = (await bilal.agent.get(`/api/profiles/${ayesha.userId}`).expect(200)).body.profile;
    expect(profile).not.toHaveProperty('contactNumber'); // Connection is not restored
    expect(await Connection.countDocuments()).toBe(0);
    const matches = await bilal.agent.get('/api/matches?category=friend').expect(200);
    expect(matches.body.results.map((r) => r.name)).toContain('Ayesha Khan');
    await bilal.agent.post('/api/connections/requests').send({ recipientId: ayesha.userId, category: 'friend' }).expect(201);
    expect(await blockedList(ayesha)).toEqual([]);
  });

  test('T03 the same student can be blocked again after unblocking', async () => {
    await block(ayesha, bilal).expect(200);
    await unblock(ayesha, bilal).expect(200);
    await block(ayesha, bilal).expect(200);
    await bilal.agent.get(`/api/profiles/${ayesha.userId}`).expect(404);
  });

  test('T04 only the blocker can undo a block; mutual blocks need both to unblock', async () => {
    await block(ayesha, bilal).expect(200);
    await unblock(bilal, ayesha).expect(404); // Bilal did not block Ayesha

    await block(bilal, ayesha).expect(200); // now mutual
    await unblock(ayesha, bilal).expect(200);
    await ayesha.agent.get(`/api/profiles/${bilal.userId}`).expect(404); // Bilal's block still hides them
    await unblock(bilal, ayesha).expect(200);
    await ayesha.agent.get(`/api/profiles/${bilal.userId}`).expect(200);
  });

  test('T06 unblock someone not blocked / malformed id -> 404; no notifications are sent', async () => {
    await unblock(ayesha, carol).expect(404);
    await ayesha.agent.delete('/api/students/not-an-id/block').expect(404);
    await block(ayesha, bilal).expect(200);
    await unblock(ayesha, bilal).expect(200);
    expect(await Notification.countDocuments({ recipientId: bilal.userId })).toBe(0);
  });
});

describe('Remove a Connection — "unfriend" (D-21)', () => {
  test('T05 removing one category keeps the others; contact stays while another remains', async () => {
    await connect(ayesha, bilal, 'friend');
    await connect(bilal, ayesha, 'studyPartner');

    await ayesha.agent.delete(`/api/connections/with/${bilal.userId}/friend`).expect(204);
    const rel = (await ayesha.agent.get(`/api/connections/with/${bilal.userId}`).expect(200)).body;
    expect(rel.categories).toEqual(['studyPartner']);
    expect((await ayesha.agent.get(`/api/profiles/${bilal.userId}`).expect(200)).body.profile.contactNumber).toBe('03002222222');

    await bilal.agent.delete(`/api/connections/with/${ayesha.userId}/studyPartner`).expect(204); // either side may remove
    expect(await Connection.countDocuments()).toBe(0);
    expect((await ayesha.agent.get(`/api/profiles/${bilal.userId}`).expect(200)).body.profile).not.toHaveProperty('contactNumber');
    expect((await ayesha.agent.get('/api/connections').expect(200)).body.connections).toEqual([]);

    await ayesha.agent.post('/api/connections/requests').send({ recipientId: bilal.userId, category: 'friend' }).expect(201);
  });

  test('T06 not connected / bad category / malformed id -> clear errors; no notification', async () => {
    await ayesha.agent.delete(`/api/connections/with/${bilal.userId}/friend`).expect(404);
    await ayesha.agent.delete(`/api/connections/with/${bilal.userId}/enemy`).expect(400);
    await ayesha.agent.delete('/api/connections/with/xyz/friend').expect(404);
    await connect(ayesha, bilal);
    const before = await Notification.countDocuments({ recipientId: bilal.userId });
    await ayesha.agent.delete(`/api/connections/with/${bilal.userId}/friend`).expect(204);
    expect(await Notification.countDocuments({ recipientId: bilal.userId })).toBe(before);
  });
});

describe('Access', () => {
  test('T07 signed-out users cannot use any of these', async () => {
    const id = new mongoose.Types.ObjectId();
    await request(ctx.app).get('/api/students/blocked').expect(401);
    await request(ctx.app).delete(`/api/students/${id}/block`).expect(401);
    await request(ctx.app).delete(`/api/connections/with/${id}/friend`).expect(401);
  });
});
