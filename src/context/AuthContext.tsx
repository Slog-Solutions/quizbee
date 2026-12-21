import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, type OrgSubscription, type PlanId } from '../types';
import { computeEffectivePermissions, type Permission } from '../../shared/permissions';
import { isSubscriptionExhausted } from '../../shared/plans';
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
  role?: 'learner' | 'teacher';
  department?: string;
  gradeLevel?: string;
  isMinor?: boolean;
}

interface AuthContextType {
  currentUser: User | null;
  token: string | null;
  permissions: readonly Permission[];
  subscription: OrgSubscription | null;
  isPlanExhausted: boolean;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  login: (loginId: string, password: string) => Promise<{ success: boolean; error?: string; rolePortal?: string }>;
  register: (payload: RegisterPayload) => Promise<{ success: boolean; error?: string; rolePortal?: string; user?: User }>;
  applyAuthSession: (
    token: string,
    user: User,
    serverPermissions?: readonly Permission[],
    nextSubscription?: OrgSubscription | null
  ) => void;
  refreshAuthSession: () => Promise<void>;
  activateFreePlan: (
    organizationName?: string
  ) => Promise<{ success: boolean; error?: string; subscription?: OrgSubscription }>;
  purchasePlan: (
    planId: PlanId,
    paymentMethod?: string
  ) => Promise<{ success: boolean; error?: string; subscription?: OrgSubscription }>;
  updateSubscriptionState: (sub: OrgSubscription | null) => void;
  logout: () => Promise<void>;
  updateCurrentUser: (userData: Partial<User>) => void;
  hasRole: (allowed: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addToast } = useToast();

  const [token, setToken] = useState<string | null>(() => getAuthToken());
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(USER_STORAGE_KEY);
    try {
      return saved ? (JSON.parse(saved) as User) : null;
    } catch {
      return null;
    }
  });
  const [serverPermissions, setServerPermissions] = useState<Permission[] | null>(null);
  const [subscription, setSubscription] = useState<OrgSubscription | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(Boolean(getAuthToken()));

  const permissions =
    serverPermissions !== null
      ? serverPermissions
      : computeEffectivePermissions(
          currentUser ? { ...currentUser, subscription } : null
        );
  const isPlanExhausted = Boolean(
    currentUser && currentUser.role !== 'learner' && isSubscriptionExhausted(subscription)
  );
  const isAuthenticated = Boolean(token && currentUser);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
      setServerPermissions(null);
    }
  }, [currentUser]);

  useEffect(() => {
    const handleAuthExpired = (ev: Event) => {
      const reason = (ev as CustomEvent<{ reason?: string }>)?.detail?.reason;
      setToken(null);
      setCurrentUser(null);
      setServerPermissions(null);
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
        if (!ev.newValue) {
          setCurrentUser(null);
          setServerPermissions(null);
        }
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
            setServerPermissions(null);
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
        const res = await apiRequest<{
          authenticated: boolean;
          user: User;
          permissions?: Permission[];
          subscription?: OrgSubscription | null;
        }>('/api/auth/me');
        if (cancelled) return;
        if (res.ok && res.data?.user) {
          setCurrentUser(res.data.user);
          if (res.data.subscription !== undefined) {
            setSubscription(res.data.subscription);
          }
          if (Array.isArray(res.data.permissions)) {
            setServerPermissions(res.data.permissions);
          }
          setToken(getAuthToken());
        } else if (res.status === 401) {
          const refreshed = await refreshAccessToken(token);
          if (cancelled) return;
          if (!refreshed) {
            setToken(null);
            setCurrentUser(null);
            setServerPermissions(null);
            setSubscription(null);
          } else {
            const meRetry = await apiRequest<{
              user: User;
              permissions?: Permission[];
              subscription?: OrgSubscription | null;
            }>('/api/auth/me');
            if (!cancelled && meRetry.ok && meRetry.data?.user) {
              setToken(refreshed);
              setCurrentUser(meRetry.data.user);
              if (meRetry.data.subscription !== undefined) {
                setSubscription(meRetry.data.subscription);
              }
              if (Array.isArray(meRetry.data.permissions)) {
                setServerPermissions(meRetry.data.permissions);
              }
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

  const updateSubscriptionState = (sub: OrgSubscription | null) => {
    setSubscription(sub);
    if (sub && currentUser) {
      setServerPermissions(computeEffectivePermissions({ ...currentUser, subscription: sub }));
    }
  };

  const applyAuthSession = (
    nextToken: string,
    nextUser: User,
    nextPermissions?: readonly Permission[],
    nextSubscription?: OrgSubscription | null
  ) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setCurrentUser(nextUser);
    if (nextSubscription !== undefined) {
      setSubscription(nextSubscription);
    }
    const resolvedSub = nextSubscription !== undefined ? nextSubscription : subscription;
    setServerPermissions(
      nextPermissions
        ? [...nextPermissions]
        : computeEffectivePermissions({ ...nextUser, subscription: resolvedSub })
    );
    reconnectSocketWithAuth();
  };

  const refreshAuthSession = async () => {
    if (!getAuthToken()) return;
    const res = await apiRequest<{
      authenticated: boolean;
      user: User;
      permissions?: Permission[];
      subscription?: OrgSubscription | null;
    }>('/api/auth/me');
    if (res.ok && res.data?.user) {
      setCurrentUser(res.data.user);
      if (res.data.subscription !== undefined) {
        setSubscription(res.data.subscription);
      }
      if (Array.isArray(res.data.permissions)) {
        setServerPermissions(res.data.permissions);
      }
    }
  };

  const activateFreePlan = async (organizationName?: string) => {
    const { ok, data } = await apiRequest<{
      success?: boolean;
      message?: string;
      error?: string;
      token?: string;
      subscription?: OrgSubscription;
      user?: User;
      permissions?: Permission[];
    }>('/api/plans/activate-free', {
      method: 'POST',
      body: JSON.stringify({ organizationName }),
    });

    if (ok && data?.success && data?.subscription) {
      if (data.token && data.user) {
        applyAuthSession(data.token, data.user, data.permissions, data.subscription);
      } else {
        setSubscription(data.subscription);
        if (data.user) setCurrentUser(data.user);
        if (Array.isArray(data.permissions)) setServerPermissions(data.permissions);
      }
      addToast({
        type: 'success',
        title: 'Free Starter Pack Activated',
        message: data.message || 'Starter allowances are ready.',
      });
      return { success: true, subscription: data.subscription };
    }

    addToast({
      type: 'error',
      title: 'Activation Failed',
      message: data?.error || 'Could not activate Free Starter Pack.',
    });
    return { success: false, error: data?.error || 'Could not activate Free Starter Pack.' };
  };

  const purchasePlan = async (planId: PlanId, paymentMethod = 'UPI / Card Checkout') => {
    if (planId === 'free') {
      return activateFreePlan();
    }
    const { ok, data } = await apiRequest<{
      success?: boolean;
      message?: string;
      error?: string;
      token?: string;
      subscription?: OrgSubscription;
      user?: User;
      permissions?: Permission[];
    }>('/api/plans/purchase', {
      method: 'POST',
      body: JSON.stringify({ planId, paymentMethod }),
    });

    if (ok && data?.success && data?.subscription) {
      if (data.token && data.user) {
        applyAuthSession(data.token, data.user, data.permissions, data.subscription);
      } else {
        setSubscription(data.subscription);
        if (data.user) setCurrentUser(data.user);
        if (Array.isArray(data.permissions)) setServerPermissions(data.permissions);
      }
      addToast({
        type: 'success',
        title: `${data.subscription.planName} Plan Activated`,
        message: data.message || `Limit unlocked cleanly.`,
      });
      return { success: true, subscription: data.subscription };
    }

    addToast({
      type: 'error',
      title: 'Purchase Failed',
      message: data?.error || 'Complete Razorpay checkout to activate this plan.',
    });
    return { success: false, error: data?.error || 'Complete Razorpay checkout to activate this plan.' };
  };

  const login = async (loginId: string, password: string) => {
    const idClean = loginId.trim().toLowerCase();
    const pwClean = password.trim();

    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        token?: string;
        user?: User;
        permissions?: Permission[];
        subscription?: OrgSubscription | null;
        rolePortal?: string;
        message?: string;
        error?: string;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: idClean, password: pwClean }),
      });

      if (ok && data.success && data.token && data.user) {
        applyAuthSession(data.token, data.user, data.permissions, data.subscription ?? null);
        addToast({
          type: 'success',
          title: `Welcome back, ${data.user.name}`,
          message: `Signed in as ${data.user.role.toUpperCase()}.`,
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

  const register = async (payload: RegisterPayload) => {
    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        token?: string;
        user?: User;
        permissions?: Permission[];
        subscription?: OrgSubscription | null;
        rolePortal?: string;
        error?: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (ok && data.success && data.token && data.user) {
        applyAuthSession(data.token, data.user, data.permissions, data.subscription ?? null);
        addToast({
          type: data.user.approvalStatus === 'pending' ? 'info' : 'success',
          title: 'Account Created',
          message:
            data.user.approvalStatus === 'pending'
              ? 'Teacher account created. An Administrator must approve your quiz-making rights.'
              : `Signed in as ${data.user.name}`,
        });
        return { success: true, rolePortal: data.rolePortal, user: data.user };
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
    setServerPermissions(null);
    setSubscription(null);
    clearAuthSession('logout');
    reconnectSocketWithAuth();
    addToast({
      type: 'info',
      title: 'Signed Out Successfully',
      message: 'Your session has ended securely.',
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
        subscription,
        isPlanExhausted,
        isAuthenticated,
        isLoadingAuth,
        login,
        register,
        applyAuthSession,
        refreshAuthSession,
        activateFreePlan,
        purchasePlan,
        updateSubscriptionState,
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
