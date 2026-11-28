import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { profileApi, rideApi } from '../../api/client.js';
import { SelectField } from '../../components/ChoiceInputs.jsx';
import { ChipSelect, SegmentedControl } from '../../components/ChoiceInputs.jsx';
import { ErrorMessage, FormField } from '../../components/FormField.jsx';
import Notice from '../../components/Notice.jsx';
import { PagedList } from '../../components/Pagination.jsx';
import { initialsOf } from '../../components/TopBar.jsx';
import { formatPkt, toPktInputValue } from '../../utils/time.js';
import RideCard, { SEAT_STATUS_LABELS } from './RideCard.jsx';
import SeatCompletion from './SeatCompletion.jsx';
import Loading from '../../components/Loading.jsx';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// `allowRepeat`: S33 (PRD D-34) — repeat on chosen weekdays for 1–4 weeks; the server creates one
// Ride Offer per day and skips days that clash or are past (HD-44 Q4).
function OfferForm({ options, initial, submitLabel, onSubmit, onCancel, allowRepeat = false }) {
  const [form, setForm] = useState(initial ?? { from: null, to: null, departureAt: '', seatsOffered: '1' });
  const [repeat, setRepeat] = useState(false);
  const [repeatDays, setRepeatDays] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [weeks, setWeeks] = useState(2);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit({ ...form, seatsOffered: Number(form.seatsOffered) }, repeat ? { repeatDays, weeks } : null);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="two-columns">
        <SelectField id="ride-from" label="From" value={form.from} options={options.areas} onChange={set('from')} />
        <SelectField id="ride-to-new" label="To" value={form.to} options={options.areas} onChange={set('to')} />
        <FormField
          id="departureAt"
          label="Departure (Pakistan time)"
          type="datetime-local"
          value={form.departureAt}
          onChange={(e) => set('departureAt')(e.target.value)}
        />
        <FormField
          id="seatsOffered"
          label="Seats offered (1–6)"
          type="number"
          min={1}
          max={6}
          value={form.seatsOffered}
          onChange={(e) => set('seatsOffered')(e.target.value)}
        />
      </div>
      {allowRepeat && (
        <div className="repeat-box">
          <label className="toggle" htmlFor="ride-repeat">
            <input id="ride-repeat" type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />
            <span className="toggle-track" aria-hidden="true" />
            Repeat weekly (daily commute)
          </label>
          {repeat && (
            <>
              <ChipSelect label="On these days" options={WEEKDAYS} selected={repeatDays} onChange={setRepeatDays} />
              <SegmentedControl
                label="For"
                value={weeks}
                options={[1, 2, 3, 4].map((n) => ({ value: n, label: `${n} week${n > 1 ? 's' : ''}` }))}
                onChange={setWeeks}
              />
              <p className="hint">Starting from the date above. Each day becomes its own ride; days that clash with one of your rides are skipped.</p>
            </>
          )}
        </div>
      )}
      <p className="hint">No fares — any cost sharing is agreed between you outside the platform.</p>
      <ErrorMessage>{error}</ErrorMessage>
      <div className="row-actions">
        <button type="submit" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

// FR-08 (offer, edit, cancel) and FR-10 (owner accepts / rejects; rider cancels).
export default function MyRidesPanel({ view }) {
  const [options, setOptions] = useState(null);
  const [data, setData] = useState(null);
  const [creating, setCreating] = useState(false); // false | true | { initial } for a return trip (S33)
  const [editingId, setEditingId] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => rideApi.mine().then(setData).catch((e) => setError(e.message)), []);

  useEffect(() => {
    profileApi.options().then(setOptions).catch(() => setOptions(null));
    load();
  }, [load]);

  async function run(action, message) {
    setError('');
    setNotice('');
    try {
      const result = await action();
      setNotice(message ?? result); // S33: a series reports what was created and skipped
      setCreating(false);
      setEditingId(null);
      setConfirmCancelId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      await load();
    }
  }
  // (run never throws, so children can chain on it.)

  if (!data || !options) return <Loading inline rows={2} />;

  if (view === 'seats') {
    return (
      <div className="admin-panel">
        <Notice>{notice}</Notice>
        {error && <p className="error">{error}</p>}
        <p className="muted">Your no-shows: {data.myNoShows}</p>
        {data.seats.length === 0 && (
          <section className="card empty-state">
            <p className="muted">You have not requested any seats yet.</p>
          </section>
        )}
        <div className="match-list">
          <PagedList items={data.seats} label="seat requests">
            {(seat, serial) => (
            <RideCard key={seat.id} ride={seat.ride} serial={serial}>
              <span className={seat.status === 'accepted' ? 'badge success' : 'badge'}>{SEAT_STATUS_LABELS[seat.status]}</span>
              {['pending', 'accepted'].includes(seat.status) && seat.ride.status === 'active' && !seat.ride.departed && (
                <button type="button" className="secondary" onClick={() => run(() => rideApi.cancelSeat(seat.id), 'Seat cancelled.')}>
                  {seat.status === 'accepted' ? 'Cancel my seat' : 'Withdraw request'}
                </button>
              )}
              <SeatCompletion seatId={seat.id} completion={seat.completion} asOwner={false} rideApi={rideApi} run={run} ownerId={seat.ownerId} />
            </RideCard>
          )}
          </PagedList>
        </div>
      </div>
    );
  }

  const upcoming = data.offers.filter((o) => o.status === 'active' && !o.departed);
  const past = data.offers.filter((o) => !(o.status === 'active' && !o.departed));

  return (
    <div className="admin-panel">
      <Notice>{notice}</Notice>
      {error && <p className="error">{error}</p>}

      {creating ? (
        <section className="card section-card">
          <h2>Offer a ride</h2>
          <OfferForm
            key={creating.initial ? `${creating.initial.from}-${creating.initial.to}` : 'new'}
            options={options}
            initial={creating.initial}
            allowRepeat
            submitLabel="Publish ride"
            onSubmit={(r, series) =>
              series
                ? run(async () => {
                    const res = await rideApi.createSeries({ ...r, ...series });
                    const skipped = res.skipped.length ? ` Skipped ${res.skipped.length}: ${res.skipped.map((s) => `${formatPkt(s.departureAt)} (${s.reason})`).join('; ')}.` : '';
                    return `${res.created.length} rides published.${skipped}`;
                  }, null)
                : run(() => rideApi.create(r), 'Your ride is published.')
            }
            onCancel={() => setCreating(false)}
          />
        </section>
      ) : (
        <div className="row-actions">
          <button type="button" onClick={() => setCreating(true)}>
            Offer a ride
          </button>
        </div>
      )}

      {upcoming.length === 0 && !creating && <p className="muted">You have no upcoming rides.</p>}

      <div className="match-list">
        {upcoming.map((ride) =>
          editingId === ride.id ? (
            <section key={ride.id} className="card section-card">
              <h2>Edit ride</h2>
              <OfferForm
                options={options}
                initial={{ from: ride.from, to: ride.to, departureAt: toPktInputValue(ride.departureAt), seatsOffered: String(ride.seatsOffered) }}
                submitLabel="Save changes"
                onSubmit={(r) => run(() => rideApi.update(ride.id, r), 'Ride updated. Requesters were notified.')}
                onCancel={() => setEditingId(null)}
              />
            </section>
          ) : (
            <RideCard key={ride.id} ride={ride} showOwner={false}>
              <div className="ride-requests">
                {ride.requests.length === 0 && <p className="muted">No seat requests yet.</p>}
                {ride.requests.map((r) => (
                  <div key={r.id} className="request-row">
                    <span className="person-inline">
                      <span className="avatar">{r.rider?.photoUrl ? <img src={r.rider.photoUrl} alt="" /> : initialsOf(r.rider?.name ?? '?')}</span>
                      <span>
                        <Link to={`/students/${r.riderId}`}>
                          <strong>{r.rider?.name ?? 'Student'}</strong>
                        </Link>{' '}
                        <small className="muted">No-shows: {r.noShows}</small>
                        {r.status === 'accepted' && r.rider?.contactNumber && <small className="contact"> · {r.rider.contactNumber}</small>}
                      </span>
                    </span>
                    {r.status === 'pending' ? (
                      <span className="row-actions">
                        <button type="button" onClick={() => run(() => rideApi.acceptSeat(r.id), 'Seat accepted.')}>
                          Accept
                        </button>
                        <button type="button" className="secondary" onClick={() => run(() => rideApi.rejectSeat(r.id), 'Seat request declined.')}>
                          Reject
                        </button>
                      </span>
                    ) : (
                      <span className="badge success">Confirmed</span>
                    )}
                  </div>
                ))}
                {confirmCancelId === ride.id ? (
                  <div className="confirm">
                    <p>Cancel this ride? Every seat request is cancelled and the riders are told.</p>
                    <div className="row-actions">
                      <button type="button" className="danger" onClick={() => run(() => rideApi.cancel(ride.id), 'Ride cancelled.')}>
                        Cancel ride
                      </button>
                      <button type="button" className="secondary" onClick={() => setConfirmCancelId(null)}>
                        Keep ride
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="row-actions">
                    <button type="button" className="secondary" onClick={() => setEditingId(ride.id)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setCreating({ initial: { from: ride.to, to: ride.from, departureAt: '', seatsOffered: String(ride.seatsOffered) } })}
                    >
                      Offer return trip
                    </button>
                    <button type="button" className="danger" onClick={() => setConfirmCancelId(ride.id)}>
                      Cancel ride
                    </button>
                  </div>
                )}
              </div>
            </RideCard>
          ),
        )}
      </div>

      {past.length > 0 && (
        <>
          <h2 className="admin-heading">Past and cancelled rides</h2>
          <div className="match-list">
            <PagedList items={past} label="past rides">
              {(ride) => {
              const riders = ride.requests.filter((r) => r.completion);
              return (
                <RideCard key={ride.id} ride={ride} showOwner={false}>
                  {riders.length > 0 && (
                    <div className="ride-requests">
                      {riders.map((r) => (
                        <div key={r.id} className="request-row completion-row">
                          <span className="person-inline">
                            <span className="avatar">{r.rider?.photoUrl ? <img src={r.rider.photoUrl} alt="" /> : initialsOf(r.rider?.name ?? '?')}</span>
                            <strong>{r.rider?.name ?? 'Student'}</strong>
                          </span>
                          <SeatCompletion seatId={r.id} completion={r.completion} asOwner rideApi={rideApi} run={run} />
                        </div>
                      ))}
                    </div>
                  )}
                </RideCard>
              );
            }}
            </PagedList>
          </div>
        </>
      )}

      <RatingsReceived run={run} />
    </div>
  );
}

const GROUNDS = [
  { value: 'notOnRide', label: 'The rider was not on this ride' },
  { value: 'outsideRules', label: 'The rating was submitted outside the rules' },
];

// BR-25: the owner sees each rating with its ride, never the rider's name. BR-27: challenge
// within 7 days on a factual ground only.
function RatingsReceived({ run }) {
  const [ratings, setRatings] = useState(null);
  const [challengingId, setChallengingId] = useState(null);
  const load = useCallback(() => rideApi.ratingsReceived().then((d) => setRatings(d.ratings)).catch(() => setRatings([])), []);
  useEffect(() => {
    load();
  }, [load]);

  if (!ratings || ratings.length === 0) return null;
  const act = (action, message) => run(action, message).then(() => {
    setChallengingId(null);
    return load();
  });

  return (
    <>
      <h2 className="admin-heading">Ratings you received</h2>
      <div className="card section-card">
        {ratings.map((r) => (
          <div key={r.seatId} className="share-row rating-received">
            <span>
              {r.ride ? `${r.ride.from} → ${r.ride.to}` : 'Ride'} <small className="muted">· {r.ride ? formatPkt(r.ride.departureAt) : ''}</small>
            </span>
            <span className="share-amount">{r.removed ? <span className="muted">Removed</span> : '★'.repeat(r.stars)}</span>
            {r.challenge ? (
              <span className="badge neutral">
                {r.challenge === 'open' ? 'Challenge under review' : r.challenge === 'kept' ? 'Rating kept' : 'Rating removed'}
              </span>
            ) : r.canChallenge ? (
              challengingId === r.seatId ? (
                <span className="row-actions">
                  {GROUNDS.map((g) => (
                    <button key={g.value} type="button" className="secondary small" onClick={() => act(() => rideApi.challenge(r.seatId, g.value), 'Your challenge was sent to the admin.')}>
                      {g.label}
                    </button>
                  ))}
                  <button type="button" className="secondary small" onClick={() => setChallengingId(null)}>
                    Cancel
                  </button>
                </span>
              ) : (
                <button type="button" className="secondary small" onClick={() => setChallengingId(r.seatId)}>
                  Challenge
                </button>
              )
            ) : (
              <span />
            )}
          </div>
        ))}
      </div>
    </>
  );
}
