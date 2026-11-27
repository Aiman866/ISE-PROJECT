// S20 — Search matches by name (PRD D-22). Test IDs match evidence/slices/S20-search-notices/tests.md.
const { startTestApp, stopTestApp, resetDatabase, studentWithProfile } = require('./helpers/testApp');

let ctx;
let searcher;

const COMPLETE = { interests: ['Coding'], availability: ['Mon-E'] };

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', { name: 'Searcher', ...COMPLETE });
  await studentWithProfile(ctx, 'ayesha@nu.edu.pk', { name: 'Ayesha Noor', interests: ['Coding', 'Music'], availability: ['Mon-E'] });
  await studentWithProfile(ctx, 'ayan@nu.edu.pk', { name: 'Ayan Malik', ...COMPLETE });
  await studentWithProfile(ctx, 'bilal@nu.edu.pk', { name: 'Bilal (Ali) Khan', ...COMPLETE });
});

afterAll(async () => {
  await stopTestApp();
});

const search = (q) => searcher.agent.get(`/api/matches?category=friend&q=${encodeURIComponent(q)}`);
const names = (res) => res.body.results.map((r) => r.name);

test('T01 part of a name, any case, narrows the results', async () => {
  expect(names(await search('ay').expect(200)).sort()).toEqual(['Ayan Malik', 'Ayesha Noor']);
  expect(names(await search('NOOR').expect(200))).toEqual(['Ayesha Noor']);
  expect(names(await search('  noor  ').expect(200))).toEqual(['Ayesha Noor']);
});

test('T02 search never changes a score', async () => {
  const all = await searcher.agent.get('/api/matches?category=friend').expect(200);
  const ayeshaScore = all.body.results.find((r) => r.name === 'Ayesha Noor').score;
  const found = await search('Ayesha').expect(200);
  expect(found.body.results[0].score).toBe(ayeshaScore);
});

test('T03 special characters are matched literally (no pattern injection)', async () => {
  expect(names(await search('(Ali)').expect(200))).toEqual(['Bilal (Ali) Khan']);
  expect(names(await search('.*').expect(200))).toEqual([]);
});

test('T04 search does not reveal students who would not be listed (incomplete or blocked)', async () => {
  await studentWithProfile(ctx, 'hidden@nu.edu.pk', { name: 'Ayla Incomplete' }); // no interests
  const blocked = await studentWithProfile(ctx, 'blocker@nu.edu.pk', { name: 'Ayra Blocker', ...COMPLETE });
  await blocked.agent.post(`/api/students/${searcher.userId}/block`).expect(200);
  expect(names(await search('ay').expect(200)).sort()).toEqual(['Ayan Malik', 'Ayesha Noor']);
});

test.each([
  ['', 200, 3],
  ['   ', 200, 3],
  ['x'.repeat(60), 200, 0],
])('T05 BVA empty / spaces / 60 characters -> %#', async (q, status, count) => {
  const res = await search(q).expect(status);
  expect(res.body.results).toHaveLength(count);
});

test('T05 BVA 61 characters -> 400', async () => {
  const res = await search('x'.repeat(61)).expect(400);
  expect(res.body.field).toBe('q');
});
