// S06 — Block & report. Test IDs match evidence/slices/S06-block-report/tests.md.
const request = require('supertest');
const mongoose = require('mongoose');

const { startTestApp, stopTestApp, resetDatabase, signedInAdmin, studentWithProfile } = require('./helpers/testApp');
const { Block, Connection, ConnectionRequest } = require('../src/modules/connections/connection.models');
const { Notification } = require('../src/modules/notifications/notification.model');

let ctx;
let ayesha;
let bilal;

const COMPLETE = { interests: ['Coding'], availability: ['Mon-E'], studyHabit: 'Group study' };

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  ayesha = await studentWithProfile(ctx, 'ayesha@nu.edu.pk', { name: 'Ayesha', contactNumber: '03001111111', ...COMPLETE });
  bilal = await studentWithProfile(ctx, 'bilal@nu.edu.pk', { name: 'Bilal', contactNumber: '03002222222', ...COMPLETE });
});

afterAll(async () => {
  await stopTestApp();
});

const block = (from, to) => from.agent.post(`/api/students/${to.userId}/block`);
const report = (from, to, reason = 'Sent me rude messages after we met.') =>
  from.agent.post('/api/reports').send({ reportedUserId: to.userId, reason });

// AC-FR05-1 setup: a friend Connection plus a pending study-partner request.
async function connectedWithPendingRequest() {
  const friend = await ayesha.agent.post('/api/connections/requests').send({ recipientId: bilal.userId, category: 'friend' }).expect(201);
  await bilal.agent.post(`/api/connections/requests/${friend.body.request.id}/accept`).expect(200);
  await bilal.agent.post('/api/connections/requests').send({ recipientId: ayesha.userId, category: 'studyPartner' }).expect(201);
  expect((await ayesha.agent.get(`/api/profiles/${bilal.userId}`).expect(200)).body.profile.contactNumber).toBe('03002222222');
}

describe('Blocking (FR-05, BR-05)', () => {
  test('T01 AC-FR05-1 block removes the Connection, cancels the request, hides contact and profile', async () => {
    await connectedWithPendingRequest();
    await block(ayesha, bilal).expect(200);

    expect(await Connection.countDocuments()).toBe(0);
    const study = await ConnectionRequest.findOne({ category: 'studyPartner' });
    expect(study.status).toBe('cancelled');

    await bilal.agent.get(`/api/profiles/${ayesha.userId}`).expect(404);
    await bilal.agent.post('/api/connections/requests').send({ recipientId: ayesha.userId, category: 'friend' }).expect(404);
    const bulk = await bilal.agent.get(`/api/profiles?ids=${ayesha.userId}`).expect(200);
    expect(bulk.body.profiles).toEqual([]);
  });

  test('T02 two-way: neither sees the other in profiles, matches or connections', async () => {
    await connectedWithPendingRequest();
    await block(ayesha, bilal).expect(200);

    await ayesha.agent.get(`/api/profiles/${bilal.userId}`).expect(404);
    for (const [viewer, other] of [[ayesha, 'Bilal'], [bilal, 'Ayesha']]) {
      const matches = await viewer.agent.get('/api/matches?category=friend').expect(200);
      expect(matches.body.results.map((r) => r.name)).not.toContain(other);
      expect((await viewer.agent.get('/api/connections').expect(200)).body.connections).toEqual([]);
      const requests = (await viewer.agent.get('/api/connections/requests').expect(200)).body;
      expect([...requests.incoming, ...requests.outgoing]).toEqual([]);
    }
  });

  test('T02 no notification is sent to the blocked student', async () => {
    const before = await Notification.countDocuments({ recipientId: bilal.userId });
    await block(ayesha, bilal).expect(200);
    expect(await Notification.countDocuments({ recipientId: bilal.userId })).toBe(before);
  });

  test('T03 blocking the same student again -> 409', async () => {
    await block(ayesha, bilal).expect(200);
    const res = await block(ayesha, bilal).expect(409);
    expect(res.body.error).toMatch(/already blocked/);
  });

  test('T04 block yourself -> 400; unknown or malformed id -> 404; the admin -> 404', async () => {
    await block(ayesha, ayesha).expect(400);
    await ayesha.agent.post(`/api/students/${new mongoose.Types.ObjectId()}/block`).expect(404);
    await ayesha.agent.post('/api/students/not-an-id/block').expect(404);
    const admin = await signedInAdmin(ctx);
    const adminId = (await admin.get('/api/auth/me').expect(200)).body.user.id;
    await ayesha.agent.post(`/api/students/${adminId}/block`).expect(404);
  });

  test('T05 block is all-or-nothing: a failure after writing the Block changes nothing', async () => {
    await connectedWithPendingRequest();
    const connections = ctx.modules.connections.service;
    const real = connections.cancelPendingBetween;
    connections.cancelPendingBetween = async () => {
      throw new Error('Simulated failure in the middle of a block');
    };
    const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await block(ayesha, bilal).expect(500);
    } finally {
      connections.cancelPendingBetween = real;
      logSpy.mockRestore();
    }
    expect(await Block.countDocuments()).toBe(0);
    expect(await Connection.countDocuments()).toBe(1);
    expect(await ConnectionRequest.countDocuments({ status: 'pending' })).toBe(1);
    await block(ayesha, bilal).expect(200);
  });
});

describe('Reporting (FR-05, BR-13, BR-17)', () => {
  test('T06 AC-FR05-2 the report with its reason appears in the admin list', async () => {
    const res = await report(ayesha, bilal).expect(201);
    expect(res.body.report).toEqual({ id: expect.any(String), status: 'open' });

    const admin = await signedInAdmin(ctx);
    const { reports } = (await admin.get('/api/admin/reports').expect(200)).body;
    expect(reports).toEqual([
      expect.objectContaining({
        reason: 'Sent me rude messages after we met.',
        status: 'open',
        reporter: expect.objectContaining({ email: 'ayesha@nu.edu.pk' }),
        reported: expect.objectContaining({ email: 'bilal@nu.edu.pk' }),
      }),
    ]);
  });

  test('T07 BR-13 the reported student is not told, stays active, and nothing exposes the report', async () => {
    await report(ayesha, bilal).expect(201);
    expect(await Notification.countDocuments({ recipientId: bilal.userId })).toBe(0);
    await bilal.agent.get('/api/auth/me').expect(200);
    await bilal.agent.get('/api/admin/reports').expect(403);
    const visibleToBilal = [
      await bilal.agent.get('/api/notifications'),
      await bilal.agent.get(`/api/profiles/${ayesha.userId}`),
      await bilal.agent.get('/api/connections/requests'),
    ].map((r) => JSON.stringify(r.body)).join(' ');
    expect(visibleToBilal).not.toMatch(/report|rude messages/i);
  });

  test.each([
    [9, 400],
    [10, 201],
    [500, 201],
    [501, 400],
  ])('T08 BVA reason length %i -> %i', async (length, status) => {
    const carol = await studentWithProfile(ctx, `carol${length}@nu.edu.pk`, { name: 'Carol' });
    await report(ayesha, carol, 'x'.repeat(length)).expect(status);
  });

  test('T08 whitespace does not count towards the minimum', async () => {
    await report(ayesha, bilal, `   ${'x'.repeat(9)}   `).expect(400);
  });

  test('T09 report yourself -> 400; unknown student -> 404', async () => {
    await report(ayesha, ayesha).expect(400);
    await ayesha.agent.post('/api/reports').send({ reportedUserId: new mongoose.Types.ObjectId(), reason: 'A long enough reason.' }).expect(404);
  });

  test('T10 a second open report about the same student -> 409; others may still report', async () => {
    await report(ayesha, bilal).expect(201);
    await report(ayesha, bilal).expect(409);
    const carol = await studentWithProfile(ctx, 'carol@nu.edu.pk', { name: 'Carol' });
    await report(carol, bilal).expect(201);
  });

  test('T11 BR-17 the report stays open when the reported student blocks the reporter', async () => {
    await report(ayesha, bilal).expect(201);
    await block(bilal, ayesha).expect(200);
    const admin = await signedInAdmin(ctx);
    const { reports } = (await admin.get('/api/admin/reports').expect(200)).body;
    expect(reports[0].status).toBe('open');
  });

  test('a student can report someone they already blocked ("Block & report")', async () => {
    await block(ayesha, bilal).expect(200);
    await report(ayesha, bilal).expect(201);
  });
});

describe('Access', () => {
  test('T12 students cannot read reports; signed-out users cannot block or report', async () => {
    await ayesha.agent.get('/api/admin/reports').expect(403);
    await request(ctx.app).post(`/api/students/${bilal.userId}/block`).expect(401);
    await request(ctx.app).post('/api/reports').send({}).expect(401);
    await request(ctx.app).get('/api/admin/reports').expect(401);
  });
});
