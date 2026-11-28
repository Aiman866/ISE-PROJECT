import { useSearchParams } from 'react-router-dom';

import FindRoomPanel from './FindRoomPanel.jsx';
import MyListingPanel from './MyListingPanel.jsx';

const TABS = [
  { value: 'find', label: 'Find a room' },
  { value: 'mine', label: 'My listing' },
];

// /rooms — Room Listings (FR-06, FR-07).
export default function RoomsPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'find';

  return (
    <main className="page">
      <div className="page-title">
        <h1>Rooms</h1>
        <p className="muted">Find a place with verified students, or list a free place in your room.</p>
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
      {tab === 'find' ? <FindRoomPanel /> : <MyListingPanel />}
    </main>
  );
}
