// Exact non-negative rational numbers for Match Score arithmetic (BR-20: exact fractions,
// no floating-point drift). Values are small, so BigInt numerator/denominator is plenty.

function gcd(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y) [x, y] = [y, x % y];
  return x || 1n;
}

function rational(numerator, denominator = 1) {
  let n = BigInt(numerator);
  let d = BigInt(denominator);
  if (d === 0n) throw new Error('Denominator must not be zero');
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return Object.freeze({ n: n / g, d: d / g });
}

const ZERO = rational(0);
const ONE = rational(1);

const add = (a, b) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
const subtract = (a, b) => rational(a.n * b.d - b.n * a.d, a.d * b.d);
const multiply = (a, b) => rational(a.n * b.n, a.d * b.d);
const divide = (a, b) => rational(a.n * b.d, a.d * b.n);

// Negative when a < b, 0 when equal, positive when a > b.
function compare(a, b) {
  const left = a.n * b.d;
  const right = b.n * a.d;
  return left === right ? 0 : left < right ? -1 : 1;
}

// Half-up rounding to a whole number for non-negative values (67.5 -> 68).
function roundHalfUp(value) {
  return Number((2n * value.n + value.d) / (2n * value.d));
}

// For logs and test messages only — never used for decisions.
const toNumber = (value) => Number(value.n) / Number(value.d);

module.exports = { rational, ZERO, ONE, add, subtract, multiply, divide, compare, roundHalfUp, toNumber };
