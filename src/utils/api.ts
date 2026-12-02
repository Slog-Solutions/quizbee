const TOKEN_KEY = 'quizbee_v2_token';
const USER_KEY = 'quizbee_v2_user';
const TOKEN_TS_KEY = 'quizbee_v2_token_refreshed_at';
const REFRESH_LOCK_KEY = 'quizbee_v2_refresh_lock';
const PLAYER_TOKEN_KEY = 'quizbee_v2_player_token';
const PLAYER_PIDS_KEY = 'quizbee_v2_player_pids';
const AUTH_CHANNEL_NAME = 'quizbee_v2_auth';

const getChannel = (): BroadcastChannel | null => {
  try {
    return typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(AUTH_CHANNEL_NAME) : null;
  } catch {
    return null;
  }
};

export const getAuthToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

export const setAuthToken = (token: string | null) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(TOKEN_TS_KEY, String(Date.now()));
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_TS_KEY);
  }
};

export const clearAuthSession = (reason: 'expired' | 'logout' = 'expired') => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_TS_KEY);
  localStorage.removeItem(REFRESH_LOCK_KEY);

  const ch = getChannel();
  if (ch) {
    ch.postMessage({ type: reason === 'expired' ? 'AUTH_EXPIRED' : 'LOGOUT' });
    ch.close();
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('quizbee:auth-expired', { detail: { reason } }));
  }
};

export const getPlayerToken = (): string | null => {
  return sessionStorage.getItem(PLAYER_TOKEN_KEY);
};

export const setPlayerToken = (token: string | null) => {
  if (token) {
    sessionStorage.setItem(PLAYER_TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(PLAYER_TOKEN_KEY);
  }
};

export const getPlayerPidForSession = (joinCode: string): string | null => {
  const clean = String(joinCode || '').trim().toUpperCase();
  if (!clean) return null;
  try {
    const raw = sessionStorage.getItem(PLAYER_PIDS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[clean] || null;
  } catch {
    return null;
  }
};

export const setPlayerSession = (joinCode: string, token: string, participantId: string) => {
  setPlayerToken(token);
  const clean = String(joinCode || '').trim().toUpperCase();
  if (!clean || !participantId) return;
  try {
    const raw = sessionStorage.getItem(PLAYER_PIDS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[clean] = participantId;
    sessionStorage.setItem(PLAYER_PIDS_KEY, JSON.stringify(map));
  } catch {}
};

async function withCrossTabLock<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request('quizbee_v2_refresh_lock', fn);
  }

  // Lightweight localStorage mutex fallback when Web Locks API is absent (e.g. jsdom)
  const lockId = `${Date.now()}_${Math.random()}`;
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const raw = localStorage.getItem(REFRESH_LOCK_KEY);
    const ts = raw ? Number(raw.split(':')[0]) : 0;
    if (!raw || Date.now() - ts > 5000) {
      localStorage.setItem(REFRESH_LOCK_KEY, `${Date.now()}:${lockId}`);
      await new Promise((r) => setTimeout(r, 15));
      if (localStorage.getItem(REFRESH_LOCK_KEY)?.endsWith(lockId)) {
        try {
          return await fn();
        } finally {
          if (localStorage.getItem(REFRESH_LOCK_KEY)?.endsWith(lockId)) {
            localStorage.removeItem(REFRESH_LOCK_KEY);
          }
        }
      }
    }
    await new Promise((r) => setTimeout(r, 40));
  }
  return fn();
}

let inflightRefresh: Promise<string | null> | null = null;

export async function refreshAccessToken(failedToken?: string | null): Promise<string | null> {
  if (inflightRefresh) return inflightRefresh;

  inflightRefresh = withCrossTabLock(async () => {
    // Check inside cross-tab lock if a peer tab just rotated the token while we waited
    const latestToken = getAuthToken();
    if (failedToken && latestToken && latestToken !== failedToken) {
      return latestToken;
    }
    const lastTs = Number(localStorage.getItem(TOKEN_TS_KEY) || 0);
    if (!failedToken && latestToken && Date.now() - lastTs < 2500) {
      return latestToken;
    }

    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!res.ok) {
        clearAuthSession('expired');
        return null;
      }

      const data = await res.json();
      if (data?.token) {
        setAuthToken(data.token);
        if (data.user) {
          localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        }
        const ch = getChannel();
        if (ch) {
          ch.postMessage({ type: 'TOKEN_REFRESHED', token: data.token, user: data.user });
          ch.close();
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('quizbee:auth-refreshed', {
              detail: { token: data.token, user: data.user },
            })
          );
        }
        return data.token as string;
      }

      clearAuthSession('expired');
      return null;
    } catch {
      return null;
    }
  }).finally(() => {
    inflightRefresh = null;
  });

  return inflightRefresh;
}

const NO_REFRESH_PATHS = ['/api/auth/login', '/api/auth/register', '/api/auth/refresh', '/api/auth/logout'];

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {},
  _retried = false
): Promise<{ ok: boolean; status: number; data: T }> {
  const tokenBeforeCall = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (tokenBeforeCall && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${tokenBeforeCall}`;
  }

  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (
    res.status === 401 &&
    !_retried &&
    !NO_REFRESH_PATHS.some((p) => path.startsWith(p))
  ) {
    const newToken = await refreshAccessToken(tokenBeforeCall);
    if (newToken) {
      return apiRequest<T>(path, options, true);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : ((await res.text()) as unknown as T);

  return { ok: res.ok, status: res.status, data };
}
