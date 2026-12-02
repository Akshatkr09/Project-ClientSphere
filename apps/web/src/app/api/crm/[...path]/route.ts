import { NextRequest, NextResponse } from 'next/server';
import { clearAuthCookies, getApiUrl, getAuthTokens, refreshAccessToken } from '@/lib/server/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ path: string[] }> };
const ALLOWED = new Set(['dashboard', 'leads', 'contacts', 'companies', 'pipelines', 'opportunities', 'activities', 'tasks', 'intelligence', 'imports', 'automation', 'users']);

async function proxy(request: NextRequest, context: Context) {
  const { path } = await context.params;
  if (!path?.length || path.some(part => !part || part === '.' || part === '..' || part.includes('/')) || !ALLOWED.has(path[0])) {
    return NextResponse.json({ error: 'Unknown CRM resource.' }, { status: 404 });
  }
  const method = request.method.toUpperCase();
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method)) return NextResponse.json({ error: 'Method not allowed.' }, { status: 405 });
  if (method !== 'GET') {
    const origin = request.headers.get('origin');
    if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  let { accessToken } = await getAuthTokens();
  if (!accessToken) accessToken = await refreshAccessToken();
  if (!accessToken) { await clearAuthCookies(); return NextResponse.json({ error: 'Your session has expired. Please sign in again.' }, { status: 401 }); }

  const target = `${getApiUrl()}/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const body = method === 'GET' || method === 'DELETE' ? undefined : await request.text();
  const send = (token: string) => fetch(target, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body, cache: 'no-store',
  });
  try {
    let upstream = await send(accessToken);
    if (upstream.status === 401) {
      accessToken = await refreshAccessToken();
      if (!accessToken) { await clearAuthCookies(); return NextResponse.json({ error: 'Your session has expired. Please sign in again.' }, { status: 401 }); }
      upstream = await send(accessToken);
    }
    if (upstream.status === 204) return new NextResponse(null, { status: 204 });
    const contentType = upstream.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const payload = await upstream.json();
      return NextResponse.json(payload, { status: upstream.status });
    }
    return NextResponse.json({ error: 'The CRM service returned an unexpected response.' }, { status: 502 });
  } catch { return NextResponse.json({ error: 'Unable to reach the CRM service.' }, { status: 503 }); }
}
export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
