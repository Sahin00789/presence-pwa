function defaultApiUrl() {
  if (window.location.protocol === 'https:') return '/api/v1';
  return `${window.location.protocol}//${window.location.hostname}:3000/api/v1`;
}

/** `crypto.randomUUID` is unavailable on insecure origins such as a LAN IP over HTTP. */
export function createUuid() {
  const webCrypto = globalThis.crypto;
  if (webCrypto && typeof webCrypto.randomUUID === 'function') {
    try { return webCrypto.randomUUID(); } catch { /* Fall back to getRandomValues below. */ }
  }
  const bytes = new Uint8Array(16);
  if (webCrypto && typeof webCrypto.getRandomValues === 'function') webCrypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const baseUrl = import.meta.env.VITE_API_URL ?? defaultApiUrl();
const clientInstanceId = createUuid();
let accessToken: string | null = null;
let refreshPromise: Promise<SessionRestoreResult> | null = null;

/** Distinguishes "the server rejected the session" from "the server was unreachable". */
export type SessionRestoreResult = 'ok' | 'unauthorized' | 'offline';

type ApiOptions = RequestInit & { auth?: boolean };
async function refresh(): Promise<SessionRestoreResult> {
  if (!refreshPromise) {
    // Never let a hanging connection keep the app on its startup loader. After the
    // timeout the request is treated as offline and retried when connectivity returns.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    refreshPromise = fetch(`${baseUrl}/auth/refresh`, { method: 'POST', credentials: 'include', signal: controller.signal }).then(async response => {
      // A 401 means the refresh cookie is missing, expired, or already rotated.
      // Any other failure (proxy/5xx/rate limit) may be temporary, so retry it.
      if (response.status === 401) return 'unauthorized' as const;
      if (!response.ok) return 'offline' as const;
      try {
        const value = await response.json() as { accessToken: string };
        accessToken = value.accessToken;
        return 'ok' as const;
      } catch {
        return 'unauthorized' as const;
      }
    }).catch(() => 'offline' as const).finally(() => {
      clearTimeout(timeout);
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { auth = true, headers, ...init } = options;
  const makeRequest = () => {
    const requestHeaders = new Headers(headers);
    if (!(init.body instanceof FormData) && !requestHeaders.has('content-type')) requestHeaders.set('content-type', 'application/json');
    requestHeaders.set('x-presence-client-id', clientInstanceId);
    if (auth && accessToken) requestHeaders.set('authorization', `Bearer ${accessToken}`);
    return fetch(`${baseUrl}${path}`, { ...init, credentials: 'include', headers: requestHeaders });
  };
  let response = await makeRequest();
  if (response.status === 401 && auth && path !== '/auth/refresh' && await refresh() === 'ok') response = await makeRequest();
  if (!response.ok) {
    const error = await response.json().catch(() => ({})) as { message?: string; error?: string };
    throw Object.assign(new Error(error.message ?? `Request failed (${response.status})`), { status: response.status, code: error.error });
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function setAccessToken(value: string | null) { accessToken = value; }
export function getAccessToken() { return accessToken; }
export function getClientInstanceId() { return clientInstanceId; }
export async function restoreSession(): Promise<SessionRestoreResult> { return refresh(); }
export const apiBaseUrl = baseUrl;
