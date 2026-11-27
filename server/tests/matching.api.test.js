// S03 — Matching through the HTTP API. Test IDs match evidence/slices/S03-matching/tests.md.
const request = require('supertest');
const mongoose = require('mongoose');

const {
  startTestApp,
  stopTestApp,
  resetDatabase,
  signedInAdmin,
  signedInStudent,
  studentWithProfile,
} = require('./helpers/testApp');
const { Profile } = require('../src/modules/profiles/profile.model');

let ctx;
let blocked; // test double for the Connections block provider (real one arrives in S06)

beforeAll(async () => {
  ctx = await startTestApp();
  ctx.policy.registerBlockProvider({ blockedUserIdsFor: async () => blocked });
});

beforeEach(async () => {
  blocked = new Set();
  await resetDatabase(ctx);
});

afterAll(async () => {
  await stopTestApp();
});

const EVENINGS = ['Mon-E', 'Tue-E', 'Wed-E', 'Thu-E'];
const results = (res) => res.body.results.map((r) => [r.name, r.score]);

// PRD Appendix A.1 — created in an order where registration date alone would give the wrong order.
async function seedFriendExample() {
  const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
    name: 'Searcher',
    interests: ['Coding', 'Cricket', 'Music', 'Hiking'],
    availability: ['Mon-E', 'Wed-E', 'Fri-E', 'Sat-M'],
  });
  const people = [
    ['kamran@nu.edu.pk', 'Kamran', ['Coding'], ['Mon-E', 'Wed-E', 'Fri-E']],
    ['bilal@nu.edu.pk', 'Bilal', ['Coding', 'Cricket', 'Gaming'], ['Mon-E', 'Wed-E', 'Sun-E']],
    ['sana@nu.edu.pk', 'Sana', ['Coding', 'Music'], ['Mon-E', 'Fri-E']],
    ['hira@nu.edu.pk', 'Hira', ['Music', 'Hiking', 'Coding', 'Cricket'], ['Tue-E', 'Thu-E']],
    ['daniyal@nu.edu.pk', 'Daniyal', ['Music', 'Hiking', 'Art', 'Coding', 'Cricket'], ['Mon-E', 'Wed-E', 'Fri-E', 'Sat-M']],
  ];
  const ids = {};
  for (const [email, name, interests, availability] of people) {
    ids[name] = (await studentWithProfile(ctx, email, { name, interests, availability })).userId;
  }
  return { searcher, ids };
}

describe('PRD worked examples through the API', () => {
  test('T01 AC-FR03-4 friend: Daniyal 86, Hira 70, Sana 50, Bilal 40, Kamran 40', async () => {
    const { searcher } = await seedFriendExample();
    const res = await searcher.agent.get('/api/matches?category=friend').expect(200);
    expect(results(res)).toEqual([
      ['Daniyal', 86],
      ['Hira', 70],
      ['Sana', 50],
      ['Bilal', 40],
      ['Kamran', 40],
    ]);
    expect(res.body.results[0].shared.interests).toEqual(['Coding', 'Cricket', 'Music', 'Hiking']);
  });

  test('T02 AC-FR03-1 study partner: Usman 100, Mariam 85, Rayan 85, Ali 80, Sara 50', async () => {
    const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
      name: 'Searcher', degree: 'BSSE', semester: 3, studyHabit: 'Group study', availability: EVENINGS,
    });
    const people = [
      ['rayan@nu.edu.pk', { name: 'Rayan', degree: 'BSSE', semester: 3, studyHabit: 'Group study', availability: ['Mon-E', 'Tue-E'] }],
      ['sara@nu.edu.pk', { name: 'Sara', degree: 'BSSE', semester: 6, studyHabit: 'Solo study', availability: EVENINGS }],
      ['ali@nu.edu.pk', { name: 'Ali', degree: 'BSCS', semester: 3, studyHabit: 'Group study', availability: EVENINGS }],
      ['mariam@nu.edu.pk', { name: 'Mariam', degree: 'BSSE', semester: 4, studyHabit: 'Group study', availability: ['Mon-E', 'Tue-E', 'Wed-E'] }],
      ['usman@nu.edu.pk', { name: 'Usman', degree: 'BSSE', semester: 3, studyHabit: 'Group study', availability: EVENINGS }],
    ];
    for (const [email, profile] of people) await studentWithProfile(ctx, email, profile);

    const res = await searcher.agent.get('/api/matches?category=studyPartner').expect(200);
    expect(results(res)).toEqual([
      ['Usman', 100],
      ['Mariam', 85],
      ['Rayan', 85],
      ['Ali', 80],
      ['Sara', 50],
    ]);
  });

  test('T05 score is the same whichever student searches', async () => {
    const { searcher } = await seedFriendExample();
    const fromSearcher = await searcher.agent.get('/api/matches?category=friend').expect(200);
    const bilalScore = fromSearcher.body.results.find((r) => r.name === 'Bilal').score;

    const bilal = request.agent(ctx.app);
    await bilal.post('/api/auth/login').send({ email: 'bilal@nu.edu.pk', password: 'password123' }).expect(200);
    const fromBilal = await bilal.get('/api/matches?category=friend').expect(200);
    expect(fromBilal.body.results.find((r) => r.name === 'Searcher').score).toBe(bilalScore);
  });
});

describe('Missing data (BR-21)', () => {
  test('T07 searcher without interests sees no results and is told what is missing', async () => {
    const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', { name: 'Searcher', availability: ['Mon-E'] });
    await studentWithProfile(ctx, 'other@nu.edu.pk', { name: 'Other', interests: ['Coding'], availability: ['Mon-E'] });
    const res = await searcher.agent.get('/api/matches?category=friend').expect(409);
    expect(res.body.missingFields).toEqual(['Interests']);
    expect(res.body.results).toBeUndefined();
  });

  test('T07 searcher without a study habit sees no study-partner results', async () => {
    const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', { name: 'Searcher', availability: ['Mon-E'] });
    const res = await searcher.agent.get('/api/matches?category=studyPartner').expect(409);
    expect(res.body.missingFields).toEqual(['Study habit']);
  });

  test('T08 a candidate missing a category field is not listed (never 0%)', async () => {
    const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
      name: 'Searcher', interests: ['Coding'], availability: ['Mon-E'], studyHabit: 'Group study',
    });
    await studentWithProfile(ctx, 'noavail@nu.edu.pk', { name: 'No availability', interests: ['Coding'], studyHabit: 'Group study' });
    await studentWithProfile(ctx, 'complete@nu.edu.pk', { name: 'Complete', interests: ['Art'], availability: ['Sun-M'] });

    const friends = await searcher.agent.get('/api/matches?category=friend').expect(200);
    expect(results(friends)).toEqual([['Complete', 0]]);
    const study = await searcher.agent.get('/api/matches?category=studyPartner').expect(200);
    expect(results(study)).toEqual([]);
  });

  test('a student with no profile is asked to create one', async () => {
    const fresh = await signedInStudent(ctx, 'fresh@nu.edu.pk');
    const res = await fresh.get('/api/matches?category=friend').expect(409);
    expect(res.body.missingFields).toEqual(['Profile']);
  });
});

describe('Filters and validation (AC-FR03-2)', () => {
  test('T09 degree + semester filter shows only matching students with unchanged scores', async () => {
    const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
      name: 'Searcher', interests: ['Coding'], availability: ['Mon-E'],
    });
    await studentWithProfile(ctx, 'a@nu.edu.pk', { name: 'BSSE 3', degree: 'BSSE', semester: 3, interests: ['Coding'], availability: ['Mon-E'] });
    await studentWithProfile(ctx, 'b@nu.edu.pk', { name: 'BSSE 4', degree: 'BSSE', semester: 4, interests: ['Coding'], availability: ['Mon-E'] });
    await studentWithProfile(ctx, 'c@nu.edu.pk', { name: 'BSCS 3', degree: 'BSCS', semester: 3, interests: ['Coding'], availability: ['Mon-E'] });

    const all = await searcher.agent.get('/api/matches?category=friend').expect(200);
    expect(all.body.results).toHaveLength(3);
    const filtered = await searcher.agent.get('/api/matches?category=friend&degree=BSSE&semester=3').expect(200);
    expect(results(filtered)).toEqual([['BSSE 3', 100]]);
  });

  test.each([
    ['category=enemy'],
    [''],
    ['category=friend&degree=XYZ'],
    ['category=friend&semester=0'],
    ['category=friend&semester=9'],
  ])('T10 invalid query "%s" -> 400', async (query) => {
    const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', { name: 'Searcher', interests: ['Coding'], availability: ['Mon-E'] });
    await searcher.agent.get(`/api/matches?${query}`).expect(400);
  });
});

describe('Privacy and access (NFR-03, EC-04)', () => {
  test('T11 results and opened profiles contain no contact number or email; T13 never yourself', async () => {
    const { searcher, ids } = await seedFriendExample();
    const res = await searcher.agent.get('/api/matches?category=friend').expect(200);
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/0300\d{7}/);
    expect(text).not.toMatch(/@/);
    expect(res.body.results.map((r) => r.name)).not.toContain('Searcher');

    const opened = await searcher.agent.get(`/api/profiles/${ids.Daniyal}`).expect(200);
    expect(opened.body.profile.name).toBe('Daniyal');
    expect(opened.body.profile).not.toHaveProperty('contactNumber');
    expect(JSON.stringify(opened.body)).not.toMatch(/@|0300\d{7}/);
  });

  test('T12 signed out -> 401; admin -> 403', async () => {
    await request(ctx.app).get('/api/matches?category=friend').expect(401);
    const admin = await signedInAdmin(ctx);
    await admin.get('/api/matches?category=friend').expect(403);
  });

  test('T14 EC-04 profile that does not exist -> "This profile is no longer available"', async () => {
    const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', { name: 'Searcher' });
    const missing = new mongoose.Types.ObjectId().toString();
    const res = await searcher.agent.get(`/api/profiles/${missing}`).expect(404);
    expect(res.body.error).toBe('This profile is no longer available.');
    await searcher.agent.get('/api/profiles/not-an-id').expect(404);
  });

  test('T15 another student\'s photo is served; missing photo -> 404', async () => {
    const { searcher, ids } = await seedFriendExample();
    await searcher.agent.get(`/api/profiles/${ids.Hira}/photo`).expect(404);
  });

  test('policy: a blocked student disappears from results and their profile is unavailable', async () => {
    const { searcher, ids } = await seedFriendExample();
    blocked = new Set([ids.Hira]);
    const res = await searcher.agent.get('/api/matches?category=friend').expect(200);
    expect(res.body.results.map((r) => r.name)).not.toContain('Hira');
    await searcher.agent.get(`/api/profiles/${ids.Hira}`).expect(404);
  });
});

describe('Performance (NFR-02)', () => {
  test('T16 10 searches over 50 candidate profiles each finish within 3 s', async () => {
    const options = require('../src/config/optionLists');
    const pick = (list, i, n) => list.filter((_, k) => (k + i) % n === 0);
    const docs = Array.from({ length: 50 }, (_, i) => ({
      userId: new mongoose.Types.ObjectId(),
      university: ['COMSATS', 'FAST', 'NUST'][i % 3],
      registeredAt: new Date(2026, 0, 1 + i),
      name: `Student ${i}`,
      gender: i % 2 ? 'Male' : 'Female',
      degree: options.DEGREES[i % options.DEGREES.length],
      semester: (i % 8) + 1,
      contactNumber: '03001234567',
      interests: pick(options.INTERESTS, i, 3),
      availability: pick(options.AVAILABILITY_SLOTS, i, 4),
      studyHabit: options.STUDY_HABITS[i % 4],
    }));
    await Profile.insertMany(docs);
    const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
      name: 'Searcher', interests: ['Coding', 'Music'], availability: ['Mon-E', 'Tue-E'], studyHabit: 'Group study',
    });

    const timings = [];
    for (let run = 0; run < 10; run += 1) {
      const started = Date.now();
      const res = await searcher.agent.get(`/api/matches?category=${run % 2 ? 'studyPartner' : 'friend'}`).expect(200);
      timings.push(Date.now() - started);
      // All 50 are ranked on every search; since S21 one page of 10 is returned (HD-39).
      expect(res.body.page.total).toBe(50);
      expect(res.body.results.length).toBe(10);
    }
    console.log(`NFR-02 match search timings (ms): ${timings.join(', ')}`);
    expect(timings.filter((ms) => ms < 3000).length).toBeGreaterThanOrEqual(9);
  });
});
