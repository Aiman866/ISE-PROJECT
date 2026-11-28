import { useSearchParams } from 'react-router-dom';

import FindRidePanel from './FindRidePanel.jsx';
import MyRidesPanel from './MyRidesPanel.jsx';

const TABS = [
  { value: 'find', label: 'Find a ride' },
  { value: 'offers', label: 'My rides' },
  { value: 'seats', label: 'My seats' },
];

// /rides — Ride Offers and Seat Requests (FR-08, FR-09, FR-10).
export default function RidesPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'find';

  return (
    <main className="page">
      <div className="page-title">
        <h1>Rides</h1>
        <p className="muted">Share rides with verified students. No fares are handled on the platform.</p>
      </div>
      <div className="segmented" role="tablist" style={{ marginBottom: '1rem' }}>
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            className={`segment ${tab === t.value ? 'segment-on' : ''}`}
            onClick={() => setParams({ tab: t.value }, { replace: true })}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'find' ? <FindRidePanel /> : <MyRidesPanel key={tab} view={tab} />}
    </main>
  );
}
