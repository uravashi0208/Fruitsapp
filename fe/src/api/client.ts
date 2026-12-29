/**
 * src/api/client.ts
 * Core fetch wrapper — auto JWT refresh, consistent errors, typed responses.
 */

import i18n from '../i18n';

/** Public content that the API can return translated (?lang=de|pl). */
const TRANSLATABLE = /^\/api\/(products|categories|sliders|testimonials|faqs|blogs)(\/|\?|$)/;
export const withLang = (path: string, lang: string = i18n.language): string => {
  const code = (lang || 'en').slice(0, 2);
  if (code === 'en' || !TRANSLATABLE.test(path) || /[?&]lang=/.test(path)) return path;
  return path + (path.includes('?') ? '&' : '?') + 'lang=' + code;
};

export const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

// ── Token helpers ─────────────────────────────────────────────
export const getAccessToken  = (): string | null => sessionStorage.getItem('vf_access');
export const getRefreshToken = (): string | null => localStorage.getItem('vf_refresh');

export const setTokens = (access: string, refresh?: string): void => {
  sessionStorage.setItem('vf_access',  access);
  if (refresh) localStorage.setItem('vf_refresh', refresh);
  else localStorage.removeItem('vf_refresh'); // admin: httpOnly cookie
};

export const clearTokens = (): void => {
  sessionStorage.removeItem('vf_access');
  localStorage.removeItem('vf_refresh');
};

// ── Typed error ───────────────────────────────────────────────
export class ApiError extends Error {
  status:  number;
  details: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name    = 'ApiError';
    this.status  = status;
    this.details = details;
  }
}

// ── Refresh queue (prevents multiple refresh calls) ───────────
let _refreshing = false;
let _queue: Array<(t: string) => void> = [];
const flushQueue = (token: string) => { _queue.forEach((fn) => fn(token)); _queue = []; };

// ── Core request ──────────────────────────────────────────────
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface Opts {
  body?:    unknown;
  headers?: Record<string, string>;
  noAuth?:  boolean;
  _retry?:  boolean;
}

export async function request<T = unknown>(
  method: Method,
  path: string,
  opts: Opts = {}
): Promise<T> {
  const { body, headers = {}, noAuth = false, _retry = false } = opts;

  const token = getAccessToken();

  // FormData must NOT have Content-Type set manually —
  // the browser sets it automatically including the multipart boundary.
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const reqHeaders: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...headers,
  };
  if (!noAuth && token) reqHeaders['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${method === 'GET' ? withLang(path) : path}`, {
    method,
    headers: reqHeaders,
    ...(path.startsWith('/api/admin/auth/') ? { credentials: 'include' as const } : {}),
    ...(body !== undefined
      ? { body: isFormData ? (body as FormData) : JSON.stringify(body) }
      : {}),
  });

  // Auto-refresh on 401
  if (res.status === 401 && !_retry && !noAuth) {
    const refresh = getRefreshToken();
    if (_refreshing) {
      return new Promise((resolve, reject) => {
        _queue.push(async (newToken) => {
          try {
            resolve(await request<T>(method, path, {
              ...opts,
              headers: { ...headers, Authorization: `Bearer ${newToken}` },
              _retry: true,
            }));
          } catch (e) { reject(e); }
        });
      });
    }

    _refreshing = true;
    try {
      const rr   = await fetch(`${API_BASE}/api/admin/auth/refresh`, {
        method:  'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'vf' },
        body:    JSON.stringify(refresh ? { refreshToken: refresh } : {}),
      });
      const rd = await rr.json();
      if (!rr.ok) throw new Error('refresh_failed');
      const newAccess = rd.data.accessToken;
      sessionStorage.setItem('vf_access', newAccess);
      flushQueue(newAccess);
      return request<T>(method, path, {
        ...opts,
        headers: { ...headers, Authorization: `Bearer ${newAccess}` },
        _retry: true,
      });
    } catch {
      clearTokens();
      window.dispatchEvent(new Event('vf:logout'));
      throw new ApiError('Session expired. Please log in again.', 401);
    } finally {
      _refreshing = false;
    }
  }

  const json = await res.json().catch(() => ({ error: 'Invalid server response' }));
  if (!res.ok) throw new ApiError(json.error || json.message || `HTTP ${res.status}`, res.status, json);
  return json as T;
}

const api = {
  get:    <T>(path: string, o?: Opts) => request<T>('GET',    path, o),
  post:   <T>(path: string, body?: unknown, o?: Opts) => request<T>('POST',   path, { ...o, body }),
  put:    <T>(path: string, body?: unknown, o?: Opts) => request<T>('PUT',    path, { ...o, body }),
  patch:  <T>(path: string, body?: unknown, o?: Opts) => request<T>('PATCH',  path, { ...o, body }),
  delete: <T>(path: string, o?: Opts) => request<T>('DELETE', path, o),
};

export default api;

// Admin access tokens live 15 minutes and some pages call fetch() directly, so renew early.
// Only the admin session has no refresh token in localStorage (it is in an httpOnly cookie).
setInterval(async () => {
  if (!getAccessToken() || getRefreshToken()) return;
  try {
    const res = await fetch(`${API_BASE}/api/admin/auth/refresh`, {
      method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'vf' },
    });
    if (res.ok) sessionStorage.setItem('vf_access', (await res.json()).data.accessToken);
  } catch { /* offline: the next request will retry */ }
}, 10 * 60 * 1000);
