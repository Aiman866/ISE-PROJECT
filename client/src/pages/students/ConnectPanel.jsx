import { useCallback, useEffect, useState } from 'react';

import { connectionApi } from '../../api/client.js';
import { CATEGORY_LABELS, CATEGORY_ORDER } from '../../components/categories.js';
import Icon from '../../components/Icon.jsx';
import Notice from '../../components/Notice.jsx';

// Connect / accept / reject / withdraw for one other student (FR-04). The server decides
// everything; after any change the parent reloads the profile (contact may now be visible).
export default function ConnectPanel({ userId, onChange }) {
  const [rel, setRel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => connectionApi.with(userId).then(setRel).catch((err) => setError(err.message)), [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action, success) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(success);
      await load();
      onChange?.();
    } catch (err) {
      setError(err.message);
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!rel) return null;

  const pendingByCategory = Object.fromEntries(rel.pending.map((p) => [p.category, p]));
  const available = CATEGORY_ORDER.filter((c) => !rel.categories.includes(c) && !pendingByCategory[c]);

  return (
    <section className="card section-card connect-panel">
      <div className="section-head">
        <span className="section-icon">
          <Icon name="users" />
        </span>
        <div>
          <h2>Connect</h2>
          <p className="hint">Contact details are shared only after you both accept.</p>
        </div>
      </div>

      {rel.categories.length > 0 && (
        <div className="badges">
          {rel.categories.map((c) => (
            <span key={c} className="badge success category-badge">
              <Icon name="check" size={14} /> Connected · {CATEGORY_LABELS[c]}
              <button
                type="button"
                className="ghost danger-text"
                disabled={busy}
                title={`Remove as ${CATEGORY_LABELS[c].toLowerCase()}`}
                onClick={() => run(() => connectionApi.remove(userId, c), `Removed as ${CATEGORY_LABELS[c].toLowerCase()}.`)}
              >
                Remove
              </button>
            </span>
          ))}
        </div>
      )}

      {rel.pending.map((p) => (
        <div key={p.id} className="request-row">
          <span>
            {p.direction === 'incoming'
              ? `Wants to connect with you as ${CATEGORY_LABELS[p.category].toLowerCase()}.`
              : `${CATEGORY_LABELS[p.category]} request sent — waiting for a reply.`}
          </span>
          <div className="row-actions">
            {p.direction === 'incoming' ? (
              <>
                <button type="button" disabled={busy} onClick={() => run(() => connectionApi.accept(p.id), 'Connected. Contact details are now visible.')}>
                  Accept
                </button>
                <button type="button" className="secondary" disabled={busy} onClick={() => run(() => connectionApi.reject(p.id), 'Request declined.')}>
                  Reject
                </button>
              </>
            ) : (
              <button type="button" className="secondary" disabled={busy} onClick={() => run(() => connectionApi.withdraw(p.id), 'Request withdrawn.')}>
                Withdraw
              </button>
            )}
          </div>
        </div>
      ))}

      {available.length > 0 && (
        <div className="row-actions">
          {available.map((c) => (
            <button
              key={c}
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => run(() => connectionApi.send(userId, c), `${CATEGORY_LABELS[c]} request sent.`)}
            >
              Connect as {CATEGORY_LABELS[c].toLowerCase()}
            </button>
          ))}
        </div>
      )}

      <Notice>{message}</Notice>
      {error && <p className="error">{error}</p>}
    </section>
  );
}
