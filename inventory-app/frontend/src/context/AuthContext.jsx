import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

// How often the admin's "pending approvals" badge count refreshes in the
// background, so a new account request gets noticed without a manual reload.
const PENDING_POLL_MS = 30000;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);

  const fetchMe = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const refreshPendingCount = useCallback(async () => {
    try {
      const res = await api.get('/auth/pending-users');
      setPendingCount(res.data.data.count);
    } catch {
      // Non-admins get a 403 here — just ignore it, no badge to show them.
    }
  }, []);

  // Admins get a lightweight poll for new account requests so they notice
  // them without having to remember to check the approvals page.
  useEffect(() => {
    if (!user || user.role !== 'admin') {
      setPendingCount(0);
      return undefined;
    }
    refreshPendingCount();
    const interval = setInterval(refreshPendingCount, PENDING_POLL_MS);
    return () => clearInterval(interval);
  }, [user, refreshPendingCount]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    setUser(res.data.data.user);
    return res.data.data.user;
  };

  // Returns { pending: true, message } for a request awaiting admin
  // approval, or { pending: false, user } if it was auto-approved (only
  // ever true for the very first account in the system).
  const register = async (name, email, password) => {
    const res = await api.post('/auth/register', { name, email, password });
    if (res.data.pending) {
      return { pending: true, message: res.data.message };
    }
    setUser(res.data.data.user);
    return { pending: false, user: res.data.data.user };
  };

  const logout = async () => {
    await api.post('/auth/logout');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, pendingCount, refreshPendingCount }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
