import { useState } from 'react';

import { SegmentedControl } from '../../components/ChoiceInputs.jsx';
import { ErrorMessage, FormField } from '../../components/FormField.jsx';

const today = () => new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10); // Pakistan date

// Record or edit a Shared Expense (FR-12). The server checks connections, totals and splits.
export default function ExpenseForm({ me, connections, people, initial, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(
    initial ?? { title: '', total: '', date: today(), splitType: 'equal', participantIds: [], amounts: {} },
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));

  const toggle = (id) =>
    setForm((f) => ({
      ...f,
      participantIds: f.participantIds.includes(id) ? f.participantIds.filter((x) => x !== id) : [...f.participantIds, id],
    }));
  const setAmount = (id, value) => setForm((f) => ({ ...f, amounts: { ...f.amounts, [id]: value } }));

  const nameOf = (id) => (id === me ? 'You (payer)' : people[id]?.name ?? 'Student');
  const everyone = [me, ...form.participantIds];
  const customSum = everyone.reduce((s, id) => s + (Number(form.amounts[id]) || 0), 0);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit({
        title: form.title,
        total: Number(form.total),
        date: form.date,
        splitType: form.splitType,
        participantIds: form.participantIds,
        amounts: Object.fromEntries(everyone.map((id) => [id, Number(form.amounts[id]) || 0])),
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="two-columns">
        <FormField id="exp-title" label="What was it for?" placeholder="e.g. Electricity bill" value={form.title} onChange={(e) => set('title')(e.target.value)} />
        <FormField id="exp-total" label="Total (PKR)" type="number" inputMode="numeric" value={form.total} onChange={(e) => set('total')(e.target.value)} />
        <FormField id="exp-date" label="Date" type="date" value={form.date} onChange={(e) => set('date')(e.target.value)} />
      </div>

      <fieldset className="field">
        <legend>Split with (your connections)</legend>
        {connections.length === 0 && <p className="hint">You need at least one connection to split a bill.</p>}
        <div className="chips">
          {connections.map((c) => (
            <button
              key={c.userId}
              type="button"
              className={form.participantIds.includes(c.userId) ? 'chip chip-on' : 'chip'}
              aria-pressed={form.participantIds.includes(c.userId)}
              onClick={() => toggle(c.userId)}
            >
              {form.participantIds.includes(c.userId) ? `✓ ${nameOf(c.userId)}` : nameOf(c.userId)}
            </button>
          ))}
        </div>
      </fieldset>

      <SegmentedControl
        label="How to split"
        value={form.splitType}
        options={[
          { value: 'equal', label: 'Equally' },
          { value: 'custom', label: 'Custom amounts' },
        ]}
        onChange={set('splitType')}
      />

      {form.splitType === 'custom' && form.participantIds.length > 0 && (
        <div className="custom-split">
          {everyone.map((id) => (
            <FormField
              key={id}
              id={`amount-${id}`}
              label={nameOf(id)}
              type="number"
              inputMode="numeric"
              value={form.amounts[id] ?? ''}
              onChange={(e) => setAmount(id, e.target.value)}
            />
          ))}
          <p className={customSum === Number(form.total) ? 'hint' : 'hint warn'}>
            Adds up to PKR {customSum.toLocaleString()} of {Number(form.total || 0).toLocaleString()}
          </p>
        </div>
      )}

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
