import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { rideApi } from '../../api/client.js';
import Notice from '../../components/Notice.jsx';
import RideCard, { SEAT_STATUS_LABELS } from './RideCard.jsx';
import SeatCompletion from './SeatCompletion.jsx';

// /rides/:id — latest details of one ride (EC-13, EC-14), opened from notifications.
export default function RideDetailPage() {
  const { id } = useParams();
  const [ride, setRide] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(() => rideApi.get(id).then((d) => setRide(d.ride)).catch((e) => setError(e.message)), [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action, message) {
    setError('');
    try {
      await action();
      setNotice(message);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="page">
      <Link to="/rides" className="back-link">
        ← All rides
      </Link>
      <Notice>{notice}</Notice>
      {error && <p className="error">{error}</p>}
      {ride && (
        <RideCard ride={ride} showOwner={!ride.isOwner}>
          {ride.isOwner && <Link to="/rides?tab=offers" className="button secondary">Manage in My rides</Link>}
          {!ride.isOwner && ride.mySeat && <span className="badge success">{SEAT_STATUS_LABELS[ride.mySeat.status]}</span>}
          {!ride.isOwner && ride.mySeat && ['pending', 'accepted'].includes(ride.mySeat.status) && ride.status === 'active' && !ride.departed && (
            <button type="button" className="secondary" onClick={() => run(() => rideApi.cancelSeat(ride.mySeat.id), 'Seat cancelled.')}>
              {ride.mySeat.status === 'accepted' ? 'Cancel my seat' : 'Withdraw request'}
            </button>
          )}
          {!ride.isOwner && (!ride.mySeat || !['pending', 'accepted'].includes(ride.mySeat.status)) && ride.status === 'active' && !ride.departed && ride.freeSeats > 0 && (
            <button type="button" onClick={() => run(() => rideApi.requestSeat(ride.id), 'Seat requested.')}>
              Request a seat
            </button>
          )}
          {!ride.isOwner && ride.mySeat && (
            <SeatCompletion seatId={ride.mySeat.id} completion={ride.mySeat.completion} asOwner={false} rideApi={rideApi} run={run} ownerId={ride.ownerId} />
          )}
        </RideCard>
      )}
    </main>
  );
}
