import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/http.js';

export interface AuthUser { id: string; organizationId: string; role: string; email: string; }
declare global { namespace Express { interface Request { user?: AuthUser; } } }

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) return next(new AppError(401, 'Authentication is required.', 'UNAUTHENTICATED'));
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET) as AuthUser;
    if (!payload.id || !payload.organizationId || !payload.role) throw new Error('Invalid token claims');
    req.user = payload;
    next();
  } catch {
    next(new AppError(401, 'Your session is invalid or has expired.', 'INVALID_TOKEN'));
  }
}

export function allowRoles(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, 'Authentication is required.', 'UNAUTHENTICATED'));
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'You do not have permission to perform this action.', 'FORBIDDEN'));
    next();
  };
}
