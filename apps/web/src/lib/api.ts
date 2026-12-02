export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const normalized = path.replace(/^\/api\/v1/, '').replace(/^\//, '');
  if (!normalized || normalized.split('/')[0] === 'auth') throw new Error('Use the dedicated authentication routes for auth operations.');
  const response = await fetch(`/api/crm/${normalized}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
    cache: 'no-store',
  });
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error?.message ?? payload?.error ?? `Request failed (${response.status})`);
  return payload as T;
}
