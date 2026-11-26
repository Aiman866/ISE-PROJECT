import { useEffect, useState } from 'react';

import { rideApi } from '../api/client.js';
import Icon from './Icon.jsx';

// S26 (PRD D-28): trust badges. The rating follows BR-25 exactly as the server sends it (count;
// average only from three ratings). No no-show or dispute counts are ever shown here (BR-24).
function ratingBadge(rating) {
  if (!rating || rating.count === 0) return null;
  if (rating.average === null) return { icon: 'car', text: `New driver · ${rating.count} rating${rating.count === 1 ? '' : 's'}` };
  return { icon: 'car', text: `★ ${rating.average.toFixed(1)} driver · ${rating.count} ratings`, strong: true };
}

function sinceText(date) {
  return new Date(date).toLocaleDateString('en-PK', { month: 'short', year: 'numeric' });
}

export default function TrustBadges({ userId, university, memberSince }) {
  const [reputation, setReputation] = useState(null);

  useEffect(() => {
    let alive = true;
    rideApi
      .reputation(userId)
      .then((data) => alive && setReputation(data))
      .catch(() => alive && setReputation(null)); // badges are extra; the profile still shows
    return () => {
      alive = false;
    };
  }, [userId]);

  const badges = [
    { icon: 'shield', text: `Verified ${university} student`, strong: true },
    memberSince && { icon: 'clock', text: `Member since ${sinceText(memberSince)}` },
    reputation && ratingBadge(reputation.rating),
    reputation?.completedRides > 0 && {
      icon: 'check',
      text: `${reputation.completedRides} ride${reputation.completedRides === 1 ? '' : 's'} completed`,
    },
  ].filter(Boolean);

  return (
    <ul className="trust-badges" aria-label="Trust badges">
      {badges.map((b) => (
        <li key={b.text} className={b.strong ? 'strong' : ''}>
          <Icon name={b.icon} size={14} /> {b.text}
        </li>
      ))}
    </ul>
  );
}
