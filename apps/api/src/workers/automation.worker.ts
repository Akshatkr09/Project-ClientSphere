import { Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';

const connection = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: false });
type Condition = { field: string; operator: 'EQ'|'NEQ'|'CONTAINS'|'EXISTS'; value?: unknown };
type Action =
  | { type: 'UPDATE_LEAD_STATUS'; status: 'NEW'|'CONTACTED'|'QUALIFIED'|'DISQUALIFIED'|'CONVERTED' }
  | { type: 'CREATE_TASK'; title: string; description?: string; delayDays: number }
  | { type: 'CREATE_ACTIVITY'; subject: string; activityType: 'CALL'|'EMAIL'|'MEETING'|'NOTE'|'TASK' };
function matches(conditions: Condition[], data: Record<string, unknown>) {
  return conditions.every(condition => {
    const actual = data[condition.field];
    if (condition.operator === 'EXISTS') return actual !== undefined && actual !== null && actual !== '';
    if (condition.operator === 'EQ') return actual === condition.value;
    if (condition.operator === 'NEQ') return actual !== condition.value;
    return typeof actual === 'string' && typeof condition.value === 'string' && actual.toLowerCase().includes(condition.value.toLowerCase());
  });
}

const worker = new Worker('clientsphere-automation', async (job: Job<{ executionId: string }>) => {
  const execution = await prisma.automationExecution.findUnique({ where: { id: job.data.executionId }, include: { rule: true } });
  if (!execution || execution.status === 'SUCCEEDED' || execution.status === 'SKIPPED') return;
  if (!execution.rule.enabled) {
    await prisma.automationExecution.update({ where: { id: execution.id }, data: { status: 'SKIPPED', finishedAt: new Date() } });
    return;
  }
  const conditions = Array.isArray(execution.rule.conditions) ? execution.rule.conditions as Condition[] : [];
  const eventData = (execution.eventData && typeof execution.eventData === 'object' && !Array.isArray(execution.eventData) ? execution.eventData : {}) as Record<string, unknown>;
  if (!matches(conditions, eventData)) {
    await prisma.automationExecution.update({ where: { id: execution.id }, data: { status: 'SKIPPED', finishedAt: new Date(), attempts: job.attemptsMade + 1 } });
    return;
  }
  const actions = execution.rule.actions as unknown as Action[];
  try {
    await prisma.$transaction(async tx => {
      await tx.automationExecution.update({ where: { id: execution.id }, data: { status: 'RUNNING', startedAt: new Date(), attempts: job.attemptsMade + 1, error: null } });
      for (const action of actions) {
        if (action.type === 'UPDATE_LEAD_STATUS') {
          const result = await tx.lead.updateMany({ where: { id: execution.entityId, organizationId: execution.organizationId }, data: { status: action.status } });
          if (result.count !== 1) throw new Error('Lead target is missing or outside the organization.');
        } else if (action.type === 'CREATE_TASK') {
          const dueAt = action.delayDays > 0 ? new Date(Date.now() + action.delayDays * 86400000) : null;
          await tx.task.create({ data: { organizationId: execution.organizationId, title: action.title, description: action.description, dueAt } });
        } else if (action.type === 'CREATE_ACTIVITY') {
          await tx.activity.create({ data: { organizationId: execution.organizationId, type: action.activityType, subject: action.subject, status: 'PLANNED' } });
        }
      }
      await tx.auditLog.create({ data: { organizationId: execution.organizationId, action: 'UPDATE', entityType: 'AutomationExecution', entityId: execution.id, metadata: { ruleId: execution.ruleId, eventKey: execution.eventKey, actionCount: actions.length } } });
      await tx.automationExecution.update({ where: { id: execution.id }, data: { status: 'SUCCEEDED', finishedAt: new Date(), error: null } });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 500) : 'Automation execution failed.';
    const finalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 3);
    await prisma.automationExecution.update({ where: { id: execution.id }, data: { status: finalAttempt ? 'FAILED' : 'PENDING', error: message, attempts: job.attemptsMade + 1, finishedAt: finalAttempt ? new Date() : null } });
    throw error;
  }
}, { connection, concurrency: 5 });

worker.on('completed', job => process.stdout.write(JSON.stringify({ level: 'info', event: 'automation.completed', jobId: job.id }) + '\n'));
worker.on('failed', (job, error) => process.stderr.write(JSON.stringify({ level: 'error', event: 'automation.failed', jobId: job?.id, message: error.message }) + '\n'));

async function shutdown() {
  await worker.close(); await connection.quit(); await prisma.$disconnect(); process.exit(0);
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
