import type { ScheduledTask } from 'node-cron';
import { Board } from '../models/Board';
import { ClassLevel } from '../models/ClassLevel';
import { Subject } from '../models/Subject';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { Solution } from '../models/Solution';
import { Subscriber } from '../models/Subscriber';
import { User } from '../models/User';
import { deleteUserCascade } from './accountService';
import { invalidateSitemapCache } from '../controllers/seoController';

let cacheVersion = 1;

export function getCacheVersion(): number {
  return cacheVersion;
}

export async function notifySsrRevalidate(): Promise<void> {
  if (
    process.env.NODE_ENV === 'test' &&
    !process.env.SSR_REVALIDATE_URL &&
    !process.env.FRONTEND_URL
  ) {
    return;
  }
  const ssrBase = (
    process.env.FRONTEND_URL ||
    process.env.SSR_REVALIDATE_URL ||
    process.env.CLIENT_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
  ).replace(/\/+$/, '');
  const secret = process.env.REVALIDATE_SECRET || 'overtake_revalidate_secret_dev';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    const revalidateUrl = new URL('/__revalidate', ssrBase).toString();
    await fetch(revalidateUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': secret,
      },
      body: JSON.stringify({ reason: 'content_mutation', cacheVersion }),
      signal: controller.signal,
    });
  } catch {
    // SSR server might not be running during standalone backend tests or startup
  } finally {
    clearTimeout(timeout);
  }
}

export function clearApiCache(): void {
  cacheVersion++;
  invalidateSitemapCache();
  void notifySsrRevalidate();
  if (process.env.NODE_ENV !== 'test') {
    console.log(`🧹 In-memory API & sitemap cache cleared (new version: ${cacheVersion})`);
  }
}

/**
 * Checks all content collections for scheduled items whose publishedAt timestamp has passed,
 * and publishes them automatically.
 */
export async function checkScheduledPublishing(): Promise<number> {
  const now = new Date();
  const filter = {
    status: 'scheduled' as const,
    publishedAt: { $lte: now },
    deletedAt: null,
  };

  const [bRes, clRes, subRes, chRes, exRes, solRes] = await Promise.all([
    Board.updateMany(filter, { $set: { status: 'published' } }),
    ClassLevel.updateMany(filter, { $set: { status: 'published' } }),
    Subject.updateMany(filter, { $set: { status: 'published' } }),
    Chapter.updateMany(filter, { $set: { status: 'published', contentUpdatedAt: now } }),
    Exercise.updateMany(filter, { $set: { status: 'published', contentUpdatedAt: now } }),
    Solution.updateMany(filter, { $set: { status: 'published', contentUpdatedAt: now } }),
  ]);

  const totalPublished =
    bRes.modifiedCount +
    clRes.modifiedCount +
    subRes.modifiedCount +
    chRes.modifiedCount +
    exRes.modifiedCount +
    solRes.modifiedCount;

  if (totalPublished > 0) {
    console.log(`⏰ Scheduled publisher: published ${totalPublished} pending item(s).`);
    clearApiCache();
  }

  return totalPublished;
}

export async function cleanupUnverifiedAccounts(
  cutoffDate: Date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
): Promise<number> {
  const staleUsers = await User.find({
    role: 'student',
    isEmailVerified: false,
    createdAt: { $lt: cutoffDate },
  })
    .select('_id')
    .limit(100)
    .lean();

  let removed = 0;
  for (const u of staleUsers) {
    await deleteUserCascade(String(u._id));
    removed += 1;
  }

  await Subscriber.deleteMany({
    status: 'pending',
    createdAt: { $lt: cutoffDate },
  });

  return removed;
}

// ------------------------------------------------------------------
// On-demand publishing for serverless runtimes (no long-lived cron process).
// Throttled per instance; concurrent callers share one in-flight run.
// ------------------------------------------------------------------
let lastOnDemandRunAt = 0;
let onDemandInFlight: Promise<number> | null = null;

export async function runScheduledPublishingIfDue(minIntervalMs = 60_000): Promise<number> {
  if (onDemandInFlight) return onDemandInFlight;
  if (Date.now() - lastOnDemandRunAt < minIntervalMs) return 0;
  lastOnDemandRunAt = Date.now();
  onDemandInFlight = checkScheduledPublishing()
    .catch((err) => {
      console.error('On-demand scheduled publishing failed:', err);
      return 0;
    })
    .finally(() => {
      onDemandInFlight = null;
    });
  return onDemandInFlight;
}

export function resetOnDemandSchedulerForTests(): void {
  lastOnDemandRunAt = 0;
  onDemandInFlight = null;
}

export type SchedulerMode = 'running' | 'on-demand';

export function getSchedulerMode(): SchedulerMode {
  return process.env.VERCEL ? 'on-demand' : 'running';
}

let schedulerJob: ScheduledTask | null = null;

export function startScheduler(): void {
  if (schedulerJob || process.env.VERCEL) return;
  const cron = require('node-cron') as typeof import('node-cron');

  schedulerJob = cron.schedule('* * * * *', async () => {
    try {
      await checkScheduledPublishing();
      await cleanupUnverifiedAccounts();
    } catch (err) {
      console.error('Error executing scheduled tasks:', err);
    }
  });

  console.log('⏰ Background content scheduler started (running every minute)');
}

export function stopScheduler(): void {
  if (schedulerJob) {
    schedulerJob.stop();
    schedulerJob = null;
  }
}
