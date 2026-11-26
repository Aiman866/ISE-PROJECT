// S21 — Pagination of search results (HD-39): Matches, Room Listings, Ride Offers.
// The full list is ranked first; pages are slices of that order. Page size from config (10).
// Test IDs match evidence/slices/S21-pagination/tests.md.
const { startTestApp, stopTestApp, resetDatabase, studentWithProfile } = require('./helpers/testApp');
const { paginate } = require('../src/shared/pagination');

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

describe('paginate helper', () => {
  const items = Array.from({ length: 23 }, (_, i) => i + 1);

  test('T01 slices by page with totals; default page is 1', () => {
    expect(paginate(items, undefined, 10)).toEqual({ items: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], page: { number: 1, size: 10, total: 23, totalPages: 3 } });
    expect(paginate(items, '3', 10).items).toEqual([21, 22, 23]);
  });

  test('T02 beyond the last page gives the last page; empty list is one empty page', () => {
    expect(paginate(items, '9', 10).page.number).toBe(3);
    expect(paginate([], '1', 10)).toEqual({ items: [], page: { number: 1, size: 10, total: 0, totalPages: 1 } });
  });

  test.each(['0', '-1', '1.5', 'abc'])('T03 page "%s" is refused (400)', (raw) => {
    expect(() => paginate(items, raw, 10)).toThrow(expect.objectContaining({ status: 400 }));
  });
});

describe('Matches are paged in ranked order (FR-03)', () => {
  test('T04 12 candidates: page 1 has 10, page 2 has 2, together exactly the ranked list', async () => {
    const searcher = await studentWithProfile(ctx, 'searcher@nu.edu.pk', {
      name: 'Searcher',
      interests: ['Coding', 'Cricket', 'Music', 'Hiking'],
      availability: ['Mon-E', 'Wed-E', 'Fri-E', 'Sat-M'],
    });
    const pool = ['Coding', 'Cricket', 'Music', 'Hiking', 'Reading', 'Gaming'];
    for (let i = 0; i < 12; i += 1) {
      // Different overlaps give different scores, so the order is meaningful.
      await studentWithProfile(ctx, `c${i}@nu.edu.pk`, {
        name: `Candidate ${String(i).padStart(2, '0')}`,
        interests: pool.slice(i % 4, (i % 4) + 3),
        availability: i % 2 ? ['Mon-E'] : ['Tue-M'],
      });
    }
    const page1 = await searcher.agent.get('/api/matches?category=friend').expect(200);
    const page2 = await searcher.agent.get('/api/matches?category=friend&page=2').expect(200);
    expect(page1.body.page).toEqual({ number: 1, size: 10, total: 12, totalPages: 2 });
    expect(page1.body.results).toHaveLength(10);
    expect(page2.body.results).toHaveLength(2);

    const scores = [...page1.body.results, ...page2.body.results].map((r) => r.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a)); // ranked order continues across pages
    const ids = new Set([...page1.body.results, ...page2.body.results].map((r) => r.userId));
    expect(ids.size).toBe(12); // no one repeated or skipped

    await searcher.agent.get('/api/matches?category=friend&page=0').expect(400);
  });
});

describe('Ride and room search are paged (FR-06, FR-09)', () => {
  test('T05 11 upcoming rides: 10 + 1, soonest first; filters still apply', async () => {
    const owner = await studentWithProfile(ctx, 'owner@nu.edu.pk', { name: 'Owner' });
    const rider = await studentWithProfile(ctx, 'rider@nu.edu.pk', { name: 'Rider' });
    for (let h = 8; h < 19; h += 1) {
      await owner.agent
        .post('/api/rides')
        .send({ from: 'G-13', to: 'H-12', departureAt: `2026-11-25T${String(h).padStart(2, '0')}:00`, seatsOffered: 1 })
        .expect(201);
    }
    const p1 = (await rider.agent.get('/api/rides').expect(200)).body;
    const p2 = (await rider.agent.get('/api/rides?page=2').expect(200)).body;
    expect(p1.page).toEqual({ number: 1, size: 10, total: 11, totalPages: 2 });
    expect(p2.rides).toHaveLength(1);
    const times = [...p1.rides, ...p2.rides].map((r) => new Date(r.departureAt).getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect((await rider.agent.get('/api/rides?to=F-10').expect(200)).body.page.total).toBe(0);
  });

  test('T06 room search returns page info and refuses a bad page', async () => {
    const seeker = await studentWithProfile(ctx, 'seeker@nu.edu.pk', { name: 'Seeker' });
    const res = await seeker.agent.get('/api/rooms').expect(200);
    expect(res.body.page).toEqual({ number: 1, size: 10, total: 0, totalPages: 1 });
    await seeker.agent.get('/api/rooms?page=abc').expect(400);
  });
});
