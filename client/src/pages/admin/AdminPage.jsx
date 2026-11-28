import { useSearchParams } from 'react-router-dom';

import DisputesPanel from './DisputesPanel.jsx';
import OverviewPanel from './OverviewPanel.jsx';
import StudentsPanel from './StudentsPanel.jsx';
import EndingsPanel from './EndingsPanel.jsx';
import ReportsPanel from './ReportsPanel.jsx';

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'students', label: 'Students' },
  { value: 'reports', label: 'Reports' },
  { value: 'disputes', label: 'Ride disputes' },
  { value: 'endings', label: 'Email endings' },
];

const PANELS = { overview: OverviewPanel, students: StudentsPanel, reports: ReportsPanel, disputes: DisputesPanel, endings: EndingsPanel };

// /admin — the single admin role (FR-15). Every action is checked again on the server.
export default function AdminPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'overview';
  const Panel = PANELS[tab];

  return (
    <main className="page">
      <div className="page-title">
        <h1>Admin</h1>
        <p className="muted">See what is happening on the platform, review reports and ride disputes, and manage which university emails can register.</p>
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

      <Panel />
    </main>
  );
}
