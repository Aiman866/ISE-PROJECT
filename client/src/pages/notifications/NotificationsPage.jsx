import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { notificationApi } from '../../api/client.js';
import Icon from '../../components/Icon.jsx';
import { PagedList } from '../../components/Pagination.jsx';
import { useNotifications } from '../../notifications/NotificationsContext.jsx';
import Loading from '../../components/Loading.jsx';

function timeAgo(date) {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

// /notifications — pull model (FR-14): loaded when opened. "Clear all" removes only the
// notifications shown on this page (EC-24).
export default function NotificationsPage() {
  const { refresh } = useNotifications();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    notificationApi
      .list()
      .then(({ notifications }) => setItems(notifications))
      .catch((err) => setError(err.message));
  }, []);

  async function clearAll() {
    try {
      await notificationApi.clear(items.map((n) => n.id));
      setItems([]);
      refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="page">
      <div className="page-title toolbar">
        <div>
          <h1>Notifications</h1>
          <p className="muted">Requests, replies and updates that affect you.</p>
        </div>
        {items?.length > 0 && (
          <button type="button" className="secondary" onClick={clearAll}>
            Clear all
          </button>
        )}
      </div>

      {error && <p className="error">{error}</p>}
      {!items && !error && <Loading inline rows={3} />}

      {items?.length === 0 && (
        <section className="card empty-state">
          <span className="section-icon">
            <Icon name="bell" />
          </span>
          <p className="muted">You are all caught up.</p>
        </section>
      )}

      {items?.length > 0 && (
        <div className="match-list">
          <PagedList items={items} label="notifications">
            {(n) => (
            <article key={n.id} className="card notification">
              <span className="section-icon">
                <Icon name="bell" size={18} />
              </span>
              <div>
                <p>{n.text}</p>
                <small className="muted">{timeAgo(n.createdAt)}</small>
              </div>
              {n.link && (
                <Link to={n.link} className="button secondary">
                  Open
                </Link>
              )}
            </article>
          )}
          </PagedList>
        </div>
      )}
    </main>
  );
}
