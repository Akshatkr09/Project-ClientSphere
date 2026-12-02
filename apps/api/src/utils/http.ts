import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

export class AppError extends Error {
  constructor(public statusCode: number, message: string, public code = 'APP_ERROR') {
    super(message);
    this.name = 'AppError';
  }
}

export function requestId(req: Request, res: Response, next: NextFunction) {
  const id = req.header('x-request-id')?.slice(0, 100) || randomUUID();
  res.setHeader('x-request-id', id);
  res.locals.requestId = id;
  next();
}

export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, 'The requested resource was not found.', 'NOT_FOUND'));
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const error = err instanceof AppError ? err : new AppError(500, 'An unexpected error occurred.', 'INTERNAL_ERROR');
  if (error.statusCode >= 500) console.error(JSON.stringify({ level: 'error', requestId: res.locals.requestId, path: req.path, message: err instanceof Error ? err.message : 'Unknown error' }));
  res.status(error.statusCode).json({
    error: { code: error.code, message: error.message, requestId: res.locals.requestId }
  });
}
