import { useEffect, useState } from 'react';

import { profileApi, rideApi } from '../../api/client.js';
import { SelectField } from '../../components/ChoiceInputs.jsx';
import { FormField } from '../../components/FormField.jsx';
import Notice from '../../components/Notice.jsx';
import Pagination from '../../components/Pagination.jsx';
import SavedSearches from '../../components/SavedSearches.jsx';
import RideCard, { SEAT_STATUS_LABELS } from './RideCard.jsx';

// FR-09: rides with free seats that have not departed, by destination and date, optional
// same-gender limit; FR-10: request a seat.
export default function FindRidePanel() {
  const [options, setOptions] = useState(null);
  const [filters, setFilters] = useState({ to: '', date: '', sameGender: false });
  const [rides, setRides] = useState(null);
  const [pageInfo, setPageInfo] = useState(null);
  const [page, setPage] = useState(1);
  // Any filter change starts again from page 1.
  const changeFilters = (update) => {
    setFilters(update);
    setPage(1);
  };
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    profileApi.options().then(setOptions).catch(() => setOptions(null));
  }, []);

  const load = () =>
    rideApi
      .search({ ...filters, page })
      .then((d) => {
        setRides(d.rides);
        setPageInfo(d.page);
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    setError('');
    load();
  }, [filters, page]); // reload when filters or the page change

  async function request(ride) {
    setError('');
    setNotice('');
    try {
      await rideApi.requestSeat(ride.id);
      setNotice(`Seat requested on ${ride.owner.name}'s ride. You'll be notified when they reply.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="admin-panel">
      <div className="filters room-filters">
        {options && (
          <SelectField
            id="ride-to"
            label="Going to"
            value={filters.to || null}
            options={options.areas}
            placeholder="Any destination"
            onChange={(to) => changeFilters((f) => ({ ...f, to: to ?? '' }))}
          />
        )}
        <FormField id="ride-date" label="Date" type="date" value={filters.date} onChange={(e) => changeFilters((f) => ({ ...f, date: e.target.value }))} />
        <label className="toggle" htmlFor="rideSameGender">
          <input
            id="rideSameGender"
            type="checkbox"
            checked={filters.sameGender}
            onChange={(e) => changeFilters((f) => ({ ...f, sameGender: e.target.checked }))}
          />
          <span className="toggle-track" aria-hidden="true" />
          Same gender only
        </label>
      </div>

      <SavedSearches
        api={rideApi.savedSearches}
        current={filters}
        describe={(s) => [`To ${s.to}`, s.date ?? 'any day', s.sameGender ? 'same gender' : null].filter(Boolean).join(' · ')}
      />

      <Notice>{notice}</Notice>
      {error && <p className="error">{error}</p>}
      {!rides && !error && <p className="muted">Loading rides…</p>}
      {rides?.length === 0 && (
        <section className="card empty-state">
          <p className="muted">No upcoming rides with free seats match these filters.</p>
        </section>
      )}

      <div className="match-list">
        {rides?.map((ride, i) => (
          <RideCard key={ride.id} ride={ride} serial={(pageInfo.number - 1) * pageInfo.size + i + 1}>
            {ride.mySeatStatus ? (
              <span className="badge success">{SEAT_STATUS_LABELS[ride.mySeatStatus]}</span>
            ) : (
              <button type="button" onClick={() => request(ride)}>
                Request a seat
              </button>
            )}
          </RideCard>
        ))}
      </div>
      {pageInfo && <Pagination page={pageInfo.number} totalPages={pageInfo.totalPages} total={pageInfo.total} size={pageInfo.size} label="rides" onChange={setPage} />}
    </div>
  );
}
