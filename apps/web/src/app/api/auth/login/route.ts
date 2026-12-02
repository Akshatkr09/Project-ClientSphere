import { NextRequest, NextResponse } from 'next/server';
import { getApiUrl, setAuthCookies } from '@/lib/server/auth';
export const runtime = 'nodejs';
export async function POST(request: NextRequest) {
  if (request.headers.get('origin') && request.headers.get('origin') !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
      return NextResponse.json({ error: 'Enter a valid email and password (8–128 characters).' }, { status: 400 });
    }
    const upstream = await fetch(`${getApiUrl()}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }), cache: 'no-store',
    });
    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok) return NextResponse.json({ error: payload?.error?.message ?? 'Email or password is incorrect.' }, { status: upstream.status });
    const access = payload?.data?.accessToken;
    const refresh = payload?.data?.refreshToken;
    const user = payload?.data?.user;
    if (typeof access !== 'string' || typeof refresh !== 'string' || !user?.id) {
      return NextResponse.json({ error: 'Authentication service returned an invalid response.' }, { status: 502 });
    }
    await setAuthCookies(access, refresh);
    return NextResponse.json({ user });
  } catch { return NextResponse.json({ error: 'Unable to reach the authentication service.' }, { status: 503 }); }
}
