import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../utils/http.js';
import { leadCreateSchema } from './crm/crm.schemas.js';

export const importsRouter = Router();
importsRouter.use(requireAuth);
const importSchema = z.object({ rows: z.array(z.unknown()).min(1).max(500) });
const phoneKey = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '');
function keyOf(row: { email?: string | null; phone?: string | null; firstName: string; lastName: string; companyName?: string | null }) {
  const email = row.email?.trim().toLowerCase();
  if (email) return `email:${email}`;
  const phone = phoneKey(row.phone);
  if (phone) return `phone:${phone}`;
  return `name:${row.firstName.trim().toLowerCase()}|${row.lastName.trim().toLowerCase()}|${(row.companyName ?? '').trim().toLowerCase()}`;
}

importsRouter.post('/leads', async (req, res, next) => {
  try {
    const parsed = importSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Provide between 1 and 500 lead rows.', 'VALIDATION_ERROR');
    const valid: { rowNumber: number; data: z.infer<typeof leadCreateSchema> }[] = [];
    const invalid: { row: number; message: string }[] = [];
    parsed.data.rows.forEach((row, index) => {
      const result = leadCreateSchema.safeParse(row);
      if (!result.success) invalid.push({ row: index + 1, message: result.error.issues.map(issue => issue.message).join('; ') });
      else valid.push({ rowNumber: index + 1, data: { ...result.data, email: result.data.email?.trim().toLowerCase() || undefined } });
    });
    const existing = await prisma.lead.findMany({ where: { organizationId: req.user!.organizationId }, select: { email: true, phone: true, firstName: true, lastName: true, companyName: true } });
    const known = new Set(existing.map(keyOf));
    const accepted: typeof valid = [];
    const duplicates: { row: number; reason: string }[] = [];
    const acceptedKeys = new Set<string>();
    valid.forEach(entry => {
      const key = keyOf(entry.data);
      if (known.has(key) || acceptedKeys.has(key)) duplicates.push({ row: entry.rowNumber, reason: 'Matching email, phone, or name/company already exists in this organization or import batch.' });
      else { accepted.push(entry); acceptedKeys.add(key); }
    });
    const result = await prisma.$transaction(async tx => {
      const created = [];
      for (const entry of accepted) {
        const item = await tx.lead.create({ data: { ...entry.data, organizationId: req.user!.organizationId } });
        created.push(item);
        await tx.auditLog.create({ data: { organizationId: req.user!.organizationId, actorId: req.user!.id, action: 'CREATE', entityType: 'Lead', entityId: item.id, requestId: res.locals.requestId, metadata: { source: 'CSV_IMPORT' } } });
      }
      return created;
    });
    res.status(201).json({ data: { created: result.length, duplicateCount: duplicates.length, invalidCount: invalid.length, duplicates, invalid, items: result } });
  } catch (error) { next(error); }
});
