import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../utils/http.js';
import { env } from '../config/env.js';

export const intelligenceRouter = Router();
intelligenceRouter.use(requireAuth);
const rowsSchema = z.object({ rows: z.array(z.record(z.unknown())).min(1).max(5000) });
async function callIntelligence(path: string, body: unknown) {
  try {
    const response = await fetch(`${env.INTELLIGENCE_URL}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12_000) });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new AppError(502, payload?.detail ?? 'Intelligence service rejected the request.', 'INTELLIGENCE_ERROR');
    return payload?.data;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(503, 'Intelligence service is temporarily unavailable.', 'INTELLIGENCE_UNAVAILABLE');
  }
}

intelligenceRouter.post('/leads/preview', async (req, res, next) => {
  try {
    const parsed = rowsSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Provide between 1 and 5,000 lead rows.', 'VALIDATION_ERROR');
    res.json({ data: await callIntelligence('/v1/leads/preview', parsed.data) });
  } catch (error) { next(error); }
});

intelligenceRouter.get('/forecast', async (req, res, next) => {
  try {
    const opportunities = await prisma.opportunity.findMany({ where: { organizationId: req.user!.organizationId }, include: { stage: true }, take: 10000 });
    const data = await callIntelligence('/v1/analytics/forecast', { opportunities: opportunities.map(item => ({ id: item.id, amount: Number(item.amount), probability: item.stage.probability, status: item.status })) });
    res.json({ data });
  } catch (error) { next(error); }
});

intelligenceRouter.get('/priority', async (req, res, next) => {
  try {
    const leads = await prisma.lead.findMany({ where: { organizationId: req.user!.organizationId }, orderBy: { createdAt: 'desc' }, take: 5000 });
    const data = await callIntelligence('/v1/analytics/priority', { rows: leads.map(item => ({ firstName: item.firstName, lastName: item.lastName, email: item.email, phone: item.phone, companyName: item.companyName, source: item.source })) });
    res.json({ data });
  } catch (error) { next(error); }
});
