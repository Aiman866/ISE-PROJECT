import { Navigate } from 'react-router-dom';

import { useAuth, homePathFor } from '../auth/AuthContext.jsx';
import Loading from './Loading.jsx';

// Navigation guard only — the server enforces access on every API call.
export function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={homePathFor(user)} replace />;
  return children;
}

export function GuestOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (user) return <Navigate to={homePathFor(user)} replace />;
  return children;
}
