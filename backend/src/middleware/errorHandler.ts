import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { reportError, type RequestWithId } from '../utils/logger';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal Server Error';
  void reportError(err, {
    requestId: (req as RequestWithId).requestId,
    method: req.method,
    path: req.path,
  });
  res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : message });
}
