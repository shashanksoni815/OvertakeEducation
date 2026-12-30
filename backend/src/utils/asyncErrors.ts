/**
 * Express 4 does not forward rejected promises from async handlers to `next(err)`.
 * Without this, any throw inside an async controller (e.g. a zod `.parse()` on bad input)
 * becomes an unhandled rejection, the request hangs, and Node exits the whole process.
 *
 * This patches Express's router Layer so a returned promise's rejection is passed to
 * `next(err)`, reaching the central errorHandler (ZodError -> 400, others -> 500).
 * Behaviour for sync handlers and error middleware is unchanged. Import once, first.
 */
import type { NextFunction, Request, Response } from 'express';

type Handler = (req: Request, res: Response, next: NextFunction) => unknown;

// eslint-disable-next-line @typescript-eslint/no-require-imports
const Layer = require('express/lib/router/layer') as {
  prototype: { handle: Handler; handle_request: Handler; __asyncPatched?: boolean };
};

if (!Layer.prototype.__asyncPatched) {
  Layer.prototype.handle_request = function handleRequest(
    this: { handle: Handler },
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    const fn = this.handle;
    if (fn.length > 3) {
      // Error-handling middleware: not a standard request handler (matches Express)
      return next();
    }
    try {
      const result = fn(req, res, next);
      if (result && typeof (result as Promise<unknown>).catch === 'function') {
        (result as Promise<unknown>).catch((err: unknown) => next(err ?? new Error('Async handler rejected')));
      }
    } catch (err) {
      next(err);
    }
  };
  Layer.prototype.__asyncPatched = true;
}

export {};
