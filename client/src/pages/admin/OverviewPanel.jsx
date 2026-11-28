import { useEffect, useState } from 'react';

import { adminApi } from '../../api/client.js';
import { BarList, ColumnChart } from '../../components/Charts.jsx';
import Icon from '../../components/Icon.jsx';

const pkr = (n) => `PKR ${Number(n).toLocaleString()}`;

function Stat({ value, label, tone }) {
  return (
    <div className={`stat ${tone ?? ''}`}>
      <strong>{typeof value === 'number' ? value.toLocaleString() : value}</strong>
      <span>{label}</span>
    </div>
  );
}

function Section({ icon, title, children }) {
  return (
    <section className="card overview-section">
      <h2>
        <span className="section-icon">
          <Icon name={icon} size={18} />
        </span>
        {title}
      </h2>
      <div className="stat-grid">{children}</div>
    </section>
  );
}

// HD-40: platform totals for the admin. Every number is counted on the server by the module
// that owns the data; no relationships between named students are shown.
export default function OverviewPanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .overview()
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (!data) return <p className={error ? 'error' : 'muted'}>{error || 'Loading overview…'}</p>;
  const { students, connections, requests, blocks, reports, rooms, rides, expenses, signups } = data;

  return (
    <div className="overview">
      <div className="overview-hero">
        <Stat value={students.verified} label="Verified students" tone="hero" />
        <Stat value={connections.total} label="Connections" tone="hero" />
        <Stat value={rides.departed + rides.upcoming} label="Rides offered" tone="hero" />
        <Stat value={reports.open} label="Open reports" tone={reports.open > 0 ? 'hero warn' : 'hero'} />
      </div>

      {/* S30: charts (counts only, HD-40) */}
      <div className="chart-grid">
        {signups && <ColumnChart title="New student accounts, last 14 days" points={signups} />}
        <BarList
          title="Verified students by university"
          items={Object.entries(students.byUniversity).map(([label, value]) => ({ label, value }))}
        />
        <BarList
          title="Connections by type"
          items={[
            { label: 'Friends', value: connections.friend },
            { label: 'Study partners', value: connections.studyPartner },
            { label: 'Roommates', value: connections.roommate },
          ]}
        />
        <BarList
          title="Ride seat outcomes"
          items={[
            { label: 'Completed', value: rides.outcomes.completed },
            { label: 'Not completed', value: rides.outcomes.notCompleted },
            { label: 'No-shows', value: rides.outcomes.noShow },
          ]}
        />
      </div>

      <Section icon="users" title="Students">
        <Stat value={students.total} label="Accounts" />
        <Stat value={students.verified} label="Verified" />
        <Stat value={students.unverified} label="Not verified yet" />
        <Stat value={students.removed} label="Removed by admin" tone={students.removed ? 'warn' : ''} />
        <Stat value={students.withProfile} label="With a profile" />
        {Object.entries(students.byUniversity).map(([uni, n]) => (
          <Stat key={uni} value={n} label={uni} />
        ))}
      </Section>

      <Section icon="check" title="Connections">
        <Stat value={connections.friend} label="Friends" />
        <Stat value={connections.studyPartner} label="Study partners" />
        <Stat value={connections.roommate} label="Roommates" />
        <Stat value={requests.friend + requests.studyPartner + requests.roommate} label="Requests waiting" />
        <Stat value={blocks} label="Blocks" tone={blocks ? 'warn' : ''} />
      </Section>

      <Section icon="home" title="Room listings">
        <Stat value={rooms.active} label="Active" />
        <Stat value={rooms.filled} label="Filled" />
      </Section>

      <Section icon="car" title="Rides">
        <Stat value={rides.upcoming} label="Upcoming" />
        <Stat value={rides.departed} label="Departed" />
        <Stat value={rides.cancelled} label="Cancelled" />
        <Stat value={rides.seats.accepted} label="Seats accepted" />
        <Stat value={rides.seats.pending} label="Seat requests waiting" />
        <Stat value={rides.outcomes.completed} label="Completed" tone="good" />
        <Stat value={rides.outcomes.noShow} label="No-shows" tone={rides.outcomes.noShow ? 'warn' : ''} />
        <Stat value={rides.outcomes.notCompleted} label="Not completed" />
        <Stat value={rides.openDisputes} label="Open disputes" tone={rides.openDisputes ? 'warn' : ''} />
        <Stat value={rides.ratings.count} label="Ratings" />
        <Stat value={rides.ratings.average === null ? '—' : `★ ${rides.ratings.average.toFixed(1)}`} label="Average rating" />
      </Section>

      <Section icon="wallet" title="Shared bills">
        <Stat value={expenses.count} label="Bills recorded" />
        <Stat value={expenses.open} label="Open" />
        <Stat value={expenses.settled} label="Settled" tone="good" />
        <Stat value={pkr(expenses.totalPkr)} label="Recorded" />
        <Stat value={pkr(expenses.outstandingPkr)} label="Still owed" />
      </Section>

      <Section icon="shield" title="Reports">
        <Stat value={reports.open} label="Open" tone={reports.open ? 'warn' : ''} />
        <Stat value={reports.dismissed} label="Dismissed" />
        <Stat value={reports.actioned} label="Account removed" />
        <Stat value={reports.closed} label="Closed (account deleted)" />
      </Section>
    </div>
  );
}
