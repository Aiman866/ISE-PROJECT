// Seat state machine rules for ride completion (BR-23, BR-24). Pure functions, no I/O, so the
// boundaries (exactly 48 h accepted, etc.) are easy to reason about and test with any clock.

const HOUR = 60 * 60 * 1000;

// BR-23 outcome table, applied when the confirmation window closes.
//                     owner: 'rode'         'noShow'        null
const OUTCOME_TABLE = {
  rode: { rode: 'completed', noShow: 'disputed', null: 'notCompleted' },
  didNotRide: { rode: 'noShow', noShow: 'noShow', null: 'noShow' },
  ownerNoShow: { rode: 'disputed', noShow: 'notCompleted', null: 'notCompleted' },
  null: { rode: 'notCompleted', noShow: 'noShow', null: 'notCompleted' },
};

function windowFor(departureAt, rules) {
  const start = new Date(departureAt).getTime();
  return {
    start,
    reminderAt: start + rules.reminderAfterHours * HOUR,
    end: start + rules.confirmationWindowHours * HOUR, // a mark AT this instant is accepted
  };
}

// Marks may be saved from departure until (and including) the end of the window.
function canMark(departureAt, now, rules) {
  const w = windowFor(departureAt, rules);
  const t = now.getTime();
  return t >= w.start && t <= w.end;
}

// Completed as soon as both say "rode"; otherwise decided by the table once the window closed.
function decideOutcome({ ownerMark, riderMark }, departureAt, now, rules) {
  if (ownerMark === 'rode' && riderMark === 'rode') return 'completed';
  if (now.getTime() <= windowFor(departureAt, rules).end) return null; // still open
  return OUTCOME_TABLE[String(riderMark)][String(ownerMark)];
}

module.exports = { windowFor, canMark, decideOutcome, OUTCOME_TABLE };
