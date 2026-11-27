import { Link } from 'react-router-dom';

import ScoreBreakdown from '../../components/ScoreBreakdown.jsx';
import Serial from '../../components/Serial.jsx';
import { initialsOf } from '../../components/TopBar.jsx';

// Display bands only — the score itself always comes from the server.
function scoreBand(score) {
  if (score >= 80) return { className: 'strong', label: 'Strong' };
  if (score >= 50) return { className: 'good', label: 'Good' };
  return { className: 'low', label: 'Low' };
}

function slotLabel(slot, dayParts) {
  const [day, code] = slot.split('-');
  const part = dayParts.find((p) => p.code === code);
  return `${day} ${part ? part.label.toLowerCase() : code}`;
}

function RoommateDetails({ roommate }) {
  const parts = [
    `PKR ${roommate.budget.toLocaleString()}/mo`,
    roommate.preferredLocation,
    `Tidiness ${roommate.cleanliness}/5`,
    `${roommate.sleepHabit} sleeper`,
    roommate.smoking ? 'Smoker' : 'Non-smoker',
  ];
  return (
    <div className="tag-list">
      {parts.map((part) => (
        <span key={part} className="tag">
          {part}
        </span>
      ))}
    </div>
  );
}

export default function MatchCard({ match, dayParts, serial }) {
  const band = scoreBand(match.score);
  const { interests, availability } = match.shared;

  return (
    <article className="card match-card numbered">
      <Serial n={serial} />
      <span className="avatar medium">
        {match.photoUrl ? <img src={match.photoUrl} alt="" /> : initialsOf(match.name)}
      </span>

      <div className="who">
        <h2>{match.name}</h2>
        <p className="meta">
          {match.university} · {match.degree} · Semester {match.semester}
        </p>
        <span className="badge success">Verified</span>
      </div>

      <div className={`score ${band.className}`} aria-label={`${match.score}% match`}>
        <div>
          <strong>{match.score}%</strong>
          <small>{band.label}</small>
        </div>
      </div>

      <div className="shared">
        {match.roommate && <RoommateDetails roommate={match.roommate} />}
        {!match.roommate && interests.length > 0 && (
          <div>
            <span className="label">Shared interests</span>
            <span className="tag-list" style={{ display: 'inline-flex' }}>
              {interests.map((item) => (
                <span key={item} className="tag">
                  {item}
                </span>
              ))}
            </span>
          </div>
        )}
        {!match.roommate && availability.length > 0 && (
          <div>
            <span className="label">Free together</span>
            {availability.map((slot) => slotLabel(slot, dayParts)).join(' · ')}
          </div>
        )}
        {!match.roommate && interests.length === 0 && availability.length === 0 && (
          <span className="muted">No shared interests or free time yet.</span>
        )}
      </div>

      <ScoreBreakdown breakdown={match.breakdown} score={match.score} />

      <div className="card-actions">
        <Link to={`/students/${match.userId}`} className="button secondary">
          View profile
        </Link>
      </div>
    </article>
  );
}
