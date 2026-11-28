import { Link } from 'react-router-dom';

import { formatPkt } from '../../utils/time.js';

export const OUTCOME_LABELS = {
  completed: { text: 'Completed', className: 'badge success' },
  noShow: { text: 'No-show', className: 'badge danger-badge' },
  disputed: { text: 'Disputed — with the admin', className: 'badge' },
  notCompleted: { text: 'Not completed', className: 'badge neutral' },
};

const OWNER_MARKS = [
  { value: 'rode', label: 'Rode' },
  { value: 'noShow', label: 'No-show' },
];
const RIDER_MARKS = [
  { value: 'rode', label: 'I rode' },
  { value: 'didNotRide', label: 'I did not ride' },
  { value: 'ownerNoShow', label: 'The owner did not show' },
];

// After departure (BR-23): confirm the ride; once Completed, the rider rates the owner (BR-25, BR-26).
// `run(action, message)` comes from the parent panel; the server checks every rule again.
export default function SeatCompletion({ seatId, completion, asOwner, rideApi, run, ownerId }) {
  if (!completion) return null;
  const myMark = asOwner ? completion.ownerMark : completion.riderMark;
  const marks = asOwner ? OWNER_MARKS : RIDER_MARKS;

  return (
    <div className="completion">
      {completion.outcome ? (
        <span className={OUTCOME_LABELS[completion.outcome].className}>{OUTCOME_LABELS[completion.outcome].text}</span>
      ) : completion.canMark ? (
        <>
          <p className="hint">Did this ride happen? Confirm by {formatPkt(completion.windowEndsAt)}. You can change your answer until then.</p>
          <div className="mark-buttons" role="group" aria-label="Confirm the ride">
            {marks.map((m) => (
              <button
                key={m.value}
                type="button"
                className={myMark === m.value ? 'chip chip-on' : 'chip'}
                aria-pressed={myMark === m.value}
                onClick={() => run(() => rideApi.mark(seatId, m.value), 'Your answer was saved.')}
              >
                {m.label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <span className="badge neutral">Waiting for the outcome</span>
      )}

      {/* BR-24: an owner who did not turn up is reported, not counted. */}
      {!asOwner && completion.riderMark === 'ownerNoShow' && ownerId && (
        <p className="hint">
          <span>You can <Link to={`/students/${ownerId}`}>report the owner</Link> from their profile.</span>
        </p>
      )}

      {!asOwner && completion.outcome === 'completed' && (
        <div className="rating-row">
          {completion.ratingRemoved ? (
            <span className="muted">Your rating was removed by the admin.</span>
          ) : completion.canRate ? (
            <>
              <span className="muted">{completion.stars ? 'Change your rating (once, within 24 h):' : 'Rate the owner:'}</span>
              <span className="stars" role="group" aria-label="Rating from 1 to 5 stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={completion.stars >= n ? 'star star-on' : 'star'}
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    onClick={() => run(() => rideApi.rate(seatId, n), 'Thanks — your rating was saved.')}
                  >
                    ★
                  </button>
                ))}
              </span>
            </>
          ) : completion.stars ? (
            <span className="muted">You rated this ride {'★'.repeat(completion.stars)}</span>
          ) : (
            <span className="muted">The rating window has closed.</span>
          )}
        </div>
      )}
    </div>
  );
}

// "★ 4.3 (5 ratings)" or "New – 2 ratings" (BR-25).
export function RatingBadge({ rating }) {
  if (!rating) return null;
  if (rating.average === null) return <span className="badge neutral">New – {rating.count} rating{rating.count === 1 ? '' : 's'}</span>;
  return (
    <span className="badge">
      ★ {rating.average.toFixed(1)} ({rating.count} ratings)
    </span>
  );
}
