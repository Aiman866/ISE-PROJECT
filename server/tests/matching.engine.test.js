// S03 — Match Score engine unit tests (pure, no database). PRD Appendix A is the test data.
const config = require('../src/config');
const { rankCandidates, scorePair } = require('../src/modules/matching/engine/scoring');
const { rational, roundHalfUp, add, compare } = require('../src/modules/matching/engine/rational');
const { fieldSimilarity } = require('../src/modules/matching/engine/similarity');

const params = config.matching;
const FRIEND = params.categories.friend;
const STUDY = params.categories.studyPartner;
const ROOMMATE = params.categories.roommate;

let idCounter = 0;
function student(fields) {
  idCounter += 1;
  return {
    userId: `u${String(idCounter).padStart(3, '0')}`,
    university: 'FAST',
    registeredAt: new Date(2026, 0, idCounter),
    interests: [],
    availability: [],
    ...fields,
  };
}

const ranked = (fields, searcher, candidates) =>
  rankCandidates(fields, searcher, candidates, params).map((r) => [r.candidate.name, r.score.display]);

describe('Rational arithmetic and rounding (BR-20)', () => {
  test('T03 half-up rounding from exact values', () => {
    expect(roundHalfUp(rational(135, 2))).toBe(68); // 67.5
    expect(roundHalfUp(rational(200, 3))).toBe(67); // 66.667
    expect(roundHalfUp(rational(1, 2))).toBe(1);
    expect(roundHalfUp(rational(0))).toBe(0);
    expect(roundHalfUp(rational(100))).toBe(100);
    expect(roundHalfUp(rational(149, 2))).toBe(75); // 74.5
  });

  test('T03 exact sums do not drift like floating point (0.1 + 0.2)', () => {
    expect(compare(add(rational(1, 10), rational(2, 10)), rational(3, 10))).toBe(0);
  });
});

describe('Similarity rules (BR-20)', () => {
  const s = (field, a, b) => fieldSimilarity(field, a, b, params);
  test('T04 overlap ÷ union', () => {
    const r = s('interests', { interests: ['Coding', 'Music'] }, { interests: ['Music', 'Art', 'Coding'] });
    expect(compare(r, rational(2, 3))).toBe(0);
  });
  test('T04 semester same / ±1 / ±3', () => {
    expect(compare(s('semester', { semester: 3 }, { semester: 3 }), rational(1))).toBe(0);
    expect(compare(s('semester', { semester: 3 }, { semester: 4 }), rational(1, 2))).toBe(0);
    expect(compare(s('semester', { semester: 3 }, { semester: 6 }), rational(0))).toBe(0);
  });
  test('T04 roommate rules: budget, cleanliness, sleep, smoking', () => {
    const rm = (roommate) => ({ roommate });
    expect(compare(s('budget', rm({ budget: 15000 }), rm({ budget: 12000 })), rational(4, 5))).toBe(0);
    expect(compare(s('cleanliness', rm({ cleanliness: 4 }), rm({ cleanliness: 2 })), rational(1, 2))).toBe(0);
    expect(compare(s('sleepHabit', rm({ sleepHabit: 'Early' }), rm({ sleepHabit: 'Flexible' })), rational(1, 2))).toBe(0);
    expect(compare(s('sleepHabit', rm({ sleepHabit: 'Early' }), rm({ sleepHabit: 'Late' })), rational(0))).toBe(0);
    expect(compare(s('smoking', rm({ smoking: false }), rm({ smoking: false })), rational(1))).toBe(0);
  });
});

describe('PRD Appendix A worked examples', () => {
  test('T01 A.1 friend: Daniyal 86, Hira 70, Sana 50, Bilal 40, Kamran 40 (Bilal before Kamran)', () => {
    const searcher = student({
      name: 'Searcher',
      interests: ['Coding', 'Cricket', 'Music', 'Hiking'],
      availability: ['Mon-E', 'Wed-E', 'Fri-E', 'Sat-M'],
    });
    const candidates = [
      // Kamran registered first, so only the field tie-break can put Bilal above him.
      student({ name: 'Kamran', interests: ['Coding'], availability: ['Mon-E', 'Wed-E', 'Fri-E'] }),
      student({ name: 'Bilal', interests: ['Coding', 'Cricket', 'Gaming'], availability: ['Mon-E', 'Wed-E', 'Sun-E'] }),
      student({ name: 'Sana', interests: ['Coding', 'Music'], availability: ['Mon-E', 'Fri-E'] }),
      student({ name: 'Hira', interests: ['Music', 'Hiking', 'Coding', 'Cricket'], availability: ['Tue-E', 'Thu-E'] }),
      student({
        name: 'Daniyal',
        interests: ['Music', 'Hiking', 'Art', 'Coding', 'Cricket'],
        availability: ['Mon-E', 'Wed-E', 'Fri-E', 'Sat-M'],
      }),
    ];
    expect(ranked(FRIEND, searcher, candidates)).toEqual([
      ['Daniyal', 86],
      ['Hira', 70],
      ['Sana', 50],
      ['Bilal', 40],
      ['Kamran', 40],
    ]);
  });

  test('T02 A.2 study partner: Usman 100, Mariam 85, Rayan 85, Ali 80, Sara 50 (Mariam before Rayan)', () => {
    const evenings = ['Mon-E', 'Tue-E', 'Wed-E', 'Thu-E'];
    const searcher = student({ name: 'Searcher', degree: 'BSSE', semester: 3, studyHabit: 'Group study', availability: evenings });
    const candidates = [
      student({ name: 'Rayan', degree: 'BSSE', semester: 3, studyHabit: 'Group study', availability: ['Mon-E', 'Tue-E'] }),
      student({ name: 'Sara', degree: 'BSSE', semester: 6, studyHabit: 'Solo study', availability: evenings }),
      student({ name: 'Ali', degree: 'BSCS', semester: 3, studyHabit: 'Group study', availability: evenings }),
      student({ name: 'Mariam', degree: 'BSSE', semester: 4, studyHabit: 'Group study', availability: ['Mon-E', 'Tue-E', 'Wed-E'] }),
      student({ name: 'Usman', degree: 'BSSE', semester: 3, studyHabit: 'Group study', availability: evenings }),
    ];
    expect(ranked(STUDY, searcher, candidates)).toEqual([
      ['Usman', 100],
      ['Mariam', 85],
      ['Rayan', 85],
      ['Ali', 80],
      ['Sara', 50],
    ]);
  });

  test('A.3 roommate (engine ready for S04): Farah 90, Hamza 85, Nida 68, Omar 68, Laiba 67', () => {
    const rm = (name, budget, preferredLocation, cleanliness, sleepHabit, smoking) =>
      student({ name, roommate: { budget, preferredLocation, cleanliness, sleepHabit, smoking } });
    const searcher = rm('Searcher', 15000, 'H-12', 4, 'Early', false);
    const candidates = [
      rm('Omar', 15000, 'G-13', 4, 'Flexible', false), // registered before Nida
      rm('Laiba', 10000, 'H-12', 2, 'Late', false),
      rm('Nida', 15000, 'H-12', 2, 'Flexible', true),
      rm('Hamza', 15000, 'H-12', 4, 'Early', true),
      rm('Farah', 12000, 'H-12', 5, 'Early', false),
    ];
    expect(ranked(ROOMMATE, searcher, candidates)).toEqual([
      ['Farah', 90],
      ['Hamza', 85],
      ['Nida', 68],
      ['Omar', 68],
      ['Laiba', 67],
    ]);
  });
});

describe('Symmetry and tie-break (BR-20, BR-22)', () => {
  test('T05 score is the same whichever student searches', () => {
    const a = student({ interests: ['Coding', 'Music', 'Art'], availability: ['Mon-E'] });
    const b = student({ interests: ['Music'], availability: ['Mon-E', 'Tue-E'] });
    const ab = scorePair(FRIEND, a, b, params).exact;
    const ba = scorePair(FRIEND, b, a, params).exact;
    expect(compare(ab, ba)).toBe(0);
  });

  test('T06 identical candidates: same university first, then earlier registration, then lower id', () => {
    const profile = { interests: ['Coding'], availability: ['Mon-E'] };
    const feb = new Date(2026, 1, 1);
    const searcher = student({ ...profile, university: 'NUST' });
    const c = (name, university, registeredAt, userId) => ({ ...profile, name, university, registeredAt, userId });
    const candidates = [
      c('FAST, registered earliest', 'FAST', new Date(2025, 0, 1), 'id-1'),
      c('NUST, June', 'NUST', new Date(2026, 5, 1), 'id-2'),
      c('NUST, Feb, id-9', 'NUST', feb, 'id-9'),
      c('NUST, Feb, id-4', 'NUST', feb, 'id-4'),
    ];

    const order = rankCandidates(FRIEND, searcher, candidates, params).map((r) => r.candidate.name);
    // Same university (NUST) first despite FAST registering earliest; then earlier registration;
    // equal registration -> lower account id.
    expect(order).toEqual(['NUST, Feb, id-4', 'NUST, Feb, id-9', 'NUST, June', 'FAST, registered earliest']);
  });
});
