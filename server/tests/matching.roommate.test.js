// S04 — Roommate matching + same-gender limit. Test IDs match
// evidence/slices/S04-roommate-matching/tests.md. PRD Appendix A.3 is the test data.
const { startTestApp, stopTestApp, resetDatabase, studentWithProfile } = require('./helpers/testApp');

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

const roommate = (budget, preferredLocation, cleanliness, sleepHabit, smoking) => ({
  budget,
  preferredLocation,
  cleanliness,
  sleepHabit,
  smoking,
});
const results = (res) => res.body.results.map((r) => [r.name, r.score]);

// A.3, created so that Omar registers before Nida (only the field tie-break may put Nida first).
async function seedRoommateExample() {
  const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
    name: 'Searcher',
    gender: 'Female',
    roommate: roommate(15000, 'H-12', 4, 'Early', false),
  });
  const people = [
    ['omar@nu.edu.pk', 'Omar', 'Male', roommate(15000, 'G-13', 4, 'Flexible', false)],
    ['nida@nu.edu.pk', 'Nida', 'Female', roommate(15000, 'H-12', 2, 'Flexible', true)],
    ['farah@nu.edu.pk', 'Farah', 'Female', roommate(12000, 'H-12', 5, 'Early', false)],
    ['hamza@nu.edu.pk', 'Hamza', 'Male', roommate(15000, 'H-12', 4, 'Early', true)],
    ['laiba@nu.edu.pk', 'Laiba', 'Female', roommate(10000, 'H-12', 2, 'Late', false)],
    ['rida@nu.edu.pk', 'Rida', 'Female', roommate(15000, 'H-12', null, 'Early', false)],
  ];
  for (const [email, name, gender, details] of people) {
    await studentWithProfile(ctx, email, { name, gender, roommate: details });
  }
  return searcher;
}

test('T01 AC-FR03-5 A.3: Farah 90, Hamza 85, Nida 68, Omar 68, Laiba 67; Rida not listed', async () => {
  const searcher = await seedRoommateExample();
  const res = await searcher.agent.get('/api/matches?category=roommate').expect(200);
  expect(results(res)).toEqual([
    ['Farah', 90],
    ['Hamza', 85],
    ['Nida', 68],
    ['Omar', 68],
    ['Laiba', 67],
  ]);
  expect(res.body.results[0].roommate).toEqual(roommate(12000, 'H-12', 5, 'Early', false));
});

test('T02 AC-FR03-3 same-gender limit shows only students of the searcher\'s gender', async () => {
  const searcher = await seedRoommateExample();
  const res = await searcher.agent.get('/api/matches?category=roommate&sameGender=true').expect(200);
  expect(results(res)).toEqual([
    ['Farah', 90],
    ['Nida', 68],
    ['Laiba', 67],
  ]);
  expect(res.body.sameGender).toBe(true);
});

test('T03 BR-20 the same-gender limit never changes a score', async () => {
  const searcher = await seedRoommateExample();
  const off = await searcher.agent.get('/api/matches?category=roommate&sameGender=false').expect(200);
  const on = await searcher.agent.get('/api/matches?category=roommate&sameGender=true').expect(200);
  const scoreOff = Object.fromEntries(results(off));
  for (const [name, score] of results(on)) expect(scoreOff[name]).toBe(score);
});

test('T04 AC-FR03-6 searcher missing a roommate field sees no results and is told which', async () => {
  const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
    name: 'Searcher',
    roommate: roommate(15000, 'H-12', 4, 'Early', null),
  });
  await studentWithProfile(ctx, 'farah@nu.edu.pk', { name: 'Farah', roommate: roommate(12000, 'H-12', 5, 'Early', false) });
  const res = await searcher.agent.get('/api/matches?category=roommate').expect(409);
  expect(res.body.missingFields).toEqual(['Smoking']);
  expect(res.body.results).toBeUndefined();
});

test.each([
  ['category=friend&sameGender=true'],
  ['category=studyPartner&sameGender=true'],
  ['category=roommate&sameGender=maybe'],
])('T05 EP invalid same-gender use "%s" -> 400', async (query) => {
  const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
    name: 'Searcher',
    interests: ['Coding'],
    availability: ['Mon-E'],
    studyHabit: 'Group study',
    roommate: roommate(15000, 'H-12', 4, 'Early', false),
  });
  const res = await searcher.agent.get(`/api/matches?${query}`).expect(400);
  expect(res.body.field).toBe('sameGender');
});

test('T06 degree + semester filters combine with roommate + same-gender', async () => {
  const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
    name: 'Searcher',
    gender: 'Female',
    roommate: roommate(15000, 'H-12', 4, 'Early', false),
  });
  const rm = roommate(15000, 'H-12', 4, 'Early', false);
  await studentWithProfile(ctx, 'a@nu.edu.pk', { name: 'Female BSCS 5', gender: 'Female', degree: 'BSCS', semester: 5, roommate: rm });
  await studentWithProfile(ctx, 'b@nu.edu.pk', { name: 'Female BSSE 3', gender: 'Female', degree: 'BSSE', semester: 3, roommate: rm });
  await studentWithProfile(ctx, 'c@nu.edu.pk', { name: 'Male BSCS 5', gender: 'Male', degree: 'BSCS', semester: 5, roommate: rm });

  const res = await searcher.agent
    .get('/api/matches?category=roommate&sameGender=true&degree=BSCS&semester=5')
    .expect(200);
  expect(results(res)).toEqual([['Female BSCS 5', 100]]);
});

test('T07 NFR-03 roommate results contain no contact number, email or gender', async () => {
  const searcher = await seedRoommateExample();
  const res = await searcher.agent.get('/api/matches?category=roommate').expect(200);
  const text = JSON.stringify(res.body);
  expect(text).not.toMatch(/0300\d{7}|@/);
  for (const result of res.body.results) expect(result).not.toHaveProperty('gender');
});
