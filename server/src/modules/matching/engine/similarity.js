// Field similarity rules from BR-20. Each returns an exact rational in [0, 1].
const { rational, ZERO, ONE, subtract, divide, compare } = require('./rational');
const { SLEEP_HABITS } = require('../../../config/optionLists');

// Shared choices ÷ all choices of both students together (interests, availability).
function overlapOverUnion(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  const shared = [...setA].filter((item) => setB.has(item)).length;
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? ZERO : rational(shared, union);
}

const exactMatch = (a, b) => (a === b ? ONE : ZERO);

function semester(a, b, params) {
  const gap = Math.abs(a - b);
  if (gap === 0) return ONE;
  if (gap === 1) return rational(params.semesterOneApart.numerator, params.semesterOneApart.denominator);
  return ZERO;
}

// Lower budget ÷ higher budget.
function budget(a, b) {
  return compare(rational(a), rational(b)) <= 0 ? rational(a, b) : rational(b, a);
}

// 1 − (difference ÷ 4) on the 1–5 scale.
function cleanliness(a, b) {
  return subtract(ONE, divide(rational(Math.abs(a - b)), rational(4)));
}

// Same 1, adjacent (Early–Flexible, Flexible–Late) 0.5, Early–Late 0.
function sleepHabit(a, b, params) {
  const gap = Math.abs(SLEEP_HABITS.indexOf(a) - SLEEP_HABITS.indexOf(b));
  if (gap === 0) return ONE;
  if (gap === 1) return rational(params.sleepAdjacent.numerator, params.sleepAdjacent.denominator);
  return ZERO;
}

// How each profile field is compared. Roommate fields live under profile.roommate.
const FIELD_RULES = {
  interests: { read: (p) => p.interests, compare: overlapOverUnion },
  availability: { read: (p) => p.availability, compare: overlapOverUnion },
  degree: { read: (p) => p.degree, compare: exactMatch },
  semester: { read: (p) => p.semester, compare: semester },
  studyHabit: { read: (p) => p.studyHabit, compare: exactMatch },
  preferredLocation: { read: (p) => p.roommate?.preferredLocation, compare: exactMatch },
  budget: { read: (p) => p.roommate?.budget, compare: budget },
  cleanliness: { read: (p) => p.roommate?.cleanliness, compare: cleanliness },
  sleepHabit: { read: (p) => p.roommate?.sleepHabit, compare: sleepHabit },
  smoking: { read: (p) => p.roommate?.smoking, compare: exactMatch },
};

function fieldSimilarity(field, a, b, params) {
  const rule = FIELD_RULES[field];
  if (!rule) throw new Error(`No similarity rule for field "${field}"`);
  return rule.compare(rule.read(a), rule.read(b), params);
}

module.exports = { fieldSimilarity, overlapOverUnion };
