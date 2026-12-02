import { describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { app } from '../src/app.js';

async function request(path: string) {
  const server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No server address');
  try { return await fetch(`http://127.0.0.1:${address.port}${path}`); }
  finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}

describe('protected API boundaries', () => {
  it.each(['/api/v1/tasks', '/api/v1/automation/rules', '/api/v1/intelligence/forecast', '/api/v1/imports/leads'])('rejects unauthenticated access to %s', async path => {
    const response = await request(path);
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });
});
