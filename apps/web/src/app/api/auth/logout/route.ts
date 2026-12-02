import { NextRequest, NextResponse } from 'next/server';
import { clearAuthCookies, getApiUrl, getAuthTokens, refreshAccessToken } from '@/lib/server/auth';
export const runtime = 'nodejs';
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  try {
    let { accessToken, refreshToken } = await getAuthTokens();
    if (!accessToken && refreshToken) { accessToken = await refreshAccessToken(); ({ refreshToken } = await getAuthTokens()); }
    if (accessToken && refreshToken) await fetch(`${getApiUrl()}/auth/logout`, {
      method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }), cache: 'no-store',
    });
  } catch { /* Local logout must still clear the browser session. */ }
  finally { await clearAuthCookies(); }
  return NextResponse.json({ success: true });
}
