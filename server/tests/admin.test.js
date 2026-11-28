// S07 — Admin: reports & email endings. Test IDs match evidence/slices/S07-admin/tests.md.
const request = require('supertest');
const mongoose = require('mongoose');

const {
  startTestApp,
  stopTestApp,
  resetDatabase,
  signedInAdmin,
  studentWithProfile,
  codeSentTo,
} = require('./helpers/testApp');
const { Connection, ConnectionRequest } = require('../src/modules/connections/connection.models');
const { Profile } = require('../src/modules/profiles/profile.model');
const { Notification } = require('../src/modules/notifications/notification.model');

let ctx;
let admin;
let ayesha; // reporter
let bilal; // reported student

const REASON = 'Asked for money and kept messaging after I said no.';

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  ayesha = await studentWithProfile(ctx, 'ayesha@nu.edu.pk', { name: 'Ayesha' });
  bilal = await studentWithProfile(ctx, 'bilal@nu.edu.pk', { name: 'Bilal' });
  admin = await signedInAdmin(ctx);
});

afterAll(async () => {
  await stopTestApp();
});

async function fileReport(from = ayesha, about = bilal) {
  const res = await from.agent.post('/api/reports').send({ reportedUserId: about.userId, reason: REASON }).expect(201);
  return res.body.report.id;
}
const reports = async () => (await admin.get('/api/admin/reports').expect(200)).body.reports;
const notificationTypes = async (student) =>
  (await student.agent.get('/api/notifications').expect(200)).body.notifications.map((n) => n.type);

describe('Remove a reported account (AC-FR15-1, BR-15, EC-25)', () => {
  test('T01 removed account cannot sign in, session ends, is emailed, reporter told, cannot re-register', async () => {
    const reportId = await fileReport();
    ctx.mailer.clear();

    const res = await admin.post(`/api/admin/reports/${reportId}/remove-account`).expect(200);
    expect(res.body).toEqual({ removed: true, emailSent: true });

    await bilal.agent.get('/api/auth/me').expect(401); // existing session stops working
    await request(ctx.app).post('/api/auth/login').send({ email: 'bilal@nu.edu.pk', password: 'password123' }).expect(403);

    const email = ctx.mailer.lastTo('bilal@nu.edu.pk');
    expect(email.subject).toMatch(/removed/i);

    expect(await notificationTypes(ayesha)).toContain('report.reviewed');
    expect((await reports())[0].status).toBe('actioned');

    await request(ctx.app).post('/api/auth/register').send({ email: 'bilal@nu.edu.pk', password: 'password123' }).expect(403);
  });

  test('T02 removal deletes profile, connections, pending requests and notifications; others are told via their reports', async () => {
    const carol = await studentWithProfile(ctx, 'carol@nu.edu.pk', { name: 'Carol' });
    const req = await ayesha.agent.post('/api/connections/requests').send({ recipientId: bilal.userId, category: 'friend' }).expect(201);
    await bilal.agent.post(`/api/connections/requests/${req.body.request.id}/accept`).expect(200);
    await bilal.agent.post('/api/connections/requests').send({ recipientId: carol.userId, category: 'friend' }).expect(201);
    const first = await fileReport(ayesha, bilal);
    await fileReport(carol, bilal); // second open report about the same student

    await admin.post(`/api/admin/reports/${first}/remove-account`).expect(200);

    expect(await Profile.countDocuments({ userId: bilal.userId })).toBe(0);
    expect(await Connection.countDocuments()).toBe(0);
    expect(await ConnectionRequest.countDocuments({ status: 'pending' })).toBe(0);
    expect(await Notification.countDocuments({ recipientId: bilal.userId })).toBe(0);
    await ayesha.agent.get(`/api/profiles/${bilal.userId}`).expect(404);

    expect((await reports()).map((r) => r.status)).toEqual(['actioned', 'actioned']);
    expect(await notificationTypes(carol)).toContain('report.reviewed');
  });

  test('T03 HD-13 if the removal email fails, the removal stands and the failure is logged', async () => {
    const reportId = await fileReport();
    ctx.mailer.failNext = true;
    const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const res = await admin.post(`/api/admin/reports/${reportId}/remove-account`).expect(200);
      expect(res.body).toEqual({ removed: true, emailSent: false });
      expect(logSpy).toHaveBeenCalledWith(expect.stringMatching(/Removal email failed/), expect.anything());
    } finally {
      logSpy.mockRestore();
    }
    await bilal.agent.get('/api/auth/me').expect(401);
  });

  test('T04 removal is all-or-nothing', async () => {
    const reportId = await fileReport();
    const profiles = ctx.modules.profiles.service;
    const real = profiles.deleteProfile;
    profiles.deleteProfile = async () => {
      throw new Error('Simulated failure during removal');
    };
    const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await admin.post(`/api/admin/reports/${reportId}/remove-account`).expect(500);
    } finally {
      profiles.deleteProfile = real;
      logSpy.mockRestore();
    }
    await bilal.agent.get('/api/auth/me').expect(200);
    expect((await reports())[0].status).toBe('open');
    await request(ctx.app).post('/api/auth/register').send({ email: 'bilal@nu.edu.pk', password: 'password123' }).expect(409);
  });
});

describe('Dismiss (AC-FR15-3)', () => {
  test('T05 dismiss leaves the reported account unchanged and tells the reporter', async () => {
    const reportId = await fileReport();
    await admin.post(`/api/admin/reports/${reportId}/dismiss`).expect(200);
    expect((await reports())[0].status).toBe('dismissed');
    await bilal.agent.get('/api/auth/me').expect(200);
    await ayesha.agent.get(`/api/profiles/${bilal.userId}`).expect(200);
    expect(await notificationTypes(ayesha)).toContain('report.reviewed');
    expect(await notificationTypes(bilal)).not.toContain('report.reviewed');
  });

  test('T06 a report can be acted on only while open; unknown id -> 404', async () => {
    const reportId = await fileReport();
    await admin.post(`/api/admin/reports/${reportId}/dismiss`).expect(200);
    await admin.post(`/api/admin/reports/${reportId}/dismiss`).expect(409);
    await admin.post(`/api/admin/reports/${reportId}/remove-account`).expect(409);
    await admin.post(`/api/admin/reports/${new mongoose.Types.ObjectId()}/dismiss`).expect(404);
  });

  test('after dismissing, the same student may report again', async () => {
    const reportId = await fileReport();
    await admin.post(`/api/admin/reports/${reportId}/dismiss`).expect(200);
    await fileReport();
  });
});

describe('Allowed email endings (AC-FR15-2, EC-26)', () => {
  test('T07 an added ending lets a student register and receive a code', async () => {
    await request(ctx.app).post('/api/auth/register').send({ email: 'new@uni.example.pk', password: 'password123' }).expect(400);
    await admin.post('/api/admin/email-endings').send({ ending: 'uni.example.pk', university: 'NUST' }).expect(201);
    await request(ctx.app).post('/api/auth/register').send({ email: 'new@uni.example.pk', password: 'password123' }).expect(201);
    expect(codeSentTo(ctx.mailer, 'new@uni.example.pk')).toMatch(/^\d{6}$/);
  });

  test('T08 removing an ending stops new registrations; existing accounts still work', async () => {
    await admin.delete('/api/admin/email-endings/isb.nu.edu.pk').expect(204);
    const list = (await admin.get('/api/admin/email-endings').expect(200)).body.endings.map((e) => e.ending);
    expect(list).not.toContain('isb.nu.edu.pk');
    await admin.delete('/api/admin/email-endings/nu.edu.pk').expect(204);
    await request(ctx.app).post('/api/auth/register').send({ email: 'late@nu.edu.pk', password: 'password123' }).expect(400);
    await ayesha.agent.get('/api/auth/me').expect(200);
    await admin.delete('/api/admin/email-endings/nu.edu.pk').expect(404);
  });

  test.each([
    [{ ending: 'not a domain', university: 'FAST' }, 400],
    [{ ending: 'nodot', university: 'FAST' }, 400],
    [{ ending: 'x.edu.pk', university: 'LUMS' }, 400],
    [{ ending: 'nu.edu.pk', university: 'FAST' }, 409],
    [{ ending: '@Lab.Nu.Edu.Pk', university: 'FAST' }, 201],
  ])('T09 EP ending %j -> %i', async (body, status) => {
    await admin.post('/api/admin/email-endings').send(body).expect(status);
  });
});

describe('Access (FR-15)', () => {
  test('T10 students and signed-out users cannot use admin functions', async () => {
    const reportId = await fileReport();
    for (const path of ['/api/admin/reports', '/api/admin/email-endings']) {
      await ayesha.agent.get(path).expect(403);
      await request(ctx.app).get(path).expect(401);
    }
    await ayesha.agent.post(`/api/admin/reports/${reportId}/dismiss`).expect(403);
    await ayesha.agent.post(`/api/admin/reports/${reportId}/remove-account`).expect(403);
    await ayesha.agent.post('/api/admin/email-endings').send({ ending: 'evil.pk', university: 'FAST' }).expect(403);
  });
});
