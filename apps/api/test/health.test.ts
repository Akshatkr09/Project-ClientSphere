import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { createServer } from 'node:http';

async function request(path: string) {
  const server = createServer(app);
  await new Promise<void>((resolve)=>server.listen(0,resolve));
  const address = server.address(); if (!address || typeof address === 'string') throw new Error('No server address');
  try { return await fetch(`http://127.0.0.1:${address.port}${path}`); }
  finally { await new Promise<void>((resolve,reject)=>server.close((error)=>error?reject(error):resolve())); }
}

describe('API foundation',()=>{
  it('returns a healthy status',async()=>{
    const response=await request('/health');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({status:'ok',service:'clientsphere-api'});
  });
  it('returns a consistent JSON 404 for unknown routes',async()=>{
    const response=await request('/missing-route');
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({error:{code:'NOT_FOUND'}});
  });
});
