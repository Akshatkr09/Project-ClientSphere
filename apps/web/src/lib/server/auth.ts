import 'server-only';
import { cookies } from 'next/headers';

export const ACCESS_COOKIE = 'clientsphere_access';
export const REFRESH_COOKIE = 'clientsphere_refresh';

export function getApiUrl() {
  const value = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
  return value.replace(/\/$/, '');
}

export async function getAuthTokens() {
  const store = await cookies();
  return {
    accessToken: store.get(ACCESS_COOKIE)?.value ?? null,
    refreshToken: store.get(REFRESH_COOKIE)?.value ?? null,
  };
}

export async function setAuthCookies(accessToken: string, refreshToken: string) {
  const store = await cookies();
  const secure = process.env.NODE_ENV === 'production';
  store.set(ACCESS_COOKIE, accessToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 15 * 60 });
  store.set(REFRESH_COOKIE, refreshToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 30 * 24 * 60 * 60 });
}

export async function clearAuthCookies() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

let refreshInFlight: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = performRefresh().finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

async function performRefresh(): Promise<string | null> {
  const { refreshToken } = await getAuthTokens();
  if (!refreshToken) return null;
  try {
    const response = await fetch(`${getApiUrl()}/auth/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }), cache: 'no-store',
    });
    if (!response.ok) { await clearAuthCookies(); return null; }
    const result = await response.json();
    const access = result?.data?.accessToken;
    const refresh = result?.data?.refreshToken;
    if (typeof access !== 'string' || typeof refresh !== 'string') { await clearAuthCookies(); return null; }
    await setAuthCookies(access, refresh);
    return access;
  } catch { return null; }
}
