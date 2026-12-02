import { prisma } from '../config/prisma.js';
import { Prisma } from '@prisma/client';
import { enqueueAutomation } from './queue.js';

export async function dispatchAutomationEvent(input: {
  organizationId: string; trigger: 'LEAD_CREATED'|'LEAD_STATUS_CHANGED'; eventKey: string;
  entityId: string; data: Record<string, unknown>;
}) {
  const rules = await prisma.automationRule.findMany({ where: { organizationId: input.organizationId, trigger: input.trigger, enabled: true } });
  for (const rule of rules) {
    const execution = await prisma.automationExecution.upsert({
      where: { ruleId_eventKey: { ruleId: rule.id, eventKey: input.eventKey } },
      create: { organizationId: input.organizationId, ruleId: rule.id, eventKey: input.eventKey, entityId: input.entityId, eventData: input.data as Prisma.InputJsonValue },
      update: {},
    });
    if (execution.status === 'SUCCEEDED' || execution.status === 'SKIPPED') continue;
    await enqueueAutomation(execution.id, rule.delayMs);
  }
}
