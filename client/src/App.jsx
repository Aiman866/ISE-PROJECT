import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { homePathFor, useAuth } from './auth/AuthContext.jsx';
import { GuestOnlyRoute, ProtectedRoute } from './components/ProtectedRoute.jsx';
import { TopBar } from './components/TopBar.jsx';
import ConnectionsPage from './pages/connections/ConnectionsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotificationsPage from './pages/notifications/NotificationsPage.jsx';
import MatchesPage from './pages/matches/MatchesPage.jsx';
import StudentProfilePage from './pages/students/StudentProfilePage.jsx';
import AdminPage from './pages/admin/AdminPage.jsx';
import ProfilePage from './pages/profile/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import RoomsPage from './pages/rooms/RoomsPage.jsx';
import ExpensesPage from './pages/expenses/ExpensesPage.jsx';
import RideDetailPage from './pages/rides/RideDetailPage.jsx';
import RidesPage from './pages/rides/RidesPage.jsx';
import VerifyPage from './pages/VerifyPage.jsx';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? homePathFor(user) : '/'} replace />;
}

// S23: signed-out visitors get the landing page at /; signed-in users go to their home.
function Home() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to={homePathFor(user)} replace /> : <LandingPage />;
}

export default function App() {
  const location = useLocation();
  return (
    <>
      <TopBar />
      {/* S29: each page fades in when the route changes (CSS respects reduced motion). */}
      <div key={location.pathname} className="route-fade">
      <Routes location={location}>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<GuestOnlyRoute><RegisterPage /></GuestOnlyRoute>} />
        <Route path="/verify" element={<GuestOnlyRoute><VerifyPage /></GuestOnlyRoute>} />
        <Route path="/login" element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
        <Route
          path="/profile"
          element={<ProtectedRoute role="student"><ProfilePage /></ProtectedRoute>}
        />
        <Route path="/rooms" element={<ProtectedRoute role="student"><RoomsPage /></ProtectedRoute>} />
        <Route path="/rides" element={<ProtectedRoute role="student"><RidesPage /></ProtectedRoute>} />
        <Route path="/expenses" element={<ProtectedRoute role="student"><ExpensesPage /></ProtectedRoute>} />
        <Route path="/rides/:id" element={<ProtectedRoute role="student"><RideDetailPage /></ProtectedRoute>} />
        <Route path="/connections" element={<ProtectedRoute role="student"><ConnectionsPage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute role="student"><NotificationsPage /></ProtectedRoute>} />
        <Route path="/home" element={<ProtectedRoute role="student"><DashboardPage /></ProtectedRoute>} />
        <Route path="/matches" element={<ProtectedRoute role="student"><MatchesPage /></ProtectedRoute>} />
        <Route
          path="/students/:userId"
          element={<ProtectedRoute role="student"><StudentProfilePage /></ProtectedRoute>}
        />
        <Route path="/admin" element={<ProtectedRoute role="admin"><AdminPage /></ProtectedRoute>} />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
      </div>
    </>
  );
}
