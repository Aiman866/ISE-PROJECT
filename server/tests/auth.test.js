// S01 — Register, verify & sign in. Test IDs match evidence/slices/S01-register-verify/tests.md.
const request = require('supertest');

const {
  startTestApp,
  stopTestApp,
  resetDatabase,
  codeSentTo,
  signedInStudent,
} = require('./helpers/testApp');
const { RemovedEmail } = require('../src/modules/auth/auth.models');

const STUDENT = 'student@isb.nu.edu.pk';
const PASSWORD = 'password123';

let ctx;

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
});

afterAll(async () => {
  await stopTestApp();
});

function register(email = STUDENT, password = PASSWORD) {
  return request(ctx.app).post('/api/auth/register').send({ email, password });
}

function verify(email, code) {
  return request(ctx.app).post('/api/auth/verify').send({ email, code });
}

function wrongCodeFor(email) {
  const real = codeSentTo(ctx.mailer, email);
  return real === '000000' ? '111111' : '000000';
}

describe('Registration (FR-01, BR-01)', () => {
  test('T01 AC-FR01-1: allowed email + correct code -> verified and signed in', async () => {
    const res = await register().expect(201);
    expect(res.body.email).toBe(STUDENT);
    expect(ctx.mailer.lastTo(STUDENT)).toBeDefined();

    const agent = request.agent(ctx.app);
    const verified = await agent
      .post('/api/auth/verify')
      .send({ email: STUDENT, code: codeSentTo(ctx.mailer, STUDENT) })
      .expect(200);
    expect(verified.body.user).toMatchObject({
      email: STUDENT,
      role: 'student',
      status: 'verified',
      university: 'FAST',
    });
    expect(verified.headers['set-cookie'][0]).toMatch(/HttpOnly/i);

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user.email).toBe(STUDENT);
  });

  test('T02 AC-FR01-2: ending not allowed -> refused, no code sent, universities listed', async () => {
    const res = await register('someone@yahoo.com').expect(400);
    expect(res.body.supportedUniversities).toEqual(['COMSATS', 'FAST', 'NUST']);
    expect(ctx.mailer.sent).toHaveLength(0);
  });

  test.each([
    ['T03 exact allowed ending', 'a@nu.edu.pk', 201],
    ['T04 subdomain of allowed ending', 'a@isb.nu.edu.pk', 201],
    ['T03 COMSATS ending', 'a@isbstudent.comsats.edu.pk', 201],
    ['T03 NUST ending', 'a@seecs.edu.pk', 201],
    ['T05 look-alike domain', 'a@fakenu.edu.pk', 400],
    ['T05 allowed ending inside another domain', 'a@nu.edu.pk.evil.com', 400],
  ])('EP email domain: %s (%s) -> %i', async (_name, email, status) => {
    await register(email).expect(status);
  });

  test.each(['abc', 'a@', '', '   '])('T06 EP malformed email "%s" -> 400', async (email) => {
    await register(email).expect(400);
  });

  test('T13 BVA password length: 7 refused, 8 accepted', async () => {
    await register('seven@nu.edu.pk', '1234567').expect(400);
    await register('eight@nu.edu.pk', '12345678').expect(201);
  });

  test('email is case-insensitive', async () => {
    await register('Student@ISB.nu.edu.pk').expect(201);
    expect(ctx.mailer.lastTo(STUDENT)).toBeDefined();
  });
});

describe('Verification code rules (EC-01, PRD D-15)', () => {
  test('T07 wrong code -> stays unverified, attempts left shown', async () => {
    await register();
    const res = await verify(STUDENT, wrongCodeFor(STUDENT)).expect(400);
    expect(res.body.attemptsLeft).toBe(4);
    await request(ctx.app).post('/api/auth/login').send({ email: STUDENT, password: PASSWORD }).expect(403);
  });

  test('T08 BVA attempts: 4th wrong still allowed, 5th wrong locks, correct code then refused', async () => {
    await register();
    const wrong = wrongCodeFor(STUDENT);
    for (let i = 1; i <= 3; i += 1) await verify(STUDENT, wrong).expect(400);
    const fourth = await verify(STUDENT, wrong).expect(400);
    expect(fourth.body.attemptsLeft).toBe(1);
    await verify(STUDENT, wrong).expect(429);
    await verify(STUDENT, codeSentTo(ctx.mailer, STUDENT)).expect(429);
  });

  test('T09 BVA expiry: accepted at exactly 10:00', async () => {
    await register();
    ctx.clock.advanceSeconds(10 * 60);
    await verify(STUDENT, codeSentTo(ctx.mailer, STUDENT)).expect(200);
  });

  test('T09 BVA expiry: refused at 10:01', async () => {
    await register();
    ctx.clock.advanceSeconds(10 * 60 + 1);
    await verify(STUDENT, codeSentTo(ctx.mailer, STUDENT)).expect(410);
  });

  test('T10 BVA resend wait: 59 s refused, 60 s sends a new code and the old one stops working', async () => {
    await register();
    const oldCode = codeSentTo(ctx.mailer, STUDENT);

    ctx.clock.advanceSeconds(59);
    const early = await request(ctx.app).post('/api/auth/resend').send({ email: STUDENT }).expect(429);
    expect(early.body.secondsLeft).toBe(1);

    ctx.clock.advanceSeconds(1);
    await request(ctx.app).post('/api/auth/resend').send({ email: STUDENT }).expect(200);
    const newCode = codeSentTo(ctx.mailer, STUDENT);
    expect(ctx.mailer.sent).toHaveLength(2);

    if (newCode !== oldCode) await verify(STUDENT, oldCode).expect(400);
    await verify(STUDENT, newCode).expect(200);
  });

  test('a new code resets the attempt counter after a lock-out', async () => {
    await register();
    const wrong = wrongCodeFor(STUDENT);
    for (let i = 1; i <= 4; i += 1) await verify(STUDENT, wrong).expect(400);
    await verify(STUDENT, wrong).expect(429);

    ctx.clock.advanceSeconds(60);
    await request(ctx.app).post('/api/auth/resend').send({ email: STUDENT }).expect(200);
    await verify(STUDENT, codeSentTo(ctx.mailer, STUDENT)).expect(200);
  });

  test('code must be 6 digits', async () => {
    await register();
    await verify(STUDENT, '12ab').expect(400);
  });

  test('mail failure -> 502 with resend hint; resend works after the wait', async () => {
    const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    ctx.mailer.failNext = true;
    const res = await register().expect(502);
    expect(res.body.error).toMatch(/Resend code/);
    expect(logSpy).toHaveBeenCalled();
    logSpy.mockRestore();

    ctx.clock.advanceSeconds(60);
    await request(ctx.app).post('/api/auth/resend').send({ email: STUDENT }).expect(200);
    await verify(STUDENT, codeSentTo(ctx.mailer, STUDENT)).expect(200);
  });
});

describe('Duplicate and removed emails (PRD D-07, D-11, BR-15)', () => {
  test('T11 an already verified email cannot register again', async () => {
    await signedInStudent(ctx);
    await register().expect(409);
  });

  test('T11 the admin email cannot register as a student', async () => {
    await register(ctx.config.admin.email).expect(409);
  });

  test('unverified email may register again (after the resend wait) with a new password', async () => {
    await register(STUDENT, 'first-password');
    await register(STUDENT, 'second-password').expect(429);

    ctx.clock.advanceSeconds(60);
    await register(STUDENT, 'second-password').expect(201);
    await verify(STUDENT, codeSentTo(ctx.mailer, STUDENT)).expect(200);
    await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: STUDENT, password: 'second-password' })
      .expect(200);
  });

  test('T12 an admin-removed email is refused', async () => {
    await RemovedEmail.create({ email: STUDENT, removedAt: new Date() });
    await register().expect(403);
    expect(ctx.mailer.sent).toHaveLength(0);
  });
});

describe('Sign-in, session and protected routes (PRD D-14, NFR-03)', () => {
  test('T14 verified student signs in and gets an httpOnly SameSite=Strict cookie', async () => {
    await signedInStudent(ctx);
    const agent = request.agent(ctx.app);
    const res = await agent
      .post('/api/auth/login')
      .send({ email: STUDENT, password: PASSWORD })
      .expect(200);
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(res.body.user).not.toHaveProperty('passwordHash');
    await agent.get('/api/auth/me').expect(200);
  });

  test('T15 wrong password -> 401; unverified account -> 403', async () => {
    await signedInStudent(ctx);
    await request(ctx.app).post('/api/auth/login').send({ email: STUDENT, password: 'wrong-pass' }).expect(401);
    await request(ctx.app).post('/api/auth/login').send({ email: 'nobody@nu.edu.pk', password: PASSWORD }).expect(401);

    await register('pending@nu.edu.pk');
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'pending@nu.edu.pk', password: PASSWORD })
      .expect(403);
    expect(res.body.needsVerification).toBe(true);
  });

  test('T16 protected route without a cookie or with a tampered cookie -> 401', async () => {
    await request(ctx.app).get('/api/auth/me').expect(401);
    await request(ctx.app).get('/api/auth/me').set('Cookie', 'session=not-a-real-token').expect(401);
  });

  test('T17 admin signs in with the configured credentials', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: ctx.config.admin.email, password: ctx.config.admin.password })
      .expect(200);
    expect(res.body.user.role).toBe('admin');
  });

  test('T18 sign out clears the session', async () => {
    const agent = await signedInStudent(ctx);
    await agent.get('/api/auth/me').expect(200);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });
});
