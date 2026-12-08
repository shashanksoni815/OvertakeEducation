import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import pino from 'pino';

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'accessToken',
  'refreshToken',
  'email',
  'guardianEmail',
  'ip',
  'x-forwarded-for',
  'authorization',
  'cookie',
]);

export function scrubPii(input: unknown): unknown {
  if (!input || typeof input !== 'object') {
    if (typeof input === 'string') {
      // Mask email patterns in log strings
      return input.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[redacted-email]');
    }
    return input;
  }

  if (Array.isArray(input)) {
    return input.map(scrubPii);
  }

  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key) || SENSITIVE_KEYS.has(key.toLowerCase())) {
      clean[key] = '[redacted]';
    } else {
      clean[key] = scrubPii(val);
    }
  }
  return clean;
}

export const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  redact: {
    paths: [
      'email',
      'guardianEmail',
      'password',
      'ip',
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-forwarded-for"]',
      'res.headers["set-cookie"]',
    ],
    censor: '[redacted]',
  },
  base: {
    service: 'overtake-backend',
    env: process.env.NODE_ENV || 'development',
  },
});

export interface RequestWithId extends Request {
  requestId?: string;
}

export function requestLoggerMiddleware(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): void {
  const requestId =
    (typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id']) ||
    crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const start = Date.now();
  res.on('finish', () => {
    logger.info({
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Date.now() - start,
    });
  });

  next();
}

export async function reportError(
  err: unknown,
  context?: Record<string, unknown>
): Promise<void> {
  const safeErr =
    err instanceof Error
      ? { name: err.name, message: String(scrubPii(err.message)), stack: String(scrubPii(err.stack || '')) }
      : { message: String(scrubPii(err)) };
  const safeContext = scrubPii(context || {});

  logger.error({ err: safeErr, context: safeContext }, 'Unhandled error reported');

  const dsn = process.env.ERROR_REPORTING_DSN?.trim();
  if (!dsn || !/^https?:\/\//.test(dsn)) return;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    await fetch(dsn, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        timestamp: new Date().toISOString(),
        service: 'overtake-backend',
        error: safeErr,
        context: safeContext,
      }),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
  } catch {
    // Never throw from error reporter
  }
}
