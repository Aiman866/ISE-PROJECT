// S34 (PRD D-35, HD-44 Q5): optional "Best fit" for Room Listings. Pure, exact arithmetic, no I/O.
// Best fit = (wMatch × MatchScore/100 + wBudget × budgetFit + wMoveIn × moveInFit) × 100 / Σw,
// rounded half-up. It never replaces the Match Score or the default FR-06/BR-22 order; it is
// only used when the seeker chooses the "Best fit" sort, and its parts are shown.
const { rational, ZERO, ONE, add, subtract, multiply, divide, compare, roundHalfUp } = require('./rational');

const clamp01 = (x) => (compare(x, ZERO) < 0 ? ZERO : compare(x, ONE) > 0 ? ONE : x);

// 1 when the rent is within the budget; falls to 0 when the rent is double the budget.
function budgetFit(rent, budget) {
  if (budget === null || budget === undefined) return ONE;
  if (rent <= budget) return ONE;
  return clamp01(subtract(ONE, divide(rational(rent - budget), rational(budget))));
}

// 1 when moving in within `fullDays`, 0 from `zeroDays` on, straight line in between.
function moveInFit(daysToMoveIn, { moveInFullDays, moveInZeroDays }) {
  if (daysToMoveIn <= moveInFullDays) return ONE;
  if (daysToMoveIn >= moveInZeroDays) return ZERO;
  return rational(moveInZeroDays - daysToMoveIn, moveInZeroDays - moveInFullDays);
}

// `scoreExact`: the exact Match Score (0–100) from the engine. Returns the rounded best fit and
// its three parts (points each part adds), so the seeker can see why.
function bestFit({ scoreExact, rent, budget, daysToMoveIn }, params) {
  const { weights } = params;
  const total = weights.match + weights.budget + weights.moveIn;
  const parts = [
    { key: 'match', weight: weights.match, value: multiply(rational(weights.match), divide(scoreExact, rational(100))) },
    { key: 'budget', weight: weights.budget, value: multiply(rational(weights.budget), budgetFit(rent, budget)) },
    { key: 'moveIn', weight: weights.moveIn, value: multiply(rational(weights.moveIn), moveInFit(daysToMoveIn, params)) },
  ];
  const sum = parts.reduce((s, p) => add(s, p.value), ZERO);
  return {
    exact: multiply(sum, rational(100, total)),
    display: roundHalfUp(multiply(sum, rational(100, total))),
    parts: parts.map((p) => ({ key: p.key, weight: p.weight, points: roundHalfUp(multiply(p.value, rational(100, total))) })),
  };
}

module.exports = { bestFit, budgetFit, moveInFit };
