import { useEffect, useState } from 'react';

import { adminApi } from '../../api/client.js';
import Icon from '../../components/Icon.jsx';
import Pagination from '../../components/Pagination.jsx';
import Serial from '../../components/Serial.jsx';

const STATUS = {
  verified: { text: 'Verified', className: 'badge success' },
  unverified: { text: 'Not verified', className: 'badge neutral' },
  removed: { text: 'Removed', className: 'badge danger-badge' },
};

function Count({ value, label, tone }) {
  return (
    <span className={`mini-stat ${value && tone ? tone : ''}`}>
      <strong>{value}</strong> {label}
    </span>
  );
}

// HD-40: every student with their activity counts (no relationships, no contact details).
export default function StudentsPanel() {
  const [searchText, setSearchText] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(searchText.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    let cancelled = false;
    adminApi
      .students({ q, page })
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [q, page]);

  return (
    <div className="admin-panel">
      <label className="search-bar" htmlFor="student-search">
        <Icon name="search" size={18} />
        <input
          id="student-search"
          type="search"
          placeholder="Search students by name or email…"
          maxLength={60}
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </label>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading students…</p>}
      {data?.students.length === 0 && (
        <section className="card empty-state">
          <p className="muted">No students found.</p>
        </section>
      )}

      <div className="match-list">
        {data?.students.map((s, i) => (
          <article key={s.id} className="card student-row numbered">
            <Serial n={(data.page.number - 1) * data.page.size + i + 1} />
            <div className="student-head">
              <div>
                <h2>{s.name ?? <span className="muted">No profile yet</span>}</h2>
                <p className="meta muted">
                  {s.email} · {s.university} · joined {new Date(s.registeredAt).toLocaleDateString('en-PK', { dateStyle: 'medium' })}
                </p>
              </div>
              <span className={STATUS[s.status]?.className ?? 'badge'}>{STATUS[s.status]?.text ?? s.status}</span>
            </div>
            <div className="mini-stats">
              <Count value={s.connections.friend} label="friends" />
              <Count value={s.connections.studyPartner} label="study partners" />
              <Count value={s.connections.roommate} label="roommates" />
              <Count value={s.pendingRequests} label="requests waiting" />
              <Count value={s.activeListing ? 'Yes' : 'No'} label="active listing" />
              <Count value={s.ridesOffered} label="rides offered" />
              <Count value={s.seatsTaken} label="seats taken" />
              <Count value={s.noShows} label="no-shows" tone="warn" />
              <Count value={s.rating.average === null ? `${s.rating.count}` : `★ ${s.rating.average.toFixed(1)}`} label={s.rating.average === null ? 'ratings' : `(${s.rating.count})`} />
              <Count value={s.bills} label="bills" />
              <Count value={s.reportsAgainst} label="reports against" tone="warn" />
              <Count value={s.blocksMade} label="blocked others" />
            </div>
          </article>
        ))}
      </div>
      {data && <Pagination page={data.page.number} totalPages={data.page.totalPages} total={data.page.total} size={data.page.size} label="students" onChange={setPage} />}
    </div>
  );
}
