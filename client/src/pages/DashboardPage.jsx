import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { connectionApi, expenseApi, matchApi, profileApi, rideApi } from '../api/client.js';
import { CATEGORY_LABELS } from '../components/categories.js';
import Icon from '../components/Icon.jsx';
import ProfileStrength from '../components/ProfileStrength.jsx';
import { initialsOf } from '../components/TopBar.jsx';
import { useNotifications } from '../notifications/NotificationsContext.jsx';
import Loading from '../components/Loading.jsx';

// S28 (PRD D-30): the student's home. It only puts together what existing endpoints already
// return (no new server module, no rule here): each block loads on its own and simply hides if
// its data is not available.
const pkr = (n) => `PKR ${Number(n).toLocaleString()}`;
const whenText = (iso) =>
  new Date(iso).toLocaleString('en-PK', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function settle(promise) {
  return promise.then((value) => ({ value })).catch((error) => ({ error }));
}

function Block({ icon, title, to, linkText, children }) {
  return (
    <section className="card dash-block">
      <header>
        <h2>
          <span className="feature-icon small">
            <Icon name={icon} size={16} />
          </span>
          {title}
        </h2>
        {to && (
          <Link to={to} className="dash-link">
            {linkText} →
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

export default function DashboardPage() {
  const { count } = useNotifications();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([
      settle(profileApi.getMine()),
      settle(connectionApi.requests()),
      settle(rideApi.mine()),
      settle(expenseApi.settleUp()),
      settle(matchApi.find({ category: 'friend' })),
    ]).then(([profile, requests, rides, money, matches]) => setData({ profile, requests, rides, money, matches }));
  }, []);

  if (!data) return <Loading rows={4} />;

  const profile = data.profile.value?.profile;
  if (!profile) {
    return (
      <main className="page">
        <section className="card empty-state">
          <span className="section-icon">
            <Icon name="user" />
          </span>
          <h2>Welcome! Start with your profile</h2>
          <p className="muted">It takes about two minutes and unlocks matches, rooms and rides.</p>
          <Link to="/profile" className="button">
            Create my profile
          </Link>
        </section>
      </main>
    );
  }

  const incoming = data.requests.value?.incoming ?? [];
  // "Departed" is decided by the server's clock (`departed` flag), never by the browser (AGENTS §13).
  const upcomingSeats = (data.rides.value?.seats ?? [])
    .filter((s) => s.status === 'accepted' && s.ride && !s.ride.departed)
    .map((s) => ({ ...s.ride, role: 'Rider' }));
  const upcomingOffers = (data.rides.value?.offers ?? [])
    .filter((o) => o.status === 'active' && !o.departed)
    .map((o) => ({ ...o, role: 'Driver' }));
  const nextRide = [...upcomingSeats, ...upcomingOffers].sort((a, b) => new Date(a.departureAt) - new Date(b.departureAt))[0];
  const money = data.money.value;
  const matches = data.matches.value?.results?.slice(0, 3) ?? [];

  return (
    <main className="page dashboard">
      <div className="page-title">
        <h1>Hi, {profile.name.split(' ')[0]}</h1>
        <p className="muted">Here is what is happening for you today.</p>
      </div>

      <div className="dash-stats">
        <Link to="/connections" className="dash-stat">
          <strong>{incoming.length}</strong>
          <span>request{incoming.length === 1 ? '' : 's'} waiting</span>
        </Link>
        <Link to="/notifications" className="dash-stat">
          <strong>{count}</strong>
          <span>new notification{count === 1 ? '' : 's'}</span>
        </Link>
        <Link to="/expenses" className="dash-stat">
          <strong>{money ? pkr(money.owedToYou) : '—'}</strong>
          <span>owed to you</span>
        </Link>
        <Link to="/expenses" className="dash-stat">
          <strong>{money ? pkr(money.youOwe) : '—'}</strong>
          <span>you owe</span>
        </Link>
      </div>

      <div className="dash-grid">
        <ProfileStrength strength={profile.strength} compact />

        <Block icon="users" title="Top friend matches" to="/matches" linkText="All matches">
          {matches.length === 0 ? (
            <p className="muted">{data.matches.error ? data.matches.error.message : 'No matches yet — check back soon.'}</p>
          ) : (
            <ul className="dash-list">
              {matches.map((m) => (
                <li key={m.userId}>
                  <span className="avatar">{m.photoUrl ? <img src={m.photoUrl} alt="" /> : initialsOf(m.name)}</span>
                  <Link to={`/students/${m.userId}`}>
                    <strong>{m.name}</strong>
                    <small>
                      {m.university} · Semester {m.semester}
                    </small>
                  </Link>
                  <span className="dash-score">{m.score}%</span>
                </li>
              ))}
            </ul>
          )}
        </Block>

        <Block icon="car" title="Next ride" to="/rides" linkText="Rides">
          {nextRide ? (
            <div className="dash-ride">
              <strong>
                {nextRide.from} → {nextRide.to}
              </strong>
              <span className="muted">
                {whenText(nextRide.departureAt)} · you are the {nextRide.role.toLowerCase()}
              </span>
            </div>
          ) : (
            <p className="muted">No upcoming rides. Offer one or find a seat.</p>
          )}
        </Block>

        <Block icon="bell" title="Requests waiting for you" to="/connections" linkText="Connections">
          {incoming.length === 0 ? (
            <p className="muted">Nothing waiting. Send a request from your matches.</p>
          ) : (
            <ul className="dash-list">
              {incoming.slice(0, 3).map((r) => (
                <li key={r.id}>
                  <span className="avatar">
                    <Icon name="user" size={16} />
                  </span>
                  <span>
                    <strong>{CATEGORY_LABELS[r.category]} request</strong>
                    <small>{new Date(r.createdAt).toLocaleDateString('en-PK')}</small>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Block>
      </div>
    </main>
  );
}
