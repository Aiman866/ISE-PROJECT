// S05 — Connection requests, contact sharing & notifications.
// Test IDs match evidence/slices/S05-connections/tests.md.
const request = require('supertest');
const mongoose = require('mongoose');

const { startTestApp, stopTestApp, resetDatabase, signedInAdmin, studentWithProfile } = require('./helpers/testApp');
const { Connection, ConnectionRequest } = require('../src/modules/connections/connection.models');
const { Notification } = require('../src/modules/notifications/notification.model');

let ctx;
let ayesha;
let bilal;

const PHONE_A = '03001111111';
const PHONE_B = '03002222222';

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  ayesha = await studentWithProfile(ctx, 'ayesha@nu.edu.pk', { name: 'Ayesha', contactNumber: PHONE_A });
  bilal = await studentWithProfile(ctx, 'bilal@nu.edu.pk', { name: 'Bilal', contactNumber: PHONE_B });
});

afterAll(async () => {
  await stopTestApp();
});

const send = (from, to, category = 'friend') =>
  from.agent.post('/api/connections/requests').send({ recipientId: to.userId, category });
const incoming = async (student) => (await student.agent.get('/api/connections/requests').expect(200)).body.incoming;
const profileOf = async (viewer, target) => (await viewer.agent.get(`/api/profiles/${target.userId}`).expect(200)).body.profile;

describe('Request lifecycle (FR-04)', () => {
  test('T01 AC-FR04-1 accept -> friend Connection, both see each other\'s number, no email', async () => {
    const sent = await send(ayesha, bilal).expect(201);
    const accepted = await bilal.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
    expect(accepted.body.connection).toEqual({ userId: ayesha.userId, category: 'friend' });

    expect((await profileOf(ayesha, bilal)).contactNumber).toBe(PHONE_B);
    expect((await profileOf(bilal, ayesha)).contactNumber).toBe(PHONE_A);

    const list = await ayesha.agent.get('/api/connections').expect(200);
    expect(list.body.connections).toEqual([expect.objectContaining({ userId: bilal.userId, categories: ['friend'] })]);

    const bulk = await ayesha.agent.get(`/api/profiles?ids=${bilal.userId}`).expect(200);
    expect(bulk.body.profiles[0].contactNumber).toBe(PHONE_B);
    expect(JSON.stringify(bulk.body) + JSON.stringify(list.body)).not.toMatch(/@/);

    const notes = await ayesha.agent.get('/api/notifications').expect(200);
    expect(notes.body.notifications[0].type).toBe('connection.accepted');
  });

  test('T02 AC-FR04-2 withdraw -> gone for the recipient, no Connection', async () => {
    const sent = await send(ayesha, bilal).expect(201);
    expect(await incoming(bilal)).toHaveLength(1);
    await ayesha.agent.post(`/api/connections/requests/${sent.body.request.id}/withdraw`).expect(200);
    expect(await incoming(bilal)).toHaveLength(0);
    expect(await Connection.countDocuments()).toBe(0);
  });

  test('T03 AC-FR04-3 reject -> no Connection, sender notified, no contact shared', async () => {
    const sent = await send(ayesha, bilal).expect(201);
    await bilal.agent.post(`/api/connections/requests/${sent.body.request.id}/reject`).expect(200);
    expect(await Connection.countDocuments()).toBe(0);
    const notes = (await ayesha.agent.get('/api/notifications').expect(200)).body.notifications;
    expect(notes.map((n) => n.type)).toContain('connection.rejected');
    expect(await profileOf(ayesha, bilal)).not.toHaveProperty('contactNumber');
  });

  test('T06 NFR-03 no contact number before acceptance', async () => {
    await send(ayesha, bilal).expect(201);
    expect(await profileOf(ayesha, bilal)).not.toHaveProperty('contactNumber');
    expect(await profileOf(bilal, ayesha)).not.toHaveProperty('contactNumber');
  });
});

describe('Notifications (FR-14)', () => {
  test('T04 AC-FR14-1 request notification is listed, then gone after clearing', async () => {
    await send(ayesha, bilal).expect(201);
    const before = (await bilal.agent.get('/api/notifications').expect(200)).body.notifications;
    expect(before).toEqual([expect.objectContaining({ type: 'connection.requested' })]);
    await bilal.agent.post('/api/notifications/clear').send({ ids: before.map((n) => n.id) }).expect(204);
    expect((await bilal.agent.get('/api/notifications').expect(200)).body.notifications).toEqual([]);
  });

  test('T05 EC-24 clearing removes only what was shown; a newer one stays', async () => {
    await send(ayesha, bilal, 'friend').expect(201);
    const shown = (await bilal.agent.get('/api/notifications').expect(200)).body.notifications;
    await send(ayesha, bilal, 'studyPartner').expect(201); // arrives after the list was shown
    await bilal.agent.post('/api/notifications/clear').send({ ids: shown.map((n) => n.id) }).expect(204);
    const after = (await bilal.agent.get('/api/notifications').expect(200)).body.notifications;
    expect(after).toHaveLength(1);
    expect(after[0].text).toMatch(/study partner/);
  });

  test('clearing someone else\'s notification does nothing; bad ids -> 400', async () => {
    await send(ayesha, bilal).expect(201);
    const ids = (await bilal.agent.get('/api/notifications').expect(200)).body.notifications.map((n) => n.id);
    await ayesha.agent.post('/api/notifications/clear').send({ ids }).expect(204);
    expect((await bilal.agent.get('/api/notifications').expect(200)).body.notifications).toHaveLength(1);
    await bilal.agent.post('/api/notifications/clear').send({ ids: ['nope'] }).expect(400);
  });
});

describe('One pending request per pair per category (BR-03, D-09, EC-05)', () => {
  test('T07 same direction and reverse direction are both refused', async () => {
    await send(ayesha, bilal).expect(201);
    await send(ayesha, bilal).expect(409);
    await send(bilal, ayesha).expect(409);
  });

  test('T08 EC-05 simultaneous A->B and B->A: exactly one pending request', async () => {
    const [a, b] = await Promise.all([send(ayesha, bilal), send(bilal, ayesha)]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect(await ConnectionRequest.countDocuments({ status: 'pending' })).toBe(1);
  });

  test('T09 different categories are independent', async () => {
    await send(ayesha, bilal, 'friend').expect(201);
    await send(ayesha, bilal, 'studyPartner').expect(201);
    expect(await incoming(bilal)).toHaveLength(2);
  });

  test('T10 already connected in that category -> 409; another category still allowed', async () => {
    const sent = await send(ayesha, bilal).expect(201);
    await bilal.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
    await send(bilal, ayesha, 'friend').expect(409);
    await send(bilal, ayesha, 'roommate').expect(201);
  });

  test('T11 D-18 a new request after rejection or withdrawal is allowed', async () => {
    const first = await send(ayesha, bilal).expect(201);
    await bilal.agent.post(`/api/connections/requests/${first.body.request.id}/reject`).expect(200);
    const second = await send(ayesha, bilal).expect(201);
    await ayesha.agent.post(`/api/connections/requests/${second.body.request.id}/withdraw`).expect(200);
    await send(ayesha, bilal).expect(201);
  });
});

describe('Validation and permissions', () => {
  test.each([
    ['yourself', (s) => ({ recipientId: s.userId, category: 'friend' }), 400],
    ['an unknown student', () => ({ recipientId: new mongoose.Types.ObjectId().toString(), category: 'friend' }), 404],
    ['a malformed id', () => ({ recipientId: 'abc', category: 'friend' }), 404],
    ['an invalid category', () => ({ recipientId: bilal.userId, category: 'enemy' }), 400],
  ])('T12 request to %s -> %i', async (_name, body, status) => {
    await ayesha.agent.post('/api/connections/requests').send(body(ayesha)).expect(status);
  });

  test('T12 the admin account cannot receive requests', async () => {
    const admin = await signedInAdmin(ctx);
    const adminId = (await admin.get('/api/auth/me').expect(200)).body.user.id;
    await ayesha.agent.post('/api/connections/requests').send({ recipientId: adminId, category: 'friend' }).expect(404);
  });

  test('T13 only the right person may act, and only on pending requests', async () => {
    const sent = await send(ayesha, bilal).expect(201);
    const id = sent.body.request.id;
    const carol = await studentWithProfile(ctx, 'carol@nu.edu.pk', { name: 'Carol' });
    await ayesha.agent.post(`/api/connections/requests/${id}/accept`).expect(403);
    await bilal.agent.post(`/api/connections/requests/${id}/withdraw`).expect(403);
    await carol.agent.post(`/api/connections/requests/${id}/accept`).expect(404);
    await bilal.agent.post(`/api/connections/requests/${id}/reject`).expect(200);
    await bilal.agent.post(`/api/connections/requests/${id}/accept`).expect(409);
  });

  test('T14 accepting twice at the same moment creates one Connection', async () => {
    const sent = await send(ayesha, bilal).expect(201);
    const url = `/api/connections/requests/${sent.body.request.id}/accept`;
    const results = await Promise.all([bilal.agent.post(url), bilal.agent.post(url)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await Connection.countDocuments()).toBe(1);
  });

  test('T16 signed out -> 401; admin -> 403', async () => {
    await request(ctx.app).get('/api/connections').expect(401);
    await request(ctx.app).get('/api/notifications').expect(401);
    const admin = await signedInAdmin(ctx);
    await admin.get('/api/connections').expect(403);
  });
});

describe('Transactions (ADR-004)', () => {
  test('T15 if writing the notification fails, the accept is rolled back completely', async () => {
    const sent = await send(ayesha, bilal).expect(201);
    const notificationsBefore = await Notification.countDocuments();
    const notifications = ctx.modules.notifications.service;
    const realNotify = notifications.notify;
    notifications.notify = async () => {
      throw new Error('Simulated failure while writing the notification');
    };
    const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await bilal.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(500);
    } finally {
      notifications.notify = realNotify;
      logSpy.mockRestore();
    }
    expect((await ConnectionRequest.findById(sent.body.request.id)).status).toBe('pending');
    expect(await Connection.countDocuments()).toBe(0);
    expect(await Notification.countDocuments()).toBe(notificationsBefore);
    await bilal.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
  });
});

describe('Relationship lookup for the Connect button', () => {
  test('shows pending direction and connected categories', async () => {
    const sent = await send(ayesha, bilal, 'friend').expect(201);
    let rel = (await bilal.agent.get(`/api/connections/with/${ayesha.userId}`).expect(200)).body;
    expect(rel.pending).toEqual([expect.objectContaining({ id: sent.body.request.id, direction: 'incoming', category: 'friend' })]);
    await bilal.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
    rel = (await ayesha.agent.get(`/api/connections/with/${bilal.userId}`).expect(200)).body;
    expect(rel).toEqual({ categories: ['friend'], pending: [] });
  });
});
