import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../api/client.js';
import Notice from '../../components/Notice.jsx';
import { PagedList } from '../../components/Pagination.jsx';
import { formatPkt } from '../../utils/time.js';

const OWNER_MARK = { rode: 'Rode', noShow: 'No-show' };
const RIDER_MARK = { rode: 'I rode', didNotRide: 'I did not ride', ownerNoShow: 'The owner did not show' };

// Ride Disputes (BR-27, AC-FR15-4/5): confirmation conflicts and rating challenges.
export default function DisputesPanel() {
  const [disputes, setDisputes] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => adminApi.disputes().then((d) => setDisputes(d.disputes)).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  async function decide(action, message) {
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(message);
    } catch (err) {
      setError(err.message);
    } finally {
      await load();
    }
  }

  if (!disputes) return <p className="muted">{error || 'Loading…'}</p>;

  return (
    <div className="admin-panel">
      <Notice>{notice}</Notice>
      {error && <p className="error">{error}</p>}
      {disputes.length === 0 && (
        <section className="card empty-state">
          <p className="muted">No open ride disputes.</p>
        </section>
      )}
      <PagedList items={disputes} label="disputes">
        {(d) => (
        <article key={`${d.kind}-${d.seatId}`} className="card report-card">
          <div className="listing-main">
            <div>
              <h2>{d.kind === 'confirmation' ? 'Confirmation conflict' : 'Rating challenge'}</h2>
              <p className="meta muted">
                {d.ride ? `${d.ride.from} → ${d.ride.to} · ${formatPkt(d.ride.departureAt)}` : 'Ride'}
              </p>
            </div>
            <span className="badge">{d.kind === 'confirmation' ? 'Disputed seat' : `${'★'.repeat(d.stars ?? 0)} rating`}</span>
          </div>

          <div className="share-list">
            <div className="share-row">
              <span>Owner: <strong>{d.ownerName}</strong></span>
              <span className="muted">{d.kind === 'confirmation' ? `marked “${OWNER_MARK[d.ownerMark] ?? 'no mark'}”` : 'challenged'}</span>
              <span />
            </div>
            <div className="share-row">
              <span>Rider: <strong>{d.riderName}</strong></span>
              <span className="muted">{d.kind === 'confirmation' ? `marked “${RIDER_MARK[d.riderMark] ?? 'no mark'}”` : 'gave the rating'}</span>
              <span />
            </div>
          </div>
          {d.ground && <p className="hint">Ground: {d.ground}</p>}

          <div className="row-actions">
            {d.kind === 'confirmation' ? (
              <>
                <button type="button" onClick={() => decide(() => adminApi.decideConfirmation(d.seatId, 'completed'), 'Marked completed. Both students were notified.')}>
                  Confirm completed
                </button>
                <button type="button" className="danger" onClick={() => decide(() => adminApi.decideConfirmation(d.seatId, 'noShow'), 'Marked no-show. Both students were notified.')}>
                  Confirm no-show
                </button>
                <button type="button" className="secondary" onClick={() => decide(() => adminApi.decideConfirmation(d.seatId, 'notDetermined'), 'Marked not determined. Both students were notified.')}>
                  Not determined
                </button>
              </>
            ) : (
              <>
                <button type="button" className="secondary" onClick={() => decide(() => adminApi.decideChallenge(d.seatId, 'keep'), 'Rating kept. Both students were notified.')}>
                  Keep rating
                </button>
                <button type="button" className="danger" onClick={() => decide(() => adminApi.decideChallenge(d.seatId, 'remove'), 'Rating removed. Both students were notified.')}>
                  Remove rating
                </button>
              </>
            )}
          </div>
        </article>
      )}
      </PagedList>
    </div>
  );
}
