import Icon from './Icon.jsx';

// S24 (PRD D-26): "Why this match" — one bar per field. Every number comes from the server's
// Match Score engine (`breakdown`); this component only draws it. The display bands below only
// pick an icon, they never change a score.
function markFor(match) {
  if (match >= 75) return { icon: 'check', className: 'yes' };
  if (match > 0) return { icon: 'clock', className: 'part' };
  return { icon: 'close', className: 'no' };
}

export default function ScoreBreakdown({ breakdown, score }) {
  if (!breakdown?.length) return null;
  return (
    <details className="breakdown">
      <summary>
        <Icon name="search" size={14} /> Why this match?
      </summary>
      <ul>
        {breakdown.map((b) => {
          const mark = markFor(b.match);
          return (
            <li key={b.field}>
              <span className={`breakdown-mark ${mark.className}`}>
                <Icon name={mark.icon} size={13} />
              </span>
              <span className="breakdown-label">{b.label}</span>
              <span className="breakdown-bar" aria-hidden="true">
                <span style={{ width: `${b.match}%` }} />
              </span>
              <span className="breakdown-points">
                +{b.points}
                <small> / {b.weight}</small>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="breakdown-note">
        Each field gives up to its weight in points; together they make the {score}% Match Score (rounded per field).
      </p>
    </details>
  );
}
