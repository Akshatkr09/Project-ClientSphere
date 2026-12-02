import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { allowRoles, requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../utils/http.js';

export const crmCrudRouter = Router();
crmCrudRouter.use(requireAuth);
const email = z.string().trim().email().max(254).optional().or(z.literal('')).nullable();
const contactSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  email, phone: z.string().trim().max(40).optional().nullable(),
  title: z.string().trim().max(120).optional().nullable(),
  ownerId: z.string().uuid().nullable().optional()
}).refine(v => Object.keys(v).length > 0, 'Provide at least one field.');
const companySchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  website: z.string().trim().max(255).optional().nullable().or(z.literal('')),
  industry: z.string().trim().max(100).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  ownerId: z.string().uuid().nullable().optional()
}).refine(v => Object.keys(v).length > 0, 'Provide at least one field.');
const activitySchema = z.object({
  type: z.enum(['CALL','EMAIL','MEETING','NOTE','TASK']).optional(),
  subject: z.string().trim().min(1).max(180).optional(),
  description: z.string().max(4000).optional().nullable(),
  status: z.enum(['PLANNED','COMPLETED','CANCELLED']).optional(),
  contactId: z.string().uuid().nullable().optional(),
  dueAt: z.string().datetime().nullable().optional()
}).refine(v => Object.keys(v).length > 0, 'Provide at least one field.');
const opportunitySchema = z.object({
  name: z.string().trim().min(1).max(180).optional(),
  amount: z.coerce.number().min(0).max(999999999999).optional(),
  currency: z.string().length(3).optional(),
  pipelineId: z.string().uuid().optional(),
  stageId: z.string().uuid().optional(),
  expectedClose: z.string().datetime().nullable().optional(),
  status: z.enum(['OPEN','WON','LOST']).optional(),
  ownerId: z.string().uuid().nullable().optional(),
  memberIds: z.array(z.string().uuid()).max(30).optional()
}).refine(v => Object.keys(v).length > 0, 'Provide at least one field.');

async function writeAudit(req: any, action: 'UPDATE'|'DELETE', entityType: string, entityId: string) {
  await prisma.auditLog.create({ data: {
    organizationId: req.user.organizationId, actorId: req.user.id, action,
    entityType, entityId, requestId: req.res?.locals?.requestId
  }});
}
async function ownerInOrg(ownerId: string | null | undefined, organizationId: string) {
  if (ownerId === undefined || ownerId === null) return;
  const user = await prisma.user.findFirst({ where: { id: ownerId, organizationId, status: 'ACTIVE' }, select: { id: true } });
  if (!user) throw new AppError(400, 'The selected owner must be an active user in your organization.', 'INVALID_OWNER');
}
function websiteValue(value: string | null | undefined) {
  if (value === undefined || value === null || value.trim() === '') return value ?? null;
  const normalized = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try { const url = new URL(normalized); if (!url.hostname.includes('.')) throw new Error(); return url.toString(); }
  catch { throw new AppError(400, 'Enter a valid website domain or URL.', 'INVALID_WEBSITE'); }
}

crmCrudRouter.patch('/contacts/:id', async (req, res, next) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid contact details.', 'VALIDATION_ERROR');
    const org = req.user!.organizationId;
    const existing = await prisma.contact.findFirst({ where: { id: req.params.id, organizationId: org } });
    if (!existing) throw new AppError(404, 'Contact not found.', 'NOT_FOUND');
    await ownerInOrg(parsed.data.ownerId, org);
    const data = { ...parsed.data, ...(parsed.data.email !== undefined ? { email: parsed.data.email?.toLowerCase() || null } : {}) };
    const updated = await prisma.$transaction(async tx => {
      const item = await tx.contact.update({ where: { id: existing.id }, data, include: { companies: { include: { company: true } }, owner: { select: { id: true, name: true } } } });
      await tx.auditLog.create({ data: { organizationId: org, actorId: req.user!.id, action: 'UPDATE', entityType: 'Contact', entityId: item.id, requestId: res.locals.requestId } });
      return item;
    });
    res.json({ data: updated });
  } catch (e) { next(e); }
});
crmCrudRouter.delete('/contacts/:id', allowRoles('ORG_ADMIN','CRM_ADMIN','SALES_MANAGER'), async (req, res, next) => {
  try {
    const org = req.user!.organizationId;
    const existing = await prisma.contact.findFirst({ where: { id: req.params.id, organizationId: org } });
    if (!existing) throw new AppError(404, 'Contact not found.', 'NOT_FOUND');
    await prisma.$transaction(async tx => {
      await tx.contact.delete({ where: { id: existing.id } }); // join rows cascade; activities retain history with contactId set null.
      await tx.auditLog.create({ data: { organizationId: org, actorId: req.user!.id, action: 'DELETE', entityType: 'Contact', entityId: existing.id, requestId: res.locals.requestId } });
    });
    res.status(204).send();
  } catch (e) { next(e); }
});

crmCrudRouter.patch('/companies/:id', async (req, res, next) => {
  try {
    const parsed = companySchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid company details.', 'VALIDATION_ERROR');
    const org = req.user!.organizationId;
    const existing = await prisma.company.findFirst({ where: { id: req.params.id, organizationId: org } });
    if (!existing) throw new AppError(404, 'Company not found.', 'NOT_FOUND');
    await ownerInOrg(parsed.data.ownerId, org);
    const data = { ...parsed.data, ...(parsed.data.website !== undefined ? { website: websiteValue(parsed.data.website) } : {}) };
    const updated = await prisma.$transaction(async tx => {
      const item = await tx.company.update({ where: { id: existing.id }, data, include: { contacts: { include: { contact: true } } } });
      await tx.auditLog.create({ data: { organizationId: org, actorId: req.user!.id, action: 'UPDATE', entityType: 'Company', entityId: item.id, requestId: res.locals.requestId } });
      return item;
    });
    res.json({ data: updated });
  } catch (e) { next(e); }
});
crmCrudRouter.delete('/companies/:id', allowRoles('ORG_ADMIN','CRM_ADMIN','SALES_MANAGER'), async (req, res, next) => {
  try {
    const org = req.user!.organizationId;
    const existing = await prisma.company.findFirst({ where: { id: req.params.id, organizationId: org } });
    if (!existing) throw new AppError(404, 'Company not found.', 'NOT_FOUND');
    await prisma.$transaction(async tx => {
      await tx.company.delete({ where: { id: existing.id } }); // only ContactCompany links cascade; contacts remain.
      await tx.auditLog.create({ data: { organizationId: org, actorId: req.user!.id, action: 'DELETE', entityType: 'Company', entityId: existing.id, requestId: res.locals.requestId } });
    });
    res.status(204).send();
  } catch (e) { next(e); }
});

crmCrudRouter.patch('/activities/:id', async (req, res, next) => {
  try {
    const parsed = activitySchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid activity details.', 'VALIDATION_ERROR');
    const org = req.user!.organizationId;
    const existing = await prisma.activity.findFirst({ where: { id: req.params.id, organizationId: org } });
    if (!existing) throw new AppError(404, 'Activity not found.', 'NOT_FOUND');
    if (parsed.data.contactId) {
      const contact = await prisma.contact.findFirst({ where: { id: parsed.data.contactId, organizationId: org }, select: { id: true } });
      if (!contact) throw new AppError(400, 'The selected contact is not in your organization.', 'INVALID_CONTACT');
    }
    const data = { ...parsed.data, ...(parsed.data.dueAt !== undefined ? { dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null } : {}) };
    const item = await prisma.$transaction(async tx => {
      const updated = await tx.activity.update({ where: { id: existing.id }, data, include: { contact: true } });
      await tx.auditLog.create({ data: { organizationId: org, actorId: req.user!.id, action: 'UPDATE', entityType: 'Activity', entityId: updated.id, requestId: res.locals.requestId } });
      return updated;
    });
    res.json({ data: item });
  } catch (e) { next(e); }
});crmCrudRouter.delete('/activities/:id', allowRoles('ORG_ADMIN','CRM_ADMIN','SALES_MANAGER'), async (req, res, next) => {
  try {
    const org = req.user!.organizationId;
    const existing = await prisma.activity.findFirst({ where: { id: req.params.id, organizationId: org } });
    if (!existing) throw new AppError(404, 'Activity not found.', 'NOT_FOUND');
    await prisma.$transaction(async tx => {
      await tx.activity.delete({ where: { id: existing.id } });
      await tx.auditLog.create({ data: { organizationId: org, actorId: req.user!.id, action: 'DELETE', entityType: 'Activity', entityId: existing.id, requestId: res.locals.requestId } });
    });
    res.status(204).send();
  } catch (e) { next(e); }
});

crmCrudRouter.patch('/opportunities/:id', async (req, res, next) => {
  try {
    const parsed = opportunitySchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid opportunity details.', 'VALIDATION_ERROR');
    const input = parsed.data, org = req.user!.organizationId;
    const existing = await prisma.opportunity.findFirst({ where: { id: req.params.id, organizationId: org } });
    if (!existing) throw new AppError(404, 'Opportunity not found.', 'NOT_FOUND');
    const pipelineId = input.pipelineId ?? existing.pipelineId;
    const stageId = input.stageId ?? existing.stageId;
    const [pipeline, stage] = await Promise.all([
      prisma.pipeline.findFirst({ where: { id: pipelineId, organizationId: org }, select: { id: true } }),
      prisma.pipelineStage.findFirst({ where: { id: stageId, pipelineId }, select: { id: true } })
    ]);
    if (!pipeline || !stage) throw new AppError(400, 'Choose a stage belonging to a pipeline in your organization.', 'INVALID_PIPELINE_STAGE');
    await ownerInOrg(input.ownerId, org);
    if (input.memberIds) {
      const users = await prisma.user.findMany({ where: { id: { in: input.memberIds }, organizationId: org, status: 'ACTIVE' }, select: { id: true } });
      if (users.length !== new Set(input.memberIds).size) throw new AppError(400, 'All collaborators must be active users in your organization.', 'INVALID_COLLABORATOR');
    }
    const data = {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.amount !== undefined ? { amount: input.amount } : {}),
      ...(input.currency !== undefined ? { currency: input.currency.toUpperCase() } : {}),
      pipelineId, stageId,
      ...(input.expectedClose !== undefined ? { expectedClose: input.expectedClose ? new Date(input.expectedClose) : null } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {})
    };
    const item = await prisma.$transaction(async tx => {
      const updated = await tx.opportunity.update({ where: { id: existing.id }, data, include: { stage: true, pipeline: true, owner: { select: { id: true, name: true } }, members: { include: { user: { select: { id: true, name: true, email: true } } } } } });
      if (input.memberIds) {
        await tx.opportunityMember.deleteMany({ where: { opportunityId: existing.id } });
        if (input.memberIds.length) await tx.opportunityMember.createMany({ data: input.memberIds.map(userId => ({ opportunityId: existing.id, userId })) });
      }
      await tx.auditLog.create({ data: { organizationId: org, actorId: req.user!.id, action: 'UPDATE', entityType: 'Opportunity', entityId: existing.id, requestId: res.locals.requestId } });
      return tx.opportunity.findUniqueOrThrow({ where: { id: existing.id }, include: { stage: true, pipeline: true, owner: { select: { id: true, name: true } }, members: { include: { user: { select: { id: true, name: true, email: true } } } } } });
    });
    res.json({ data: item });
  } catch (e) { next(e); }
});
crmCrudRouter.delete('/opportunities/:id', allowRoles('ORG_ADMIN','CRM_ADMIN','SALES_MANAGER'), async (req, res, next) => {
  try {
    const org = req.user!.organizationId;
    const existing = await prisma.opportunity.findFirst({ where: { id: req.params.id, organizationId: org } });
    if (!existing) throw new AppError(404, 'Opportunity not found.', 'NOT_FOUND');
    await prisma.$transaction(async tx => {
      await tx.opportunity.delete({ where: { id: existing.id } }); // member rows cascade.
      await tx.auditLog.create({ data: { organizationId: org, actorId: req.user!.id, action: 'DELETE', entityType: 'Opportunity', entityId: existing.id, requestId: res.locals.requestId } });
    });
    res.status(204).send();
  } catch (e) { next(e); }
});
