import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { allowRoles, requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../utils/http.js';

export const tasksRouter = Router();
tasksRouter.use(requireAuth);
const createSchema = z.object({ title: z.string().trim().min(1).max(180), description: z.string().max(4000).optional(), dueAt: z.string().datetime().optional(), assigneeId: z.string().uuid().optional() });
const updateSchema = createSchema.partial().extend({ completed: z.boolean().optional() });
const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20), search: z.string().trim().max(100).optional(), status: z.enum(['OPEN','COMPLETED']).optional() });

async function audit(orgId: string, actorId: string, action: 'CREATE'|'UPDATE'|'DELETE', entityId: string, requestId?: string) {
  await prisma.auditLog.create({ data: { organizationId: orgId, actorId, action, entityType: 'Task', entityId, requestId } });
}

tasksRouter.get('/', async (req, res, next) => {
  try {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) throw new AppError(400, 'Invalid task filters.', 'VALIDATION_ERROR');
    const q = parsed.data;
    const where = { organizationId: req.user!.organizationId, ...(q.status === 'OPEN' ? { completedAt: null } : q.status === 'COMPLETED' ? { completedAt: { not: null } } : {}), ...(q.search ? { title: { contains: q.search, mode: 'insensitive' as const } } : {}) };
    const [items, total] = await Promise.all([
      prisma.task.findMany({ where, include: { assignee: { select: { id: true, name: true, email: true } } }, orderBy: [{ completedAt: 'asc' }, { dueAt: 'asc' }, { createdAt: 'desc' }], skip: (q.page - 1) * q.limit, take: q.limit }),
      prisma.task.count({ where }),
    ]);
    res.json({ data: items, meta: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) } });
  } catch (error) { next(error); }
});

tasksRouter.post('/', async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Task title and valid details are required.', 'VALIDATION_ERROR');
    const input = parsed.data;
    const assigneeId = input.assigneeId ?? req.user!.id;
    const assignee = await prisma.user.findFirst({ where: { id: assigneeId, organizationId: req.user!.organizationId, status: 'ACTIVE' } });
    if (!assignee) throw new AppError(400, 'Assignee must be an active user in your organization.', 'INVALID_ASSIGNEE');
    const item = await prisma.$transaction(async tx => {
      const created = await tx.task.create({ data: { organizationId: req.user!.organizationId, title: input.title, description: input.description, dueAt: input.dueAt ? new Date(input.dueAt) : null, assigneeId } });
      await tx.auditLog.create({ data: { organizationId: req.user!.organizationId, actorId: req.user!.id, action: 'CREATE', entityType: 'Task', entityId: created.id, requestId: res.locals.requestId } });
      return created;
    });
    res.status(201).json({ data: item });
  } catch (error) { next(error); }
});

tasksRouter.patch('/:id', async (req, res, next) => {
  try {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success || Object.keys(parsed.data).length === 0) throw new AppError(400, 'Provide at least one valid task field.', 'VALIDATION_ERROR');
    const existing = await prisma.task.findFirst({ where: { id: req.params.id, organizationId: req.user!.organizationId } });
    if (!existing) throw new AppError(404, 'Task not found.', 'NOT_FOUND');
    const input = parsed.data;
    if (input.assigneeId) {
      const assignee = await prisma.user.findFirst({ where: { id: input.assigneeId, organizationId: req.user!.organizationId, status: 'ACTIVE' } });
      if (!assignee) throw new AppError(400, 'Assignee must be an active user in your organization.', 'INVALID_ASSIGNEE');
    }
    const data = { ...input, ...(input.dueAt ? { dueAt: new Date(input.dueAt) } : {}), ...(input.completed !== undefined ? { completedAt: input.completed ? new Date() : null } : {}) };
    delete (data as { completed?: boolean }).completed;
    const updated = await prisma.$transaction(async tx => {
      const record = await tx.task.update({ where: { id: existing.id }, data });
      await tx.auditLog.create({ data: { organizationId: req.user!.organizationId, actorId: req.user!.id, action: 'UPDATE', entityType: 'Task', entityId: record.id, requestId: res.locals.requestId } });
      return record;
    });
    res.json({ data: updated });
  } catch (error) { next(error); }
});

tasksRouter.delete('/:id', allowRoles('ORG_ADMIN','CRM_ADMIN','SALES_MANAGER'), async (req, res, next) => {
  try {
    const existing = await prisma.task.findFirst({ where: { id: req.params.id, organizationId: req.user!.organizationId } });
    if (!existing) throw new AppError(404, 'Task not found.', 'NOT_FOUND');
    await prisma.$transaction([prisma.task.delete({ where: { id: existing.id } }), prisma.auditLog.create({ data: { organizationId: req.user!.organizationId, actorId: req.user!.id, action: 'DELETE', entityType: 'Task', entityId: existing.id, requestId: res.locals.requestId } })]);
    res.status(204).send();
  } catch (error) { next(error); }
});
