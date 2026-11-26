import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext.jsx';
import { useNotifications } from '../notifications/NotificationsContext.jsx';
import Icon from './Icon.jsx';

export function initialsOf(text) {
  const parts = text.trim().split(/[\s._@-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

const STUDENT_LINKS = [
  { to: '/home', label: 'Home' },
  { to: '/matches', label: 'Matches' },
  { to: '/rooms', label: 'Rooms' },
  { to: '/rides', label: 'Rides' },
  { to: '/expenses', label: 'Bills' },
  { to: '/connections', label: 'Connections' },
  { to: '/profile', label: 'Profile' },
];

// Brand + actions (bell, sign out) on the first row; on narrow screens the page links move to a
// second row that scrolls sideways instead of wrapping (360 px, NFR-05).
export function TopBar() {
  const { user, loading, signOut } = useAuth();
  const { count } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  const links = user?.role === 'student' ? STUDENT_LINKS : user?.role === 'admin' ? [{ to: '/admin', label: 'Admin' }] : [];

  // The landing page (S23) has its own navigation bar for signed-out visitors.
  if (!user && location.pathname === '/') return null;

  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <span className="brand-mark">
          <Icon name="shield" size={18} />
        </span>
        <span className="brand-name">Verified Student Platform</span>
      </Link>

      {user && (
        <>
          <nav className="topbar-nav" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className="nav-link">
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="topbar-actions">
            {user.role === 'student' && (
              <NavLink to="/notifications" className="nav-link bell" aria-label={`Notifications (${count})`}>
                <Icon name="bell" size={18} />
                {count > 0 && <span className="bell-count">{count > 9 ? '9+' : count}</span>}
              </NavLink>
            )}
            <button type="button" className="ghost" onClick={handleSignOut} title="Sign out" aria-label="Sign out">
              <Icon name="logout" size={18} />
            </button>
          </div>
        </>
      )}

      {!user && !loading && (
        <div className="topbar-actions guest-actions">
          <NavLink to="/login" className="nav-link">
            Sign in
          </NavLink>
          <Link to="/register" className="button small-button">
            Create account
          </Link>
        </div>
      )}
    </header>
  );
}
