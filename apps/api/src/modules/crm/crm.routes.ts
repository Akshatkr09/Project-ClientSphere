import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { allowRoles, requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../utils/http.js';
import { dispatchAutomationEvent } from '../../automation/dispatch.js';
import { activityCreateSchema, companyCreateSchema, contactCreateSchema, leadCreateSchema, leadUpdateSchema, listQuerySchema, opportunityCreateSchema } from './crm.schemas.js';

export const crmRouter = Router();
crmRouter.use(requireAuth);

function parseBody<T>(schema: { safeParse: (value: unknown) => { success: boolean; data?: T } }, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success || !parsed.data) throw new AppError(400, 'The supplied data is invalid. Check the fields and try again.', 'VALIDATION_ERROR');
  return parsed.data;
}
function pagination(req: { query: Record<string, unknown> }) {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) throw new AppError(400, 'Invalid pagination or filter parameters.', 'VALIDATION_ERROR');
  return parsed.data;
}
async function audit(organizationId: string, actorId: string, action: 'CREATE'|'UPDATE'|'DELETE', entityType: string, entityId: string, requestId?: string) {
  await prisma.auditLog.create({ data: { organizationId, actorId, action, entityType, entityId, requestId } });
}

crmRouter.get('/dashboard/summary', async (req, res, next) => {
  try {
    const organizationId = req.user!.organizationId;
    const [leads, contacts, companies, opportunities, openValue, won] = await Promise.all([
      prisma.lead.count({ where: { organizationId } }), prisma.contact.count({ where: { organizationId } }),
      prisma.company.count({ where: { organizationId } }), prisma.opportunity.count({ where: { organizationId, status: 'OPEN' } }),
      prisma.opportunity.aggregate({ where: { organizationId, status: 'OPEN' }, _sum: { amount: true } }),
      prisma.opportunity.aggregate({ where: { organizationId, status: 'WON' }, _sum: { amount: true } })
    ]);
    res.json({ data: { leads, contacts, companies, openOpportunities: opportunities, openPipelineValue: openValue._sum.amount ?? 0, wonValue: won._sum.amount ?? 0 } });
  } catch (e) { next(e); }
});

crmRouter.get('/leads', async (req, res, next) => {
  try {
    const q = pagination(req); const where = { organizationId: req.user!.organizationId, ...(q.status ? { status: q.status as never } : {}), ...(q.search ? { OR: [{ firstName: { contains: q.search, mode: 'insensitive' as const } }, { lastName: { contains: q.search, mode: 'insensitive' as const } }, { email: { contains: q.search, mode: 'insensitive' as const } }] } : {}) };
    const [items, total] = await Promise.all([prisma.lead.findMany({ where, include: { owner: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * q.limit, take: q.limit }), prisma.lead.count({ where })]);
    res.json({ data: items, meta: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) } });
  } catch (e) { next(e); }
});
crmRouter.post('/leads', async (req, res, next) => {
  try {
    const input = parseBody(leadCreateSchema, req.body); const created = await prisma.lead.create({ data: { ...input, email: input.email?.toLowerCase() || null, organizationId: req.user!.organizationId } });
    await audit(req.user!.organizationId, req.user!.id, 'CREATE', 'Lead', created.id, res.locals.requestId);
    void dispatchAutomationEvent({ organizationId: req.user!.organizationId, trigger: 'LEAD_CREATED', eventKey: `LEAD_CREATED:${created.id}`, entityId: created.id, data: { id: created.id, status: created.status, source: created.source, companyName: created.companyName } }).catch(error => process.stderr.write(JSON.stringify({ level: 'error', event: 'automation.dispatch_failed', message: error instanceof Error ? error.message : 'unknown' }) + '\n'));
    res.status(201).json({ data: created });
  } catch (e) { next(e); }
});
crmRouter.patch('/leads/:id', async (req, res, next) => {
  try {
    const input = parseBody(leadUpdateSchema, req.body); const existing = await prisma.lead.findFirst({ where: { id: req.params.id, organizationId: req.user!.organizationId } });
    if (!existing) throw new AppError(404, 'Lead not found.', 'NOT_FOUND');
    if (input.ownerId) { const owner = await prisma.user.findFirst({ where: { id: input.ownerId, organizationId: req.user!.organizationId } }); if (!owner) throw new AppError(400, 'The selected owner is not in your organization.', 'INVALID_OWNER'); }
    const updated = await prisma.lead.update({ where: { id: existing.id }, data: { ...input, email: input.email ? input.email.toLowerCase() : input.email } });
    await audit(req.user!.organizationId, req.user!.id, 'UPDATE', 'Lead', updated.id, res.locals.requestId);
    if (input.status && input.status !== existing.status) void dispatchAutomationEvent({ organizationId: req.user!.organizationId, trigger: 'LEAD_STATUS_CHANGED', eventKey: `LEAD_STATUS_CHANGED:${updated.id}:${updated.updatedAt.toISOString()}`, entityId: updated.id, data: { id: updated.id, previousStatus: existing.status, status: updated.status } }).catch(error => process.stderr.write(JSON.stringify({ level: 'error', event: 'automation.dispatch_failed', message: error instanceof Error ? error.message : 'unknown' }) + '\n'));
    res.json({ data: updated });
  } catch (e) { next(e); }
});
crmRouter.delete('/leads/:id', allowRoles('ORG_ADMIN','CRM_ADMIN','SALES_MANAGER'), async (req, res, next) => {
  try {
    const existing = await prisma.lead.findFirst({ where: { id: req.params.id, organizationId: req.user!.organizationId } });
    if (!existing) throw new AppError(404, 'Lead not found.', 'NOT_FOUND');
    await prisma.$transaction([prisma.lead.delete({ where: { id: existing.id } }), prisma.auditLog.create({ data: { organizationId: req.user!.organizationId, actorId: req.user!.id, action: 'DELETE', entityType: 'Lead', entityId: existing.id, requestId: res.locals.requestId } })]);
    res.status(204).send();
  } catch (e) { next(e); }
});

crmRouter.get('/contacts', async (req, res, next) => {
  try {
    const q = pagination(req); const where = { organizationId: req.user!.organizationId, ...(q.search ? { OR: [{ firstName: { contains: q.search, mode: 'insensitive' as const } }, { lastName: { contains: q.search, mode: 'insensitive' as const } }, { email: { contains: q.search, mode: 'insensitive' as const } }] } : {}) };
    const [items, total] = await Promise.all([prisma.contact.findMany({ where, include: { companies: { include: { company: true } }, owner: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * q.limit, take: q.limit }), prisma.contact.count({ where })]);
    res.json({ data: items, meta: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) } });
  } catch (e) { next(e); }
});
crmRouter.post('/contacts', async (req, res, next) => {
  try {
    const input = parseBody(contactCreateSchema, req.body); const ownerId = input.ownerId ?? req.user!.id;
    const owner = await prisma.user.findFirst({ where: { id: ownerId, organizationId: req.user!.organizationId } }); if (!owner) throw new AppError(400, 'The selected owner is not in your organization.', 'INVALID_OWNER');
    const item = await prisma.contact.create({ data: { ...input, email: input.email?.toLowerCase() || null, organizationId: req.user!.organizationId, ownerId } });
    await audit(req.user!.organizationId, req.user!.id, 'CREATE', 'Contact', item.id, res.locals.requestId); res.status(201).json({ data: item });
  } catch (e) { next(e); }
});

crmRouter.get('/companies', async (req, res, next) => {
  try { const q = pagination(req); const where = { organizationId: req.user!.organizationId, ...(q.search ? { name: { contains: q.search, mode: 'insensitive' as const } } : {}) }; const [items,total] = await Promise.all([prisma.company.findMany({ where, include: { contacts: { include: { contact: true } } }, orderBy: { name: 'asc' }, skip: (q.page-1)*q.limit, take: q.limit }), prisma.company.count({ where })]); res.json({ data: items, meta: { page:q.page, limit:q.limit, total, pages:Math.ceil(total/q.limit) } }); }
  catch (e) { next(e); }
});
crmRouter.post('/companies', async (req, res, next) => {
  try { const input = parseBody(companyCreateSchema, req.body); const item = await prisma.company.create({ data: { ...input, organizationId: req.user!.organizationId, ownerId: input.ownerId ?? req.user!.id } }); await audit(req.user!.organizationId, req.user!.id, 'CREATE', 'Company', item.id, res.locals.requestId); res.status(201).json({ data:item }); }
  catch (e) { next(e); }
});
crmRouter.post('/contacts/:contactId/companies/:companyId', async (req, res, next) => {
  try {
    const [contact, company] = await Promise.all([prisma.contact.findFirst({ where: { id:req.params.contactId, organizationId:req.user!.organizationId } }), prisma.company.findFirst({ where: { id:req.params.companyId, organizationId:req.user!.organizationId } })]);
    if (!contact || !company) throw new AppError(404, 'Contact or company not found in this organization.', 'NOT_FOUND');
    const link = await prisma.contactCompany.upsert({ where: { contactId_companyId:{ contactId:contact.id, companyId:company.id } }, create:{ contactId:contact.id, companyId:company.id }, update:{} });
    res.status(201).json({ data:link });
  } catch (e) { next(e); }
});

crmRouter.get('/pipelines', async (req, res, next) => {
  try { const items = await prisma.pipeline.findMany({ where:{ organizationId:req.user!.organizationId }, include:{ stages:{ orderBy:{ position:'asc' } } }, orderBy:{ name:'asc' } }); res.json({ data:items }); }
  catch (e) { next(e); }
});
crmRouter.get('/opportunities', async (req, res, next) => {
  try { const q = pagination(req); const where = { organizationId:req.user!.organizationId, ...(q.status ? { status:q.status as never } : {}) }; const [items,total] = await Promise.all([prisma.opportunity.findMany({ where, include:{ stage:true, pipeline:true, owner:{ select:{id:true,name:true} }, members:{ include:{user:{select:{id:true,name:true,email:true}}} } }, orderBy:{ updatedAt:'desc' }, skip:(q.page-1)*q.limit, take:q.limit }), prisma.opportunity.count({where})]); res.json({data:items,meta:{page:q.page,limit:q.limit,total,pages:Math.ceil(total/q.limit)}}); }
  catch(e) { next(e); }
});
crmRouter.post('/opportunities', async (req,res,next) => {
  try {
    const input = parseBody(opportunityCreateSchema, req.body);
    const [pipeline, stage, owner, members] = await Promise.all([
      prisma.pipeline.findFirst({where:{id:input.pipelineId,organizationId:req.user!.organizationId}}),
      prisma.pipelineStage.findFirst({where:{id:input.stageId,pipelineId:input.pipelineId}}),
      input.ownerId ? prisma.user.findFirst({where:{id:input.ownerId,organizationId:req.user!.organizationId}}) : Promise.resolve(null),
      prisma.user.findMany({where:{id:{in:input.memberIds},organizationId:req.user!.organizationId},select:{id:true}})
    ]);
    if (!pipeline || !stage) throw new AppError(400,'Select a valid pipeline and one of its stages.','INVALID_PIPELINE_STAGE');
    if (input.ownerId && !owner) throw new AppError(400,'The selected owner is not in your organization.','INVALID_OWNER');
    if (members.length !== new Set(input.memberIds).size) throw new AppError(400,'All collaborators must belong to your organization.','INVALID_COLLABORATOR');
    const item = await prisma.opportunity.create({ data:{ organizationId:req.user!.organizationId,pipelineId:pipeline.id,stageId:stage.id,ownerId:input.ownerId ?? req.user!.id,name:input.name,amount:input.amount,currency:input.currency,expectedClose:input.expectedClose ? new Date(input.expectedClose) : null,members:{create:input.memberIds.map(userId=>({userId}))} },include:{stage:true,pipeline:true,members:true} });
    await audit(req.user!.organizationId,req.user!.id,'CREATE','Opportunity',item.id,res.locals.requestId); res.status(201).json({data:item});
  } catch(e) { next(e); }
});
crmRouter.patch('/opportunities/:id/stage', async (req,res,next) => {
  try {
    const stageId = typeof req.body?.stageId === 'string' ? req.body.stageId : ''; if (!stageId) throw new AppError(400,'stageId is required.','VALIDATION_ERROR');
    const opportunity = await prisma.opportunity.findFirst({where:{id:req.params.id,organizationId:req.user!.organizationId}}); if(!opportunity) throw new AppError(404,'Opportunity not found.','NOT_FOUND');
    const stage = await prisma.pipelineStage.findFirst({where:{id:stageId,pipelineId:opportunity.pipelineId}}); if(!stage) throw new AppError(400,'The selected stage does not belong to this opportunity pipeline.','INVALID_STAGE');
    const item = await prisma.opportunity.update({where:{id:opportunity.id},data:{stageId}}); await audit(req.user!.organizationId,req.user!.id,'UPDATE','Opportunity',item.id,res.locals.requestId); res.json({data:item});
  } catch(e) { next(e); }
});

crmRouter.get('/activities', async (req,res,next) => {
  try { const q=pagination(req); const [items,total]=await Promise.all([prisma.activity.findMany({where:{organizationId:req.user!.organizationId},include:{contact:true},orderBy:{createdAt:'desc'},skip:(q.page-1)*q.limit,take:q.limit}),prisma.activity.count({where:{organizationId:req.user!.organizationId}})]); res.json({data:items,meta:{page:q.page,limit:q.limit,total,pages:Math.ceil(total/q.limit)}}); }
  catch(e) { next(e); }
});
crmRouter.post('/activities', async (req,res,next) => {
  try { const input=parseBody(activityCreateSchema,req.body); if(input.contactId){const contact=await prisma.contact.findFirst({where:{id:input.contactId,organizationId:req.user!.organizationId}});if(!contact)throw new AppError(404,'Contact not found.','NOT_FOUND');} const item=await prisma.activity.create({data:{...input,organizationId:req.user!.organizationId,dueAt:input.dueAt?new Date(input.dueAt):null}}); await audit(req.user!.organizationId,req.user!.id,'CREATE','Activity',item.id,res.locals.requestId); res.status(201).json({data:item}); }
  catch(e){next(e);}
});
