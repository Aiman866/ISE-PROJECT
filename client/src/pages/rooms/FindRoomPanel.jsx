import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { profileApi, roomApi } from '../../api/client.js';
import { ChipSelect, SegmentedControl, SelectField } from '../../components/ChoiceInputs.jsx';
import Notice from '../../components/Notice.jsx';
import Pagination from '../../components/Pagination.jsx';
import SavedSearches from '../../components/SavedSearches.jsx';
import ListingCard from './ListingCard.jsx';

// FR-06: browse active listings by budget and area, optional same-gender limit, ranked by
// roommate Match Score (server). Listings without a score come last.
export default function FindRoomPanel() {
  const [options, setOptions] = useState(null);
  const [filters, setFilters] = useState({ budget: '', location: '', sameGender: false, amenities: [], sort: 'match' });
  const [budgetText, setBudgetText] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [sent, setSent] = useState({});
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(1);
  // Any filter change starts again from page 1.
  const changeFilters = (update) => {
    setFilters(update);
    setPage(1);
  };

  useEffect(() => {
    profileApi.options().then(setOptions).catch(() => setOptions(null));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError('');
    roomApi
      .search({ ...filters, page })
      .then((data) => !cancelled && setResult(data))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [filters, page]);

  // Budget is applied when typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => changeFilters((f) => (f.budget === budgetText ? f : { ...f, budget: budgetText })), 400);
    return () => clearTimeout(timer);
  }, [budgetText]);

  async function requestRoom(listing) {
    setError('');
    setNotice('');
    try {
      await roomApi.request(listing.id);
      setSent((s) => ({ ...s, [listing.id]: true }));
      setNotice(`Roommate request sent to ${listing.owner.name}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="admin-panel">
      <div className="filters room-filters">
        <label className="field" htmlFor="budget">
          <span>Max rent share (PKR / month)</span>
          <input
            id="budget"
            type="number"
            inputMode="numeric"
            placeholder="e.g. 15000"
            value={budgetText}
            onChange={(e) => setBudgetText(e.target.value)}
          />
        </label>
        {options && (
          <SelectField
            id="location"
            label="Area"
            value={filters.location || null}
            options={options.areas}
            placeholder="Any area"
            onChange={(location) => changeFilters((f) => ({ ...f, location: location ?? '' }))}
          />
        )}
        <label className="toggle" htmlFor="roomSameGender">
          <input
            id="roomSameGender"
            type="checkbox"
            checked={filters.sameGender}
            onChange={(e) => changeFilters((f) => ({ ...f, sameGender: e.target.checked }))}
          />
          <span className="toggle-track" aria-hidden="true" />
          Same gender only
        </label>
      </div>

      {options?.roomAmenities && (
        <ChipSelect
          label="Must have (optional)"
          options={options.roomAmenities}
          selected={filters.amenities}
          onChange={(amenities) => changeFilters((f) => ({ ...f, amenities }))}
        />
      )}

      <SegmentedControl
        label="Order"
        value={filters.sort}
        options={[
          { value: 'match', label: 'Best match' },
          { value: 'bestFit', label: 'Best fit (match + budget + move-in)' },
        ]}
        onChange={(sort) => changeFilters((f) => ({ ...f, sort }))}
      />

      <SavedSearches
        api={roomApi.savedSearches}
        current={{ budget: filters.budget, location: filters.location, sameGender: filters.sameGender, amenities: filters.amenities }}
        describe={(s) =>
          [s.location ?? 'Any area', s.budget ? `≤ PKR ${s.budget.toLocaleString()}` : null, ...s.amenities, s.sameGender ? 'same gender' : null]
            .filter(Boolean)
            .join(' · ')
        }
      />

      <Notice>{notice}</Notice>
      {error && <p className="error">{error}</p>}

      {result && !result.seekerComplete && (
        <p className="hint">
          <span>Add your roommate preferences in <Link to="/profile">your profile</Link> to see a Match Score for each listing.</span>
        </p>
      )}

      {!result && !error && <p className="muted">Loading listings…</p>}
      {result?.listings.length === 0 && (
        <section className="card empty-state">
          <p className="muted">No room listings match these filters yet.</p>
        </section>
      )}

      <div className="match-list">
        {result?.listings.map((listing, i) => (
          <ListingCard showFit={filters.sort === 'bestFit'} key={listing.id} listing={listing} serial={(result.page.number - 1) * result.page.size + i + 1}>
            <button type="button" className={sent[listing.id] ? 'secondary' : ''} disabled={sent[listing.id]} onClick={() => requestRoom(listing)}>
              {sent[listing.id] ? 'Request sent' : 'Send roommate request'}
            </button>
          </ListingCard>
        ))}
      </div>
      {result?.page && <Pagination page={result.page.number} totalPages={result.page.totalPages} total={result.page.total} size={result.page.size} label="listings" onChange={setPage} />}
    </div>
  );
}
