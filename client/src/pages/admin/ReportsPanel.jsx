import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../api/client.js';
import Icon from '../../components/Icon.jsx';
import Notice from '../../components/Notice.jsx';
import { PagedList } from '../../components/Pagination.jsx';

const STATUS_LABELS = { open: 'Open', dismissed: 'Dismissed', actioned: 'Account removed', closed: 'Closed' };

function formatDate(value) {
  return new Date(value).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });
}

// FR-15: review reports — dismiss, or remove the reported account (inline confirmation).
export default function ReportsPanel() {
  const [reports, setReports] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => adminApi.reports().then((d) => setReports(d.reports)).catch((e) => setError(e.message)), []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id, action, success) {
    setBusyId(id);
    setError('');
    setMessage('');
    try {
      const result = await action();
      setMessage(typeof success === 'function' ? success(result) : success);
      setConfirmId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
      load();
    }
  }

  if (!reports && !error) return <p className="muted">Loading reports…</p>;

  const open = reports?.filter((r) => r.status === 'open') ?? [];
  const reviewed = reports?.filter((r) => r.status !== 'open') ?? [];

  return (
    <div className="admin-panel">
      <Notice>{message}</Notice>
      {error && <p className="error">{error}</p>}

      <h2 className="admin-heading">Open reports ({open.length})</h2>
      {open.length === 0 && <p className="muted">No reports waiting for review.</p>}
      <div className="match-list">
        <PagedList items={open} label="open reports">
          {(r) => (
          <article key={r.id} className="card report-card">
            <div className="report-meta">
              <span className="badge">{STATUS_LABELS[r.status]}</span>
              <small className="muted">{formatDate(r.createdAt)}</small>
            </div>
            <blockquote>{r.reason}</blockquote>
            <dl className="detail-list">
              <div className="row">
                <dt>Reported</dt>
                <dd>{r.reported.email ?? 'Deleted account'}</dd>
              </div>
              <div className="row">
                <dt>Reporter</dt>
                <dd>{r.reporter.email ?? 'Deleted account'}</dd>
              </div>
            </dl>

            {confirmId === r.id ? (
              <div className="confirm">
                <p>
                  <strong>Remove {r.reported.email}?</strong> They can no longer sign in, their profile, connections and
                  requests are deleted, they are emailed, and this email can never register again.
                </p>
                <div className="row-actions">
                  <button
                    type="button"
                    className="danger"
                    disabled={busyId === r.id}
                    onClick={() =>
                      act(r.id, () => adminApi.removeAccount(r.id), (res) =>
                        res.emailSent ? 'Account removed and the student was emailed.' : 'Account removed. The email could not be sent (logged).',
                      )
                    }
                  >
                    {busyId === r.id ? 'Removing…' : 'Remove account'}
                  </button>
                  <button type="button" className="secondary" disabled={busyId === r.id} onClick={() => setConfirmId(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="row-actions">
                <button type="button" className="secondary" disabled={busyId === r.id} onClick={() => act(r.id, () => adminApi.dismiss(r.id), 'Report dismissed. The reporter was told it was reviewed.')}>
                  Dismiss
                </button>
                <button type="button" className="danger" disabled={busyId === r.id} onClick={() => setConfirmId(r.id)}>
                  Remove account…
                </button>
              </div>
            )}
          </article>
        )}
        </PagedList>
      </div>

      {reviewed.length > 0 && (
        <>
          <h2 className="admin-heading">Reviewed ({reviewed.length})</h2>
          <div className="match-list">
            <PagedList items={reviewed} label="reviewed reports">
              {(r) => (
              <article key={r.id} className="card report-card reviewed">
                <div className="report-meta">
                  <span className={r.status === 'actioned' ? 'badge danger-badge' : 'badge'}>{STATUS_LABELS[r.status]}</span>
                  <small className="muted">{r.reviewedAt ? `Reviewed ${formatDate(r.reviewedAt)}` : ''}</small>
                </div>
                <p className="muted">
                  <Icon name="user" size={14} /> {r.reported.email ?? 'Deleted account'} — “{r.reason}”
                </p>
              </article>
            )}
            </PagedList>
          </div>
        </>
      )}
    </div>
  );
}
