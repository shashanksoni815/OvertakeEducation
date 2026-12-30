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

  if (err instanceof Error && err.name === 'MulterError') {
    const code = (err as { code?: string }).code;
    res.status(code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({
      error: code === 'LIMIT_FILE_SIZE' ? 'File size exceeds maximum allowed limit of 5 MB' : err.message,
    });
    return;
  }

  // Respect client errors raised by Express middleware (malformed JSON 400, payload too
  // large 413, missing static file 404, multer limits, etc.) instead of reporting a 500.
  const status = (err as { status?: unknown; statusCode?: unknown } | null)?.status ??
    (err as { statusCode?: unknown } | null)?.statusCode;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    const expose = (err as { expose?: boolean }).expose !== false;
    res.status(status).json({
      error: expose && err instanceof Error ? err.message : 'Bad Request',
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
