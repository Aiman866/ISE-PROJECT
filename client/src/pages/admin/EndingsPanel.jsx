import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../api/client.js';
import { SegmentedControl } from '../../components/ChoiceInputs.jsx';
import { ErrorMessage, FormField } from '../../components/FormField.jsx';
import Notice from '../../components/Notice.jsx';
import Loading from '../../components/Loading.jsx';

const UNIVERSITIES = ['COMSATS', 'FAST', 'NUST']; // fixed in the PRD (BR-01); the server validates

// FR-15 / EC-26: manage which university email endings may register. Changes apply to the
// next registration; existing accounts are not affected.
export default function EndingsPanel() {
  const [endings, setEndings] = useState(null);
  const [form, setForm] = useState({ ending: '', university: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => adminApi.endings().then((d) => setEndings(d.endings)).catch((e) => setError(e.message)), []);

  useEffect(() => {
    load();
  }, [load]);

  async function add(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { ending } = await adminApi.addEnding(form.ending, form.university);
      setMessage(`Students with @${ending.ending} emails can now register (${ending.university}).`);
      setForm({ ending: '', university: null });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(ending) {
    setError('');
    setMessage('');
    try {
      await adminApi.removeEnding(ending);
      setMessage(`@${ending} removed. Existing accounts are not affected.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="admin-panel">
      <section className="card section-card">
        <h2>Add an email ending</h2>
        <form onSubmit={add} noValidate>
          <FormField
            id="ending"
            label="Domain"
            placeholder="e.g. isb.nu.edu.pk"
            value={form.ending}
            onChange={(e) => setForm({ ...form, ending: e.target.value })}
          />
          <SegmentedControl
            label="University"
            value={form.university}
            options={UNIVERSITIES.map((u) => ({ value: u, label: u }))}
            onChange={(university) => setForm({ ...form, university })}
          />
          <ErrorMessage>{error}</ErrorMessage>
          <Notice>{message}</Notice>
          <div className="row-actions">
            <button type="submit" disabled={busy}>
              {busy ? 'Adding…' : 'Add ending'}
            </button>
          </div>
        </form>
      </section>

      <h2 className="admin-heading">Allowed endings ({endings?.length ?? 0})</h2>
      {!endings && <Loading inline rows={2} />}
      <div className="ending-list">
        {endings?.map((e) => (
          <div key={e.ending} className="card ending-row">
            <span>
              <strong>@{e.ending}</strong> <span className="badge neutral">{e.university}</span>
            </span>
            <button type="button" className="ghost" onClick={() => remove(e.ending)}>
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
