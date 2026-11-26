import { CATEGORY_LABELS } from './categories.js';
import Icon from './Icon.jsx';

// S25 (PRD D-27): profile strength ring + tips. The percentage, the checklist and the missing
// fields per category all come from the server (Profiles, BR-21); this only draws them.
function Ring({ percent }) {
  const r = 42;
  const circumference = 2 * Math.PI * r;
  return (
    <svg className="strength-ring" viewBox="0 0 100 100" role="img" aria-label={`Profile ${percent}% complete`}>
      <circle cx="50" cy="50" r={r} className="ring-track" />
      <circle
        cx="50"
        cy="50"
        r={r}
        className="ring-value"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - percent / 100)}
      />
      <text x="50" y="50" className="ring-text">
        {percent}%
      </text>
    </svg>
  );
}

const joinLabels = (labels) =>
  labels.length <= 1 ? labels.join('') : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;

export default function ProfileStrength({ strength, onImprove, compact = false }) {
  if (!strength) return null;
  const photoMissing = strength.items.some((i) => i.key === 'photo' && !i.done);
  const tips = [
    ...strength.tips.map((t) => ({
      key: t.category,
      text: `Add ${joinLabels(t.missing.map((m) => m.toLowerCase()))} to unlock ${CATEGORY_LABELS[t.category].toLowerCase()} matches`,
    })),
    ...(photoMissing ? [{ key: 'photo', text: 'Add a photo so students recognise you' }] : []),
  ];

  return (
    <section className={`card strength-card${compact ? ' compact' : ''}`}>
      <Ring percent={strength.percent} />
      <div className="strength-body">
        <h2>{strength.percent === 100 ? 'Your profile is complete' : 'Profile strength'}</h2>
        {tips.length === 0 ? (
          <p className="muted">You appear in every match category.</p>
        ) : (
          <ul className="strength-tips">
            {tips.slice(0, compact ? 2 : tips.length).map((tip) => (
              <li key={tip.key}>
                <Icon name="edit" size={14} /> {tip.text}
              </li>
            ))}
          </ul>
        )}
        {onImprove && tips.length > 0 && (
          <button type="button" className="secondary small" onClick={onImprove}>
            Improve my profile
          </button>
        )}
      </div>
    </section>
  );
}
