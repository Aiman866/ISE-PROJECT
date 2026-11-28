import { Link } from 'react-router-dom';

import Icon from '../../components/Icon.jsx';
import Serial from '../../components/Serial.jsx';
import { initialsOf } from '../../components/TopBar.jsx';
import { formatPkt } from '../../utils/time.js';
import { RatingBadge } from './SeatCompletion.jsx';

export const SEAT_STATUS_LABELS = {
  pending: 'Seat requested — waiting',
  accepted: 'Seat confirmed',
  rejected: 'Seat request declined',
  cancelled: 'Cancelled',
};

// One Ride Offer: route, time, free seats, owner. Details come from the server.
export default function RideCard({ ride, children, showOwner = true, serial }) {
  const { owner } = ride;
  return (
    <article className="card listing-card ride-card numbered">
      <Serial n={serial} />
      <div className="listing-main">
        <div className="listing-facts">
          <h2 className="route">
            {ride.from} <Icon name="car" size={18} /> {ride.to}
          </h2>
          <p className="meta">
            <Icon name="clock" size={15} /> {formatPkt(ride.departureAt)} · {ride.freeSeats} of {ride.seatsOffered} seats free
            {ride.status === 'cancelled' && <span className="badge danger-badge">Cancelled</span>}
            {ride.status === 'active' && ride.departed && <span className="badge neutral">Departed</span>}
          </p>
        </div>
      </div>

      {showOwner && owner && (
        <div className="listing-owner">
          <span className="avatar medium">{owner.photoUrl ? <img src={owner.photoUrl} alt="" /> : initialsOf(owner.name)}</span>
          <div>
            <Link to={`/students/${owner.userId}`}>
              <strong>{owner.name}</strong>
            </Link>{' '}
            <RatingBadge rating={owner.rating} />
            <p className="meta">
              {owner.university} · {owner.degree} · Semester {owner.semester}
            </p>
            {owner.contactNumber && (
              <p className="contact">
                <Icon name="phone" size={15} /> {owner.contactNumber}
              </p>
            )}
          </div>
        </div>
      )}

      {children && <div className="card-actions">{children}</div>}
    </article>
  );
}
