import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { safetyApi } from '../../api/client.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { ErrorMessage, FormField } from '../../components/FormField.jsx';
import Icon from '../../components/Icon.jsx';

// FR-02 / BR-12: delete my account. Password re-entry confirms the irreversible action.
export default function DeleteAccountCard() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirm(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await safetyApi.deleteMyAccount(password);
      setUser(null);
      navigate('/login', { replace: true, state: { notice: 'Your account was deleted.' } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="card section-card danger-zone">
      <div className="section-head">
        <span className="section-icon">
          <Icon name="trash" />
        </span>
        <div>
          <h2>Delete account</h2>
          <p className="hint">Permanently removes your profile, connections, requests, room listing and upcoming rides.</p>
        </div>
      </div>

      {!open ? (
        <div className="row-actions">
          <button type="button" className="danger" onClick={() => setOpen(true)}>
            Delete my account…
          </button>
        </div>
      ) : (
        <form onSubmit={confirm} noValidate className="confirm">
          <p>
            <strong>This cannot be undone.</strong> Shared expenses you were part of stay, shown as “Deleted student”. Rides that
            already happened stay in the other students’ history.
          </p>
          <FormField
            id="delete-password"
            label="Enter your password to confirm"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <ErrorMessage>{error}</ErrorMessage>
          <div className="row-actions">
            <button type="submit" className="danger" disabled={busy || !password}>
              {busy ? 'Deleting…' : 'Delete my account'}
            </button>
            <button type="button" className="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
