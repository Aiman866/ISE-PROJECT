// S02 — Create & edit profile. Test IDs match evidence/slices/S02-profile/tests.md.
const request = require('supertest');

const {
  startTestApp,
  stopTestApp,
  resetDatabase,
  signedInStudent,
  signedInAdmin,
} = require('./helpers/testApp');

let ctx;
let student;

const validProfile = () => ({
  name: 'Ayesha Khan',
  gender: 'Female',
  degree: 'BSSE',
  semester: 3,
  contactNumber: '03001234567',
  interests: ['Coding', 'Music'],
  availability: ['Mon-E', 'Wed-E'],
  studyHabit: 'Group study',
  roommate: {
    budget: 15000,
    preferredLocation: 'H-12',
    cleanliness: 4,
    sleepHabit: 'Early',
    smoking: false,
  },
});

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  student = await signedInStudent(ctx);
});

afterAll(async () => {
  await stopTestApp();
});

const save = (body) => student.put('/api/profiles/me').send(body);

describe('Create and edit (FR-02, AC-FR02-1)', () => {
  test('T01 create with all fields, then change availability -> new availability saved', async () => {
    const created = await save(validProfile()).expect(200);
    expect(created.body.profile).toMatchObject({
      name: 'Ayesha Khan',
      university: 'FAST',
      semester: 3,
      availability: ['Mon-E', 'Wed-E'],
      roommate: { budget: 15000, smoking: false },
    });

    await save({ ...validProfile(), availability: ['Tue-M', 'Sat-A'] }).expect(200);
    const read = await student.get('/api/profiles/me').expect(200);
    expect(read.body.profile.availability).toEqual(['Tue-M', 'Sat-A']);
  });

  test('T04 only required fields, optional fields empty -> saved', async () => {
    const { name, gender, degree, semester, contactNumber } = validProfile();
    const res = await save({ name, gender, degree, semester, contactNumber }).expect(200);
    expect(res.body.profile).toMatchObject({
      interests: [],
      availability: [],
      studyHabit: null,
      roommate: { budget: null, preferredLocation: null, cleanliness: null, sleepHabit: null, smoking: null },
    });
  });

  test('T10 duplicates are stored once and in list order', async () => {
    const res = await save({
      ...validProfile(),
      interests: ['Music', 'Coding', 'Music'],
      availability: ['Wed-E', 'Mon-E', 'Wed-E'],
    }).expect(200);
    expect(res.body.profile.interests).toEqual(['Coding', 'Music']);
    expect(res.body.profile.availability).toEqual(['Mon-E', 'Wed-E']);
  });

  test('T12 reading own profile before creating one -> 404', async () => {
    await student.get('/api/profiles/me').expect(404);
  });

  test('T13 own view includes own contact number but no email or password data', async () => {
    await save(validProfile()).expect(200);
    const res = await student.get('/api/profiles/me').expect(200);
    expect(res.body.profile.contactNumber).toBe('03001234567');
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/@/);
    expect(text).not.toMatch(/password/i);
  });

  test('contact number with spaces or dashes is normalised', async () => {
    const res = await save({ ...validProfile(), contactNumber: '0300-123 4567' }).expect(200);
    expect(res.body.profile.contactNumber).toBe('03001234567');
  });
});

describe('Fixed fields (BR-02, AC-FR02-2)', () => {
  test.each([
    ['university', 'NUST'],
    ['email', 'someone-else@nu.edu.pk'],
  ])('T02 changing "%s" is refused and nothing changes', async (field, value) => {
    await save(validProfile()).expect(200);
    const res = await save({ ...validProfile(), name: 'Changed Name', [field]: value }).expect(400);
    expect(res.body.field).toBe(field);

    const read = await student.get('/api/profiles/me').expect(200);
    expect(read.body.profile.university).toBe('FAST');
    expect(read.body.profile.name).toBe('Ayesha Khan');
  });

  // Regression for the S02 review bug: editing sent the whole profile (including the
  // unchanged university) back to the server, which refused it.
  test('T16 read -> edit -> save the returned profile with unchanged fixed fields works', async () => {
    await save(validProfile()).expect(200);
    const { profile } = (await student.get('/api/profiles/me').expect(200)).body;
    const res = await save({ ...profile, email: 'STUDENT@isb.nu.edu.pk', availability: ['Fri-A'] }).expect(200);
    expect(res.body.profile.availability).toEqual(['Fri-A']);
    expect(res.body.profile.university).toBe('FAST');
  });
});

describe('Match readiness (BR-21, shown on the profile page)', () => {
  test('T17 readiness per category follows BR-21', async () => {
    const { name, gender, degree, semester, contactNumber } = validProfile();
    const basic = await save({ name, gender, degree, semester, contactNumber }).expect(200);
    expect(basic.body.profile.matchReadiness).toEqual({ friend: false, studyPartner: false, roommate: false });

    const full = await save(validProfile()).expect(200);
    expect(full.body.profile.matchReadiness).toEqual({ friend: true, studyPartner: true, roommate: true });

    const noClean = await save({
      ...validProfile(),
      interests: [],
      roommate: { ...validProfile().roommate, cleanliness: null },
    }).expect(200);
    expect(noClean.body.profile.matchReadiness).toEqual({ friend: false, studyPartner: true, roommate: false });
  });
});

describe('Validation (PRD D-02, D-03, EC-02)', () => {
  test.each(['name', 'gender', 'degree', 'semester', 'contactNumber'])(
    'T03 missing required field "%s" -> 400 and nothing saved',
    async (field) => {
      const body = validProfile();
      delete body[field];
      const res = await save(body).expect(400);
      expect(res.body.field).toBe(field);
      await student.get('/api/profiles/me').expect(404);
    },
  );

  test.each([
    [0, 400],
    [1, 200],
    [8, 200],
    [9, 400],
  ])('T05 BVA semester %i -> %i', async (semester, status) => {
    await save({ ...validProfile(), semester }).expect(status);
  });

  test.each([
    [1, 400],
    [2, 200],
    [60, 200],
    [61, 400],
  ])('T06 BVA name length %i -> %i', async (length, status) => {
    await save({ ...validProfile(), name: 'a'.repeat(length) }).expect(status);
  });

  test.each([
    ['03001234567', 200],
    ['0300123456', 400],
    ['030012345678', 400],
    ['04001234567', 400],
    ['0300abc4567', 400],
  ])('T07 EP contact number %s -> %i', async (contactNumber, status) => {
    await save({ ...validProfile(), contactNumber }).expect(status);
  });

  test.each([
    ['gender', { gender: 'Other' }],
    ['degree', { degree: 'XYZ' }],
    ['interests', { interests: ['Coding', 'Skydiving'] }],
    ['availability', { availability: ['Mon-X'] }],
    ['studyHabit', { studyHabit: 'Cramming' }],
    ['roommate.preferredLocation', { roommate: { preferredLocation: 'Lahore' } }],
    ['roommate.sleepHabit', { roommate: { sleepHabit: 'Never' } }],
    ['roommate.smoking', { roommate: { smoking: 'maybe' } }],
  ])('T08 EP invalid option for %s -> 400', async (field, patch) => {
    const res = await save({ ...validProfile(), ...patch }).expect(400);
    expect(res.body.field).toBe(field);
  });

  test.each([
    ['budget', 999, 400],
    ['budget', 1000, 200],
    ['budget', 200000, 200],
    ['budget', 200001, 400],
    ['cleanliness', 0, 400],
    ['cleanliness', 1, 200],
    ['cleanliness', 5, 200],
    ['cleanliness', 6, 400],
  ])('T09 BVA roommate %s %i -> %i', async (field, value, status) => {
    await save({ ...validProfile(), roommate: { ...validProfile().roommate, [field]: value } }).expect(status);
  });

  test('a failed save leaves the previous profile unchanged (EC-02)', async () => {
    await save(validProfile()).expect(200);
    await save({ ...validProfile(), name: 'New Name', semester: 99 }).expect(400);
    const read = await student.get('/api/profiles/me').expect(200);
    expect(read.body.profile.name).toBe('Ayesha Khan');
    expect(read.body.profile.semester).toBe(3);
  });
});

describe('Access (NFR-03)', () => {
  test('T11 signed out -> 401; admin -> 403', async () => {
    await request(ctx.app).get('/api/profiles/me').expect(401);
    await request(ctx.app).put('/api/profiles/me').send(validProfile()).expect(401);
    const admin = await signedInAdmin(ctx);
    await admin.get('/api/profiles/me').expect(403);
  });

  test('each student only ever reads and writes their own profile', async () => {
    await save(validProfile()).expect(200);
    const other = await signedInStudent(ctx, 'other@seecs.edu.pk');
    await other.get('/api/profiles/me').expect(404);
    const res = await other.put('/api/profiles/me').send({ ...validProfile(), name: 'Bilal' }).expect(200);
    expect(res.body.profile.university).toBe('NUST');
    const mine = await student.get('/api/profiles/me').expect(200);
    expect(mine.body.profile.name).toBe('Ayesha Khan');
  });
});

describe('Profile photo (HD-28)', () => {
  const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const pngOf = (size) => Buffer.concat([PNG_HEADER, Buffer.alloc(size - PNG_HEADER.length, 1)]);
  const dataUrl = (type, bytes) => `data:${type};base64,${bytes.toString('base64')}`;
  const upload = (photo) => student.put('/api/profiles/me/photo').send({ photo });

  test('T18 upload a PNG -> photoUrl set; the photo is served back; remove clears it', async () => {
    await save(validProfile()).expect(200);
    const res = await upload(dataUrl('image/png', pngOf(1024))).expect(200);
    expect(res.body.profile.photoUrl).toMatch(/^\/api\/profiles\/me\/photo\?v=1$/);

    const photo = await student.get('/api/profiles/me/photo').expect(200);
    expect(photo.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(photo.body, pngOf(1024))).toBe(0);

    const replaced = await upload(dataUrl('image/png', pngOf(2048))).expect(200);
    expect(replaced.body.profile.photoUrl).toMatch(/v=2$/);

    const removed = await student.delete('/api/profiles/me/photo').expect(200);
    expect(removed.body.profile.photoUrl).toBeNull();
    await student.get('/api/profiles/me/photo').expect(404);
  });

  test('T19 BVA photo size: 200 KB accepted, 200 KB + 1 byte refused', async () => {
    await save(validProfile()).expect(200);
    await upload(dataUrl('image/png', pngOf(200 * 1024))).expect(200);
    await upload(dataUrl('image/png', pngOf(200 * 1024 + 1))).expect(400);
  });

  test.each([
    ['GIF type', () => dataUrl('image/gif', Buffer.from('GIF89a......'))],
    ['declared PNG but not a PNG', () => dataUrl('image/png', Buffer.from('this is not an image'))],
    ['not a data URL', () => 'https://example.com/me.png'],
    ['missing', () => undefined],
  ])('T20 EP invalid photo (%s) -> 400', async (_name, makePhoto) => {
    await save(validProfile()).expect(200);
    await upload(makePhoto()).expect(400);
  });

  test('T21 photo before a profile exists -> 404; photo data never appears in profile JSON', async () => {
    await upload(dataUrl('image/png', pngOf(512))).expect(404);
    await save(validProfile()).expect(200);
    await upload(dataUrl('image/png', pngOf(512))).expect(200);
    const res = await student.get('/api/profiles/me').expect(200);
    expect(res.body.profile).not.toHaveProperty('photo');
    expect(JSON.stringify(res.body).length).toBeLessThan(2000);
  });

  test('T22 photo routes need a student session', async () => {
    await request(ctx.app).get('/api/profiles/me/photo').expect(401);
    await request(ctx.app).put('/api/profiles/me/photo').send({ photo: 'x' }).expect(401);
  });
});

describe('Option lists (T14)', () => {
  test('options come from server configuration', async () => {
    const res = await student.get('/api/profiles/options').expect(200);
    expect(res.body.genders).toEqual(['Female', 'Male']);
    expect(res.body.days).toHaveLength(7);
    expect(res.body.dayParts).toHaveLength(3);
    expect(res.body.areas).toContain('H-12');
    expect(res.body.semesters).toEqual({ min: 1, max: 8 });
  });
});
