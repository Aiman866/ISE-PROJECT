import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { safetyApi } from '../../api/client.js';
import Icon from '../../components/Icon.jsx';
import Notice from '../../components/Notice.jsx';

const REASON_MIN = 10; // display hint only — the server enforces the real limits (D-03)
const REASON_MAX = 500;

// Report and block another student (FR-05). Reports are anonymous (BR-13); a block hides you
// from each other, cancels requests and removes your connection (BR-05). No browser dialogs:
// confirmations are inline.
export default function SafetyCard({ userId, name }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState(null); // null | 'report' | 'block'
  const [reason, setReason] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const firstName = name.split(' ')[0];

  function open(next) {
    setMode(next);
    setError('');
    setNotice('');
  }

  async function blockAndLeave() {
    await safetyApi.block(userId);
    navigate('/matches', { replace: true, state: { notice: `You blocked ${firstName}. You will no longer see each other.` } });
  }

  async function submitReport(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await safetyApi.report(userId, reason);
      if (alsoBlock) {
        await blockAndLeave();
        return;
      }
      setMode(null);
      setReason('');
      setNotice('Thank you. Your report was sent to the admin. It is anonymous.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmBlock() {
    setBusy(true);
    setError('');
    try {
      await blockAndLeave();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="card section-card safety-card">
      <div className="section-head">
        <span className="section-icon">
          <Icon name="shield" />
        </span>
        <div>
          <h2>Safety</h2>
          <p className="hint">Something wrong? Reports are anonymous — {firstName} is never told who reported.</p>
        </div>
      </div>

      {mode === null && (
        <div className="row-actions">
          <button type="button" className="secondary" onClick={() => open('report')}>
            Report
          </button>
          <button type="button" className="danger" onClick={() => open('block')}>
            Block
          </button>
        </div>
      )}

      {mode === 'report' && (
        <form onSubmit={submitReport} noValidate>
          <label className="field" htmlFor="reason">
            <span>What happened?</span>
            <textarea
              id="reason"
              rows={4}
              maxLength={REASON_MAX}
              value={reason}
              placeholder={`Describe the problem (${REASON_MIN}–${REASON_MAX} characters)`}
              onChange={(e) => setReason(e.target.value)}
            />
            <small className="muted">{reason.trim().length} / {REASON_MAX}</small>
          </label>
          <label className="check">
            <input type="checkbox" checked={alsoBlock} onChange={(e) => setAlsoBlock(e.target.checked)} />
            Also block {firstName}
          </label>
          <div className="row-actions">
            <button type="submit" disabled={busy}>
              {busy ? 'Sending…' : 'Send report'}
            </button>
            <button type="button" className="secondary" disabled={busy} onClick={() => open(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {mode === 'block' && (
        <div className="confirm">
          <p>
            <strong>Block {firstName}?</strong> You will stop seeing each other, pending requests are cancelled and your
            connection is removed. You can unblock them later from Connections → Blocked.
          </p>
          <div className="row-actions">
            <button type="button" className="danger" disabled={busy} onClick={confirmBlock}>
              {busy ? 'Blocking…' : `Block ${firstName}`}
            </button>
            <button type="button" className="secondary" disabled={busy} onClick={() => open(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <Notice>{notice}</Notice>
      {error && <p className="error">{error}</p>}
    </section>
  );
}
