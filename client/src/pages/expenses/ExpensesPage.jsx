import { useCallback, useEffect, useState } from 'react';

import { connectionApi, expenseApi, studentsApi } from '../../api/client.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Icon from '../../components/Icon.jsx';
import { initialsOf } from '../../components/TopBar.jsx';
import Notice from '../../components/Notice.jsx';
import { PagedList } from '../../components/Pagination.jsx';
import ExpenseForm from './ExpenseForm.jsx';
import Loading from '../../components/Loading.jsx';

const pkr = (n) => `PKR ${Number(n).toLocaleString()}`;

// /expenses — record shared bills and see who owes what (FR-12, FR-13). A record only:
// no money moves through the platform.
// S27 (PRD D-29): who owes whom, per person, across all open bills. Numbers from the server.
function SettleUp({ people, names }) {
  const nameOf = (p) => (p.deleted ? 'Deleted student' : names[p.userId]?.name ?? 'Student');
  return (
    <section className="card settle-card">
      <h2>
        <Icon name="users" size={18} /> Settle up
      </h2>
      <ul>
        {people.map((p) => (
          <li key={p.userId ?? 'deleted'} className={p.net > 0 ? 'plus' : p.net < 0 ? 'minus' : ''}>
            <span className="avatar">{p.deleted ? '?' : initialsOf(nameOf(p))}</span>
            <div>
              <strong>{nameOf(p)}</strong>
              <small>
                {p.net > 0 && `owes you ${pkr(p.net)}`}
                {p.net < 0 && `you owe ${pkr(-p.net)}`}
                {p.net === 0 && 'even'} · {p.bills} bill{p.bills === 1 ? '' : 's'}
                {p.owesYou > 0 && p.youOwe > 0 && ` (${pkr(p.owesYou)} to you, ${pkr(p.youOwe)} from you)`}
              </small>
            </div>
            <span className="settle-amount">
              {p.net > 0 ? '+' : p.net < 0 ? '−' : ''}
              {pkr(Math.abs(p.net))}
            </span>
          </li>
        ))}
      </ul>
      <p className="muted settle-note">Pay each other outside the platform; the payer then marks the share paid.</p>
    </section>
  );
}

export default function ExpensesPage() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState(null);
  const [connections, setConnections] = useState([]);
  const [people, setPeople] = useState({});
  const [settle, setSettle] = useState(null); // S27: per-person summary from the server
  const [mode, setMode] = useState(null); // null | 'new' | expense id being edited
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [{ expenses: list }, { connections: conns }, summary] = await Promise.all([
        expenseApi.list(),
        connectionApi.list(),
        expenseApi.settleUp(),
      ]);
      const ids = [...new Set([...conns.map((c) => c.userId), ...list.flatMap((e) => e.shares.map((s) => s.userId).filter(Boolean))])].filter(
        (id) => id !== user.id,
      );
      const { profiles } = await studentsApi.getMany(ids.slice(0, 50));
      setPeople(Object.fromEntries(profiles.map((p) => [p.userId, p])));
      setConnections(conns);
      setExpenses(list);
      setSettle(summary);
    } catch (err) {
      setError(err.message);
    }
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action, message) {
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(message);
      setMode(null);
      setConfirmDelete(null);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      await load();
    }
  }

  // Form saves: errors are shown inside the form (it catches them), not on the page.
  async function save(action, message) {
    await action();
    setError('');
    setNotice(message);
    setMode(null);
    await load();
  }

  const nameOf = (share) => {
    if (share.deleted) return 'Deleted student';
    if (share.userId === user.id) return 'You';
    return people[share.userId]?.name ?? 'Student';
  };
  const payerName = (e) => (e.payerDeleted ? 'Deleted student' : e.isPayer ? 'You' : people[e.payerId]?.name ?? 'Student');

  const toInitial = (e) => ({
    title: e.title,
    total: String(e.total),
    date: e.date,
    splitType: e.splitType,
    participantIds: e.shares.filter((s) => !s.isPayer && s.userId).map((s) => s.userId),
    amounts: Object.fromEntries(e.shares.filter((s) => s.userId).map((s) => [s.userId, String(s.amount)])),
  });

  const youOweTotal = settle?.youOwe ?? 0; // totals come from the server (S27)
  const owedToYou = settle?.owedToYou ?? 0;

  return (
    <main className="page">
      <div className="page-title">
        <h1>Shared expenses</h1>
        <p className="muted">Split bills with your connections and see who owes what. Payments happen outside the platform.</p>
      </div>

      {expenses && (
        <div className="readiness">
          <div className="card ready-card">
            <span className="icon-circle">
              <Icon name="wallet" size={18} />
            </span>
            <div>
              You owe
              <small>{pkr(youOweTotal)}</small>
            </div>
          </div>
          <div className="card ready-card on">
            <span className="icon-circle">
              <Icon name="wallet" size={18} />
            </span>
            <div>
              Owed to you
              <small>{pkr(owedToYou)}</small>
            </div>
          </div>
          <div className="card ready-card">
            <span className="icon-circle">
              <Icon name="check" size={18} />
            </span>
            <div>
              Settled
              <small>{expenses.filter((e) => e.status === 'settled').length} expense(s)</small>
            </div>
          </div>
        </div>
      )}

      {settle?.people.length > 0 && <SettleUp people={settle.people} names={people} />}

      <Notice style={{ marginBottom: '1rem' }}>{notice}</Notice>
      {error && <p className="error" style={{ marginBottom: '1rem' }}>{error}</p>}

      {mode === 'new' ? (
        <section className="card section-card">
          <h2>Record a shared expense</h2>
          <ExpenseForm
            me={user.id}
            connections={connections}
            people={people}
            submitLabel="Save expense"
            onSubmit={(body) => save(() => expenseApi.create(body), 'Expense recorded. The others were notified.')}
            onCancel={() => setMode(null)}
          />
        </section>
      ) : (
        <div className="row-actions" style={{ marginBottom: '1rem' }}>
          <button type="button" onClick={() => setMode('new')}>
            Record an expense
          </button>
        </div>
      )}

      {!expenses && !error && <Loading inline rows={2} />}
      {expenses?.length === 0 && mode !== 'new' && (
        <section className="card empty-state">
          <p className="muted">No shared expenses yet.</p>
        </section>
      )}

      <div className="match-list">
        <PagedList items={expenses} label="expenses">
          {(e) =>
          mode === e.id ? (
            <section key={e.id} className="card section-card">
              <h2>Edit expense</h2>
              <ExpenseForm
                me={user.id}
                connections={connections}
                people={people}
                initial={toInitial(e)}
                submitLabel="Save changes"
                onSubmit={(body) => save(() => expenseApi.update(e.id, body), 'Expense updated.')}
                onCancel={() => setMode(null)}
              />
            </section>
          ) : (
            <article key={e.id} className="card expense-card">
              <div className="listing-main">
                <div>
                  <h2>{e.title}</h2>
                  <p className="meta muted">
                    {pkr(e.total)} · {e.date} · paid by {payerName(e)}
                  </p>
                </div>
                <span className={e.status === 'settled' ? 'badge success' : 'badge'}>{e.status === 'settled' ? 'Settled' : `${pkr(e.outstanding)} outstanding`}</span>
              </div>

              <div className="share-list">
                {e.shares.map((s, index) => (
                  <div key={s.userId ?? `deleted-${index}`} className="share-row">
                    <span>
                      {nameOf(s)}
                      {s.isPayer && <small className="muted"> · payer</small>}
                    </span>
                    <span className="share-amount">{pkr(s.amount)}</span>
                    {s.isPayer ? (
                      <span className="badge neutral">Paid the bill</span>
                    ) : s.paid ? (
                      <span className="badge success">Paid</span>
                    ) : e.isPayer && s.userId ? (
                      <button type="button" className="secondary small" onClick={() => run(() => expenseApi.markPaid(e.id, s.userId), 'Share marked as paid.').catch(() => {})}>
                        Mark paid
                      </button>
                    ) : (
                      <span className="badge">Owes {pkr(s.owes)}</span>
                    )}
                  </div>
                ))}
              </div>

              {e.canEdit &&
                (confirmDelete === e.id ? (
                  <div className="confirm">
                    <p>Delete this expense? Everyone in it loses the record.</p>
                    <div className="row-actions">
                      <button type="button" className="danger" onClick={() => run(() => expenseApi.remove(e.id), 'Expense deleted.').catch(() => {})}>
                        Delete
                      </button>
                      <button type="button" className="secondary" onClick={() => setConfirmDelete(null)}>
                        Keep
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="row-actions">
                    <button type="button" className="secondary" onClick={() => setMode(e.id)}>
                      Edit
                    </button>
                    <button type="button" className="danger" onClick={() => setConfirmDelete(e.id)}>
                      Delete
                    </button>
                  </div>
                ))}
              {e.isPayer && !e.canEdit && e.status === 'open' && <p className="hint">Editing is locked because a share is already paid.</p>}
            </article>
          )}
        </PagedList>
      </div>
    </main>
  );
}
