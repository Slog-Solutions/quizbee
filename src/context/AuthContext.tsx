import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import type { Permission } from '../../shared/permissions';
import { ROLE_PERMISSIONS } from '../../shared/permissions';
import {
  apiRequest,
  getAuthToken,
  setAuthToken,
  clearAuthSession,
  refreshAccessToken,
} from '../utils/api';
import { reconnectSocketWithAuth } from '../utils/socket';
import { useToast } from './ToastContext';

const USER_STORAGE_KEY = 'quizbee_v2_user';

export interface RegisterPayload {
  name: string;
  email?: string;
  username?: string;
  password: string;
  role?: 'learner' | 'teacher' | 'student';
  organizationName?: string;
  department?: string;
  schoolId?: string;
  schoolName?: string;
  gradeLevel?: string;
  isMinor?: boolean;
}

interface AuthContextType {
  currentUser: User | null;
  token: string | null;
  permissions: readonly Permission[];
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  login: (loginId: string, password: string) => Promise<{ success: boolean; error?: string; rolePortal?: string }>;
  register: (payload: RegisterPayload) => Promise<{ success: boolean; error?: string; rolePortal?: string }>;
  applyAuthSession: (token: string, user: User) => void;
  logout: () => Promise<void>;
  updateCurrentUser: (userData: Partial<User>) => void;
  hasRole: (allowed: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addToast } = useToast();

  // No default CURRENT_DEMO_USER admin fallback! Starts null until authenticated.
  const [token, setToken] = useState<string | null>(() => getAuthToken());
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(USER_STORAGE_KEY);
    try {
      return saved ? (JSON.parse(saved) as User) : null;
    } catch {
      return null;
    }
  });
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(Boolean(getAuthToken()));

  const permissions = currentUser?.role ? ROLE_PERMISSIONS[currentUser.role] || [] : [];
  const isAuthenticated = Boolean(token && currentUser);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }, [currentUser]);

  // Sync React auth state when refresh fails, refresh succeeds, or another tab signs out
  useEffect(() => {
    const handleAuthExpired = (ev: Event) => {
      const reason = (ev as CustomEvent<{ reason?: string }>)?.detail?.reason;
      setToken(null);
      setCurrentUser(null);
      setIsLoadingAuth(false);
      reconnectSocketWithAuth();
      if (reason === 'expired') {
        addToast({
          type: 'warning',
          title: 'Session Expired',
          message: 'Please sign in again to continue.',
        });
      }
    };

    const handleAuthRefreshed = (ev: Event) => {
      const detail = (ev as CustomEvent<{ token?: string; user?: User }>)?.detail;
      if (detail?.token) setToken(detail.token);
      if (detail?.user) setCurrentUser(detail.user);
      reconnectSocketWithAuth();
    };

    const handleStorage = (ev: StorageEvent) => {
      if (ev.key === 'quizbee_v2_token') {
        setToken(ev.newValue);
        if (!ev.newValue) setCurrentUser(null);
        reconnectSocketWithAuth();
      } else if (ev.key === USER_STORAGE_KEY) {
        try {
          setCurrentUser(ev.newValue ? (JSON.parse(ev.newValue) as User) : null);
        } catch {
          setCurrentUser(null);
        }
      }
    };

    let ch: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel('quizbee_v2_auth');
        ch.onmessage = (msg) => {
          const payload = msg.data;
          if (!payload) return;
          if (payload.type === 'AUTH_EXPIRED' || payload.type === 'LOGOUT') {
            setToken(null);
            setCurrentUser(null);
            reconnectSocketWithAuth();
          } else if (payload.type === 'TOKEN_REFRESHED' && payload.token) {
            setToken(payload.token);
            if (payload.user) setCurrentUser(payload.user);
            reconnectSocketWithAuth();
          }
        };
      }
    } catch {}

    window.addEventListener('quizbee:auth-expired', handleAuthExpired);
    window.addEventListener('quizbee:auth-refreshed', handleAuthRefreshed);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('quizbee:auth-expired', handleAuthExpired);
      window.removeEventListener('quizbee:auth-refreshed', handleAuthRefreshed);
      window.removeEventListener('storage', handleStorage);
      ch?.close();
    };
  }, []);

  useEffect(() => {
    if (!token) {
      setIsLoadingAuth(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await apiRequest<{ authenticated: boolean; user: User }>('/api/auth/me');
        if (cancelled) return;
        if (res.ok && res.data?.user) {
          setCurrentUser(res.data.user);
          setToken(getAuthToken());
        } else if (res.status === 401) {
          const refreshed = await refreshAccessToken(token);
          if (cancelled) return;
          if (!refreshed) {
            setToken(null);
            setCurrentUser(null);
          } else {
            const meRetry = await apiRequest<{ user: User }>('/api/auth/me');
            if (!cancelled && meRetry.ok && meRetry.data?.user) {
              setToken(refreshed);
              setCurrentUser(meRetry.data.user);
            }
          }
        }
      } catch {
        // Offline / server down
      } finally {
        if (!cancelled) setIsLoadingAuth(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = async (loginId: string, password: string) => {
    const idClean = loginId.trim().toLowerCase();
    const pwClean = password.trim();

    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        token?: string;
        user?: User;
        rolePortal?: string;
        message?: string;
        error?: string;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: idClean, password: pwClean }),
      });

      if (ok && data.success && data.token && data.user) {
        setAuthToken(data.token);
        setToken(data.token);
        setCurrentUser(data.user);
        reconnectSocketWithAuth();
        addToast({
          type: 'success',
          title: `Welcome back, ${data.user.name}`,
          message: `Authenticated as [${data.user.role.toUpperCase()}] via RBAC.`,
        });
        return { success: true, rolePortal: data.rolePortal };
      }

      return {
        success: false,
        error: data?.message || data?.error || 'Invalid Login ID or Password.',
      };
    } catch {
      return {
        success: false,
        error: 'Unable to reach authentication server. Please ensure the backend is running.',
      };
    }
  };

  const applyAuthSession = (nextToken: string, nextUser: User) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setCurrentUser(nextUser);
    reconnectSocketWithAuth();
  };

  const register = async (payload: RegisterPayload) => {
    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        token?: string;
        user?: User;
        rolePortal?: string;
        error?: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (ok && data.success && data.token && data.user) {
        applyAuthSession(data.token, data.user);
        addToast({
          type: 'success',
          title: 'Account Created',
          message: `Signed in as ${data.user.name}`,
        });
        return { success: true, rolePortal: data.rolePortal };
      }

      return { success: false, error: data?.error || 'Registration failed' };
    } catch {
      return { success: false, error: 'Unable to reach server during registration.' };
    }
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setToken(null);
    setAuthToken(null);
    setCurrentUser(null);
    // Only clear auth/session keys; preserve accessibility & UI preferences like quizbee_v1_accessibility
    clearAuthSession('logout');
    reconnectSocketWithAuth();
    addToast({
      type: 'info',
      title: 'Signed Out Successfully',
      message: 'Your authenticated session has ended securely.',
    });
  };

  const updateCurrentUser = (userData: Partial<User>) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...userData } : prev));
    addToast({ type: 'success', title: 'Profile Updated' });
  };

  const hasRole = (allowed: UserRole[]) => {
    if (!token || !currentUser) return false;
    return allowed.includes(currentUser.role);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        token,
        permissions,
        isAuthenticated,
        isLoadingAuth,
        login,
        register,
        applyAuthSession,
        logout,
        updateCurrentUser,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export const useOptionalAuth = () => useContext(AuthContext);
