import crypto from 'node:crypto';
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { checkScheduledPublishing, cleanupUnverifiedAccounts } from '../services/scheduler';
import { logAudit } from '../utils/auditLogger';

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/**
 * GET /api/cron/scheduled-tasks
 * Invoked by Vercel Cron, which sends `Authorization: Bearer <CRON_SECRET>`.
 * Refuses to run when CRON_SECRET is not configured so the endpoint is never open.
 * Account cleanup is destructive and stays opt-in via ENABLE_ACCOUNT_CLEANUP=true.
 */
export async function runScheduledTasksCron(req: Request, res: Response): Promise<void> {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    res.status(503).json({ error: 'CRON_SECRET is not configured' });
    return;
  }
  const header = req.headers.authorization || '';
  if (!safeEqual(header, `Bearer ${secret}`)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const published = await checkScheduledPublishing();
  let removedAccounts: number | null = null;
  if (process.env.ENABLE_ACCOUNT_CLEANUP === 'true') {
    removedAccounts = await cleanupUnverifiedAccounts();
  }

  res.json({ ok: true, published, removedAccounts });
}

/** POST /api/admin/scheduler/run: publish every scheduled item that is due, right now. */
export async function runSchedulerNow(req: AuthRequest, res: Response): Promise<void> {
  const published = await checkScheduledPublishing();
  await logAudit(req, {
    action: 'system.run_scheduler',
    targetType: 'Scheduler',
    summary: `Manually ran scheduled publishing (${published} item(s) published)`,
  });
  res.json({
    published,
    message:
      published > 0
        ? `Published ${published} scheduled item(s)`
        : 'No scheduled items were due for publishing',
  });
}
