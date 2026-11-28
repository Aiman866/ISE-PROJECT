import { Link } from 'react-router-dom';

import Icon from '../../components/Icon.jsx';
import ScoreBreakdown from '../../components/ScoreBreakdown.jsx';
import { LISTING_FOR_LABELS } from './MyListingPanel.jsx';
import Serial from '../../components/Serial.jsx';
import { initialsOf } from '../../components/TopBar.jsx';

export function formatDate(isoDay) {
  return new Date(`${isoDay}T00:00:00`).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
}

function ScoreBadge({ score }) {
  if (score === null || score === undefined) {
    return <span className="badge neutral">Match Score not available</span>;
  }
  const band = score >= 80 ? 'strong' : score >= 50 ? 'good' : 'low';
  return (
    <div className={`score ${band}`} aria-label={`${score}% roommate match`}>
      <div>
        <strong>{score}%</strong>
        <small>match</small>
      </div>
    </div>
  );
}

function RoommateTags({ roommate }) {
  if (!roommate?.budget) return <span className="muted">Roommate preferences not added yet.</span>;
  return (
    <div className="tag-list">
      <span className="tag">Tidiness {roommate.cleanliness}/5</span>
      <span className="tag">{roommate.sleepHabit} sleeper</span>
      <span className="tag">{roommate.smoking ? 'Smoker' : 'Non-smoker'}</span>
    </div>
  );
}

// One Room Listing in search results (FR-06). Score and order come from the server.
export default function ListingCard({ listing, children, serial, showFit = false }) {
  const { owner } = listing;
  return (
    <article className="card listing-card numbered">
      <Serial n={serial} />
      <div className="listing-main">
        <div className="listing-facts">
          <h2>
            PKR {listing.rentShare.toLocaleString()} <small className="muted">/ month</small>
          </h2>
          <p className="meta">
            <Icon name="home" size={15} /> {listing.location} · {listing.placesAvailable}{' '}
            {listing.placesAvailable === 1 ? 'place' : 'places'} · from {formatDate(listing.moveInDate)}
          </p>
        </div>
        <ScoreBadge score={listing.score} />
      </div>

      {(listing.amenities?.length > 0 || (listing.listingFor && listing.listingFor !== 'Anyone')) && (
        <div className="tag-list amenity-tags">
          {listing.listingFor && listing.listingFor !== 'Anyone' && (
            <span className="tag tag-strong">{LISTING_FOR_LABELS[listing.listingFor]}</span>
          )}
          {listing.amenities?.map((a) => (
            <span key={a} className="tag">
              <Icon name="check" size={12} /> {a}
            </span>
          ))}
        </div>
      )}

      {owner && (
        <div className="listing-owner">
          <span className="avatar medium">{owner.photoUrl ? <img src={owner.photoUrl} alt="" /> : initialsOf(owner.name)}</span>
          <div>
            <Link to={`/students/${owner.userId}`}>
              <strong>{owner.name}</strong>
            </Link>
            <p className="meta">
              {owner.university} · {owner.degree} · Semester {owner.semester}
            </p>
            <RoommateTags roommate={owner.roommate} />
          </div>
        </div>
      )}

      {showFit && listing.bestFit && (
        <p className="fit-line">
          <strong>Best fit {listing.bestFit.score}%</strong>
          <span>{listing.bestFit.parts.map((p) => `${{ match: 'Match', budget: 'Budget', moveIn: 'Move-in' }[p.key]} +${p.points}/${p.weight}`).join(' · ')}</span>
        </p>
      )}
      <ScoreBreakdown breakdown={listing.breakdown} score={listing.score} />

      {children && <div className="card-actions">{children}</div>}
    </article>
  );
}
