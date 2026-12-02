import { NextResponse } from 'next/server';
import { clearAuthCookies, getApiUrl, getAuthTokens, refreshAccessToken } from '@/lib/server/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    let { accessToken } = await getAuthTokens();
    if (!accessToken) return NextResponse.json({ user: null }, { status: 401 });
    let response = await fetch(`${getApiUrl()}/auth/me`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' });
    if (response.status === 401) {
      accessToken = await refreshAccessToken();
      if (!accessToken) { await clearAuthCookies(); return NextResponse.json({ user: null }, { status: 401 }); }
      response = await fetch(`${getApiUrl()}/auth/me`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' });
    }
    if (!response.ok) { if (response.status === 401) await clearAuthCookies(); return NextResponse.json({ user: null }, { status: response.status }); }
    const payload = await response.json();
    return NextResponse.json({ user: payload.data });
  } catch { return NextResponse.json({ error: 'Unable to verify your session.' }, { status: 503 }); }
}
