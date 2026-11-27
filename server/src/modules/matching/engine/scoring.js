// The one Match Score engine (ADR-005, ASR-03). Pure: no HTTP, UI or storage.
// Used for candidate search (FR-03) and, in S09, Room Listing search (FR-06).
const { rational, ZERO, add, multiply, compare, roundHalfUp } = require('./rational');
const { fieldSimilarity } = require('./similarity');

// BR-20: Match Score = Σ(weight × similarity), weights add up to 100, so 0–100.
// Returns the exact score, the displayed (rounded) score and the per-field contributions
// in BR-22 order, which the tie-break needs.
function scorePair(fields, searcher, candidate, params) {
  let exact = ZERO;
  const contributions = fields.map(({ field, weight }) => {
    const value = multiply(rational(weight), fieldSimilarity(field, searcher, candidate, params));
    exact = add(exact, value);
    return { field, value };
  });
  return { exact, display: roundHalfUp(exact), contributions };
}

const toTime = (date) => new Date(date).getTime();

// BR-22: 1) displayed score, 2) unrounded field contributions in order, 3) same university
// as the searcher, 4) earlier registration, then lower account id. Deterministic for equal data.
function compareRanked(searcher) {
  return (a, b) => {
    if (a.score.display !== b.score.display) return b.score.display - a.score.display;

    for (let i = 0; i < a.score.contributions.length; i += 1) {
      const byField = compare(b.score.contributions[i].value, a.score.contributions[i].value);
      if (byField !== 0) return byField;
    }

    const aSame = a.candidate.university === searcher.university;
    const bSame = b.candidate.university === searcher.university;
    if (aSame !== bSame) return aSame ? -1 : 1;

    const byRegistration = toTime(a.candidate.registeredAt) - toTime(b.candidate.registeredAt);
    if (byRegistration !== 0) return byRegistration;

    const aId = String(a.candidate.userId);
    const bId = String(b.candidate.userId);
    return aId < bId ? -1 : aId > bId ? 1 : 0;
  };
}

// S24 (PRD D-26): explains a score field by field for display. Uses the exact contributions:
// `match` = how similar the field is (0–100 %), `points` = what it adds to the score, both
// rounded half-up from exact values. Display only — ordering and the total never use it.
function explainScore(fields, score) {
  return fields.map(({ field, weight }, i) => {
    const value = score.contributions[i].value;
    return {
      field,
      weight,
      match: roundHalfUp(multiply(value, rational(100, weight))),
      points: roundHalfUp(value),
    };
  });
}

function rankCandidates(fields, searcher, candidates, params) {
  return candidates
    .map((candidate) => ({ candidate, score: scorePair(fields, searcher, candidate, params) }))
    .sort(compareRanked(searcher));
}

module.exports = { scorePair, rankCandidates, explainScore };
