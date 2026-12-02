import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { Prisma } from '@prisma/client';
import { requireAuth, allowRoles } from '../middleware/auth.js';
import { AppError } from '../utils/http.js';
import { enqueueAutomation } from '../automation/queue.js';

export const automationRouter = Router();
automationRouter.use(requireAuth);
const conditionSchema = z.object({ field: z.string().min(1).max(80), operator: z.enum(['EQ','NEQ','CONTAINS','EXISTS']), value: z.unknown().optional() });
const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('UPDATE_LEAD_STATUS'), status: z.enum(['NEW','CONTACTED','QUALIFIED','DISQUALIFIED','CONVERTED']) }),
  z.object({ type: z.literal('CREATE_TASK'), title: z.string().min(1).max(180), description: z.string().max(4000).optional(), delayDays: z.number().int().min(0).max(365).default(0) }),
  z.object({ type: z.literal('CREATE_ACTIVITY'), subject: z.string().min(1).max(180), activityType: z.enum(['CALL','EMAIL','MEETING','NOTE','TASK']).default('TASK') }),
]);
const ruleSchema = z.object({ name: z.string().trim().min(1).max(120), trigger: z.enum(['LEAD_CREATED','LEAD_STATUS_CHANGED']), conditions: z.array(conditionSchema).max(10).default([]), actions: z.array(actionSchema).min(1).max(10), delayMs: z.number().int().min(0).max(30*24*60*60*1000).default(0), enabled: z.boolean().default(true) });
const eventSchema = z.object({ trigger: z.enum(['LEAD_CREATED','LEAD_STATUS_CHANGED']), eventKey: z.string().min(8).max(160), entityId: z.string().uuid(), data: z.record(z.unknown()).default({}), depth: z.number().int().min(0).max(3).default(0) });

automationRouter.get('/rules', async (req,res,next) => {
  try { const items = await prisma.automationRule.findMany({ where:{organizationId:req.user!.organizationId}, orderBy:{createdAt:'desc'} }); res.json({data:items}); }
  catch(e){next(e);}
});
automationRouter.post('/rules', allowRoles('ORG_ADMIN','CRM_ADMIN','SALES_MANAGER'), async (req,res,next) => {
  try { const parsed=ruleSchema.safeParse(req.body); if(!parsed.success)throw new AppError(400,'Automation rule is invalid. Check triggers, conditions, and actions.','VALIDATION_ERROR'); const item=await prisma.automationRule.create({data:{name:parsed.data.name,trigger:parsed.data.trigger,conditions:parsed.data.conditions as Prisma.InputJsonValue,actions:parsed.data.actions as Prisma.InputJsonValue,delayMs:parsed.data.delayMs,enabled:parsed.data.enabled,organizationId:req.user!.organizationId}}); res.status(201).json({data:item}); }
  catch(e){next(e);}
});
automationRouter.patch('/rules/:id', allowRoles('ORG_ADMIN','CRM_ADMIN','SALES_MANAGER'), async (req,res,next) => {
  try { const enabledSchema=z.object({enabled:z.boolean()}); const parsed=enabledSchema.safeParse(req.body); if(!parsed.success)throw new AppError(400,'Only enabled can be changed through this endpoint.','VALIDATION_ERROR'); const existing=await prisma.automationRule.findFirst({where:{id:req.params.id,organizationId:req.user!.organizationId}}); if(!existing)throw new AppError(404,'Automation rule not found.','NOT_FOUND'); const item=await prisma.automationRule.update({where:{id:existing.id},data:parsed.data}); res.json({data:item}); }
  catch(e){next(e);}
});
automationRouter.get('/executions', async (req,res,next) => {
  try { const items=await prisma.automationExecution.findMany({where:{organizationId:req.user!.organizationId},include:{rule:{select:{name:true,trigger:true}}},orderBy:{createdAt:'desc'},take:100}); res.json({data:items}); }
  catch(e){next(e);}
});
automationRouter.post('/executions/:id/retry', allowRoles('ORG_ADMIN','CRM_ADMIN','SALES_MANAGER'), async (req,res,next) => {
  try {
    const execution=await prisma.automationExecution.findFirst({where:{id:req.params.id,organizationId:req.user!.organizationId},include:{rule:true}});
    if(!execution)throw new AppError(404,'Automation execution not found.','NOT_FOUND');
    if(execution.status!=='FAILED')throw new AppError(409,'Only failed executions can be retried.','INVALID_EXECUTION_STATE');
    await prisma.automationExecution.update({where:{id:execution.id},data:{status:'PENDING',attempts:0,error:null,finishedAt:null}});
    await enqueueAutomation(execution.id,execution.rule.delayMs);
    res.status(202).json({data:{executionId:execution.id,status:'PENDING'}});
  }catch(e){next(e);}
});
automationRouter.post('/events', async (req,res,next) => {
  try {
    const parsed=eventSchema.safeParse(req.body); if(!parsed.success)throw new AppError(400,'Automation event is invalid.','VALIDATION_ERROR');
    if(parsed.data.depth>2)throw new AppError(400,'Automation loop guard rejected event depth above 2.','AUTOMATION_LOOP_GUARD');
    if(parsed.data.trigger.startsWith('LEAD_')) { const lead=await prisma.lead.findFirst({where:{id:parsed.data.entityId,organizationId:req.user!.organizationId}}); if(!lead)throw new AppError(404,'Lead not found in this organization.','NOT_FOUND'); }
    const rules=await prisma.automationRule.findMany({where:{organizationId:req.user!.organizationId,trigger:parsed.data.trigger,enabled:true}});
    const queued=[];
    for(const rule of rules){
      const execution=await prisma.automationExecution.upsert({where:{ruleId_eventKey:{ruleId:rule.id,eventKey:parsed.data.eventKey}},create:{organizationId:req.user!.organizationId,ruleId:rule.id,eventKey:parsed.data.eventKey,entityId:parsed.data.entityId,eventData:parsed.data.data as Prisma.InputJsonValue},update:{}});
      if(execution.status==='SUCCEEDED'||execution.status==='SKIPPED')continue;
      await enqueueAutomation(execution.id,rule.delayMs);
      queued.push(execution.id);
    }
    res.status(202).json({data:{matchedRules:rules.length,queuedExecutions:queued.length,executionIds:queued}});
  }catch(e){next(e);}
});
