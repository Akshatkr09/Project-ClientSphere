import { z } from 'zod';
const optionalEmail = z.string().email().max(254).optional().or(z.literal(''));
export const leadCreateSchema = z.object({
  firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80),
  email: optionalEmail, phone: z.string().trim().max(40).optional(), companyName: z.string().trim().max(160).optional(),
  source: z.string().trim().max(60).optional(), notes: z.string().max(4000).optional()
});
export const leadUpdateSchema = leadCreateSchema.partial().extend({ status: z.enum(['NEW','CONTACTED','QUALIFIED','DISQUALIFIED','CONVERTED']).optional(), ownerId: z.string().uuid().nullable().optional() });
export const contactCreateSchema = z.object({ firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80), email: optionalEmail, phone: z.string().max(40).optional(), title: z.string().max(120).optional(), ownerId: z.string().uuid().optional() });
export const companyCreateSchema = z.object({ name: z.string().trim().min(1).max(160), website: z.string().url().optional().or(z.literal('')), industry: z.string().max(100).optional(), phone: z.string().max(40).optional(), ownerId: z.string().uuid().optional() });
export const opportunityCreateSchema = z.object({ name: z.string().trim().min(1).max(180), pipelineId: z.string().uuid(), stageId: z.string().uuid(), amount: z.coerce.number().nonnegative().max(999999999999), currency: z.string().length(3).default('USD'), expectedClose: z.string().datetime().optional(), ownerId: z.string().uuid().optional(), memberIds: z.array(z.string().uuid()).max(30).default([]) });
export const activityCreateSchema = z.object({ type: z.enum(['CALL','EMAIL','MEETING','NOTE','TASK']), subject: z.string().trim().min(1).max(180), description: z.string().max(4000).optional(), contactId: z.string().uuid().optional(), dueAt: z.string().datetime().optional() });
export const listQuerySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20), search: z.string().trim().max(100).optional(), status: z.string().optional() });
