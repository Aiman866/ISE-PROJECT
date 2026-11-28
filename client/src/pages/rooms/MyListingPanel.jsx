import { useCallback, useEffect, useState } from 'react';

import { profileApi, roomApi } from '../../api/client.js';
import { ChipSelect, SegmentedControl, SelectField } from '../../components/ChoiceInputs.jsx';
import { ErrorMessage, FormField } from '../../components/FormField.jsx';
import Notice from '../../components/Notice.jsx';
import ListingCard, { formatDate } from './ListingCard.jsx';
import Loading from '../../components/Loading.jsx';

const EMPTY = { location: null, rentShare: '', moveInDate: '', placesAvailable: '1', amenities: [], listingFor: 'Anyone' };

// S31: display labels for who can apply (values come from the server option list).
export const LISTING_FOR_LABELS = { Anyone: 'Anyone', Female: 'Girls only', Male: 'Boys only' };

function ListingForm({ options, initial, onSubmit, onCancel, submitLabel }) {
  const [form, setForm] = useState(initial ?? EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit({
        location: form.location,
        rentShare: Number(form.rentShare),
        moveInDate: form.moveInDate,
        placesAvailable: Number(form.placesAvailable),
        amenities: form.amenities ?? [],
        listingFor: form.listingFor ?? 'Anyone',
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="two-columns">
        <SelectField id="room-location" label="Area" value={form.location} options={options.areas} onChange={set('location')} />
        <FormField
          id="rentShare"
          label="Rent share (PKR / month)"
          type="number"
          inputMode="numeric"
          value={form.rentShare}
          onChange={(e) => set('rentShare')(e.target.value)}
        />
        <FormField id="moveInDate" label="Move-in date" type="date" value={form.moveInDate} onChange={(e) => set('moveInDate')(e.target.value)} />
        <FormField
          id="placesAvailable"
          label="Places available"
          type="number"
          inputMode="numeric"
          min={1}
          value={form.placesAvailable}
          onChange={(e) => set('placesAvailable')(e.target.value)}
        />
      </div>
      <ChipSelect label="Amenities (optional)" options={options.roomAmenities} selected={form.amenities ?? []} onChange={set('amenities')} />
      <SegmentedControl
        label="Who can apply"
        value={form.listingFor ?? 'Anyone'}
        options={options.listingFor.map((v) => ({ value: v, label: LISTING_FOR_LABELS[v] ?? v }))}
        onChange={set('listingFor')}
      />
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

// FR-07: create, edit, mark filled and delete my one active listing (BR-06).
export default function MyListingPanel() {
  const [options, setOptions] = useState(null);
  const [mine, setMine] = useState(null);
  const [mode, setMode] = useState('view'); // view | edit | confirm-filled | confirm-delete
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => roomApi.mine().then(setMine).catch((e) => setError(e.message)), []);

  useEffect(() => {
    profileApi.options().then(setOptions).catch(() => setOptions(null));
    load();
  }, [load]);

  async function run(action, message) {
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(message);
      setMode('view');
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!mine || !options) return <Loading inline rows={1} />;
  const { active } = mine;

  return (
    <div className="admin-panel">
      <Notice>{notice}</Notice>
      {error && <p className="error">{error}</p>}

      {!active && (
        <section className="card section-card">
          <h2>List a room</h2>
          <p className="hint">You can have one active listing. Students who send a roommate request will appear in Connections → Requests.</p>
          <ListingForm options={options} submitLabel="Publish listing" onSubmit={(l) => run(() => roomApi.create(l), 'Your listing is live.')} />
        </section>
      )}

      {active && mode === 'edit' && (
        <section className="card section-card">
          <h2>Edit listing</h2>
          <ListingForm
            options={options}
            initial={{ ...active, rentShare: String(active.rentShare), placesAvailable: String(active.placesAvailable) }}
            submitLabel="Save changes"
            onSubmit={(l) => run(() => roomApi.update(active.id, l), 'Listing updated.')}
            onCancel={() => setMode('view')}
          />
        </section>
      )}

      {active && mode !== 'edit' && (
        <ListingCard listing={active}>
          {mode === 'view' && (
            <div className="row-actions">
              <button type="button" className="secondary" onClick={() => setMode('edit')}>
                Edit
              </button>
              <button type="button" onClick={() => setMode('confirm-filled')}>
                Mark as filled
              </button>
              <button type="button" className="danger" onClick={() => setMode('confirm-delete')}>
                Delete
              </button>
            </div>
          )}
          {mode !== 'view' && (
            <div className="confirm">
              <p>
                {mode === 'confirm-filled'
                  ? 'Mark this listing as filled? It will be hidden and pending requests from it will be cancelled (the students are told).'
                  : 'Delete this listing? Pending requests from it will be cancelled (the students are told).'}
              </p>
              <div className="row-actions">
                <button
                  type="button"
                  className={mode === 'confirm-delete' ? 'danger' : ''}
                  onClick={() =>
                    mode === 'confirm-filled'
                      ? run(() => roomApi.markFilled(active.id), 'Listing marked as filled.')
                      : run(() => roomApi.remove(active.id), 'Listing deleted.')
                  }
                >
                  {mode === 'confirm-filled' ? 'Mark as filled' : 'Delete listing'}
                </button>
                <button type="button" className="secondary" onClick={() => setMode('view')}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </ListingCard>
      )}

      {mine.filled.length > 0 && (
        <>
          <h2 className="admin-heading">Filled listings</h2>
          {mine.filled.map((l) => (
            <p key={l.id} className="muted">
              {l.location} · PKR {l.rentShare.toLocaleString()} · move-in {formatDate(l.moveInDate)} — filled
            </p>
          ))}
        </>
      )}
    </div>
  );
}
