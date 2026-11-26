// Injectable clock (ADR-005). Every time rule reads "now" from a clock, never from Date directly,
// so boundaries such as "exactly 10 minutes" can be tested.

const systemClock = {
  now: () => new Date(),
};

function createFakeClock(start = new Date('2026-11-24T08:00:00.000Z')) {
  let current = new Date(start);
  return {
    now: () => new Date(current),
    set(date) {
      current = new Date(date);
    },
    advanceSeconds(seconds) {
      current = new Date(current.getTime() + seconds * 1000);
    },
  };
}

module.exports = { systemClock, createFakeClock };
