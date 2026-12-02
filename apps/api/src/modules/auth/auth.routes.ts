import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/http.js';
import { loginSchema } from './auth.schemas.js';
import { requireAuth } from '../../middleware/auth.js';

export const authRouter = Router();

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

async function issueTokens(user: { id: string; organizationId: string; role: string; email: string; name?: string }) {
  const claims = { id: user.id, organizationId: user.organizationId, role: user.role, email: user.email };
  const accessToken = jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions['expiresIn'],
  });
  const refreshToken = randomBytes(48).toString('hex');
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    },
  };
}

authRouter.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Please provide a valid email and password.', 'VALIDATION_ERROR');
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    if (!user || user.status !== 'ACTIVE' || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      throw new AppError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS');
    }
    res.json({ data: await issueTokens(user) });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const token = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
    if (!token) throw new AppError(400, 'Refresh token is required.', 'VALIDATION_ERROR');
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || stored.user.status !== 'ACTIVE') {
      throw new AppError(401, 'Refresh token is invalid or expired.', 'INVALID_REFRESH_TOKEN');
    }
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    res.json({ data: await issueTokens(stored.user) });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', requireAuth, async (req, res, next) => {
  try {
    const token = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
    if (token) {
      await prisma.refreshToken.updateMany({
        where: { userId: req.user!.id, tokenHash: hashToken(token), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findFirst({
      where: {
        id: req.user!.id,
        organizationId: req.user!.organizationId,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        organizationId: true,
      },
    });
    if (!user) throw new AppError(401, 'Your account is unavailable.', 'INVALID_USER');
    res.json({ data: user });
  } catch (error) {
    next(error);
  }
});
