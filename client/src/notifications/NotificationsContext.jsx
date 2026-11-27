import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { notificationApi } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

const NotificationsContext = createContext({ count: 0, refresh: () => {} });

// Unread count for the bell. Pull model (no push): refreshed on sign-in and on every page change.
export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    if (user?.role !== 'student') {
      setCount(0);
      return;
    }
    notificationApi
      .list()
      .then(({ notifications }) => setCount(notifications.length))
      .catch(() => setCount(0));
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh, location.pathname]);

  const value = useMemo(() => ({ count, refresh }), [count, refresh]);
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export const useNotifications = () => useContext(NotificationsContext);
