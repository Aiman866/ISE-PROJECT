import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { connectionApi, safetyApi, studentsApi } from '../../api/client.js';
import { CATEGORY_LABELS } from '../../components/categories.js';
import Icon from '../../components/Icon.jsx';
import Notice from '../../components/Notice.jsx';
import { PagedList } from '../../components/Pagination.jsx';
import Serial from '../../components/Serial.jsx';
import { initialsOf } from '../../components/TopBar.jsx';
import { whatsappIntroLink } from '../../utils/whatsapp.js';
import Loading from '../../components/Loading.jsx';

const TABS = [
  { value: 'connections', label: 'Connections' },
  { value: 'requests', label: 'Requests' },
  { value: 'sent', label: 'Sent' },
  { value: 'blocked', label: 'Blocked' },
];

function PersonRow({ person, children, footer, serial }) {
  if (!person) return null;
  return (
    <article className="card person-card numbered">
      <Serial n={serial} />
      <span className="avatar medium">
        {person.photoUrl ? <img src={person.photoUrl} alt="" /> : initialsOf(person.name)}
      </span>
      <div className="who">
        <h2>{person.userId && !person.blocked ? <Link to={`/students/${person.userId}`}>{person.name}</Link> : person.name}</h2>
        {person.degree ? (
          <p className="meta">
            {person.university} · {person.degree} · Semester {person.semester}
          </p>
        ) : (
          person.university && <p className="meta">{person.university}</p>
        )}
        {children}
      </div>
      {footer && <div className="person-actions">{footer}</div>}
    </article>
  );
}

function Empty({ text, action = true }) {
  return (
    <section className="card empty-state">
      <span className="section-icon">
        <Icon name="users" />
      </span>
      <p className="muted">{text}</p>
      {action && (
        <Link to="/matches" className="button secondary">
          Find matches
        </Link>
      )}
    </section>
  );
}

// Inline two-step confirmation (no browser dialogs).
function ConfirmButton({ label, confirmLabel, question, busy, onConfirm, tone = 'danger' }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className={tone === 'danger' ? 'ghost danger-text' : 'secondary'} disabled={busy} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <span className="inline-confirm">
      <span>{question}</span>
      <button type="button" className={tone === 'danger' ? 'danger' : ''} disabled={busy} onClick={onConfirm}>
        {confirmLabel}
      </button>
      <button type="button" className="secondary" disabled={busy} onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}

// /connections — Connections (contact + WhatsApp + remove), Requests, Sent, Blocked (FR-04, D-20, D-21).
export default function ConnectionsPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'connections';
  const [data, setData] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const [{ connections }, { incoming, outgoing }, { blocked }] = await Promise.all([
        connectionApi.list(),
        connectionApi.requests(),
        safetyApi.blocked(),
      ]);
      const ids = [...new Set([...connections, ...incoming, ...outgoing].map((x) => x.userId))];
      const { profiles } = await studentsApi.getMany(ids);
      const people = Object.fromEntries(profiles.map((p) => [p.userId, p]));
      setData({ connections, incoming, outgoing, blocked, people });
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id, action, success) {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await action();
      if (success) setNotice(success);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
      await load();
    }
  }

  const counts = data && {
    connections: data.connections.length,
    requests: data.incoming.length,
    sent: data.outgoing.length,
    blocked: data.blocked.length,
  };

  return (
    <main className="page">
      <div className="page-title">
        <h1>Connections</h1>
        <p className="muted">People you are connected with, requests waiting for a reply, and students you blocked.</p>
      </div>

      <div className="segmented" role="tablist" style={{ marginBottom: '1rem' }}>
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            className={`segment ${tab === t.value ? 'segment-on' : ''}`}
            onClick={() => {
              setNotice('');
              setParams({ tab: t.value }, { replace: true });
            }}
          >
            {t.label}
            {counts && counts[t.value] > 0 && <span className="count">{counts[t.value]}</span>}
          </button>
        ))}
      </div>

      <Notice style={{ marginBottom: '1rem' }}>{notice}</Notice>
      {error && <p className="error" style={{ marginBottom: '1rem' }}>{error}</p>}
      {!data && !error && <Loading inline rows={2} />}

      {data && tab === 'connections' && (
        <div className="match-list">
          {data.connections.length === 0 && <Empty text="No connections yet. Send a request from someone's profile." />}
          <PagedList items={data.connections} label="connections">
            {(c, serial) => {
            const person = data.people[c.userId];
            return (
              <PersonRow
                key={c.userId}
                serial={serial}
                person={person}
                footer={
                  person?.contactNumber && (
                    <>
                      <span className="contact">
                        <Icon name="phone" size={16} /> {person.contactNumber}
                      </span>
                      <a
                        className="button secondary"
                        href={whatsappIntroLink(person.contactNumber, person.name, c.categories)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        WhatsApp
                      </a>
                    </>
                  )
                }
              >
                <div className="badges">
                  {c.categories.map((cat) => (
                    <span key={cat} className="badge success category-badge">
                      <Icon name="check" size={14} /> {CATEGORY_LABELS[cat]}
                      <ConfirmButton
                        label="Remove"
                        confirmLabel="Remove"
                        question={`Remove ${CATEGORY_LABELS[cat].toLowerCase()}?`}
                        busy={busyId === `${c.userId}:${cat}`}
                        onConfirm={() =>
                          act(
                            `${c.userId}:${cat}`,
                            () => connectionApi.remove(c.userId, cat),
                            `Removed ${person?.name ?? 'this student'} as ${CATEGORY_LABELS[cat].toLowerCase()}.`,
                          )
                        }
                      />
                    </span>
                  ))}
                </div>
              </PersonRow>
            );
          }}
          </PagedList>
        </div>
      )}

      {data && tab === 'requests' && (
        <div className="match-list">
          {data.incoming.length === 0 && <Empty text="No requests waiting for you." />}
          <PagedList items={data.incoming} label="requests">
            {(r, serial) => (
            <PersonRow
              key={r.id}
              serial={serial}
              person={data.people[r.userId]}
              footer={
                <>
                  <button type="button" disabled={busyId === r.id} onClick={() => act(r.id, () => connectionApi.accept(r.id))}>
                    Accept
                  </button>
                  <button type="button" className="secondary" disabled={busyId === r.id} onClick={() => act(r.id, () => connectionApi.reject(r.id))}>
                    Reject
                  </button>
                </>
              }
            >
              <span className="badge">Wants to connect as {CATEGORY_LABELS[r.category].toLowerCase()}</span>
            </PersonRow>
          )}
          </PagedList>
        </div>
      )}

      {data && tab === 'sent' && (
        <div className="match-list">
          {data.outgoing.length === 0 && <Empty text="You have no pending requests." />}
          <PagedList items={data.outgoing} label="sent requests">
            {(r, serial) => (
            <PersonRow
              key={r.id}
              serial={serial}
              person={data.people[r.userId]}
              footer={
                <button type="button" className="secondary" disabled={busyId === r.id} onClick={() => act(r.id, () => connectionApi.withdraw(r.id))}>
                  Withdraw
                </button>
              }
            >
              <span className="badge">{CATEGORY_LABELS[r.category]} request · waiting</span>
            </PersonRow>
          )}
          </PagedList>
        </div>
      )}

      {data && tab === 'blocked' && (
        <div className="match-list">
          {data.blocked.length === 0 && <Empty text="You have not blocked anyone." action={false} />}
          <PagedList items={data.blocked} label="blocked students">
            {(b, serial) => (
            <PersonRow
              key={b.userId}
              serial={serial}
              person={{ ...b, blocked: true }}
              footer={
                <ConfirmButton
                  tone="neutral"
                  label="Unblock"
                  confirmLabel="Unblock"
                  question="You will see each other again. Your old connection is not restored."
                  busy={busyId === b.userId}
                  onConfirm={() => act(b.userId, () => safetyApi.unblock(b.userId), `${b.name} was unblocked.`)}
                />
              }
            >
              <span className="badge">Blocked {new Date(b.blockedAt).toLocaleDateString('en-PK', { dateStyle: 'medium' })}</span>
            </PersonRow>
          )}
          </PagedList>
        </div>
      )}
    </main>
  );
}
