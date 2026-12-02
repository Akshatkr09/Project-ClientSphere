import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { env } from '../config/env.js';

let connection: Redis | null = null;
let queue: Queue | null = null;

function getQueue() {
  if (!connection) {
    connection = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
  }
  if (!queue) queue = new Queue('clientsphere-automation', { connection });
  return queue;
}

export async function enqueueAutomation(executionId: string, delayMs = 0) {
  const activeQueue = getQueue();
  const existing = await activeQueue.getJob(executionId);
  if (existing) {
    const state = await existing.getState();
    if (state === 'failed' || state === 'completed') await existing.remove();
    else return;
  }
  await activeQueue.add('execute-rule', { executionId }, {
    jobId: executionId,
    delay: Math.max(0, Math.min(delayMs, 30 * 24 * 60 * 60 * 1000)),
    attempts: 3,
    backoff: { type: 'exponential', delay: 1500 },
    removeOnComplete: 500,
    removeOnFail: 1000,
  });
}
