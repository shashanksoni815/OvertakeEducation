import { Request, Response } from 'express';
import { z } from 'zod';
import { getIstDateKey } from '../constants/badges';
import { PageViewDaily } from '../models/PageViewDaily';
import { WebVitalsDaily } from '../models/WebVitalsDaily';

const BOT_UA_REGEX =
  /(bot|crawler|spider|slurp|bingpreview|lighthouse|headlesschrome|prerender|curl|wget|python-requests|go-http-client)/i;

export function isObviousBot(userAgent?: string): boolean {
  if (!userAgent) return true;
  return BOT_UA_REGEX.test(userAgent);
}

function parseBeaconBody(req: Request): unknown {
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

const PageViewSchema = z.object({
  path: z.string().trim().min(1).max(240),
  contentType: z.enum(['class', 'subject', 'chapter', 'exercise', 'other']),
  classSlug: z.string().trim().max(64).optional(),
  subjectSlug: z.string().trim().max(64).optional(),
  contentId: z.string().trim().max(64).optional(),
});

export async function recordPageView(req: Request, res: Response): Promise<void> {
  // User-Agent is inspected strictly transiently for bot filtering and never stored
  if (isObviousBot(req.headers['user-agent'])) {
    res.status(204).end();
    return;
  }

  const parsed = PageViewSchema.safeParse(parseBeaconBody(req));
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pageview payload' });
    return;
  }

  const { path, contentType, classSlug, subjectSlug, contentId } = parsed.data;
  if (!path.startsWith('/ncert-solutions')) {
    res.status(204).end();
    return;
  }

  const dateKey = getIstDateKey();

  await PageViewDaily.findOneAndUpdate(
    { path: path.toLowerCase(), dateKey },
    {
      $setOnInsert: {
        contentType,
        ...(classSlug ? { classSlug: classSlug.toLowerCase() } : {}),
        ...(subjectSlug ? { subjectSlug: subjectSlug.toLowerCase() } : {}),
        ...(contentId ? { contentId } : {}),
      },
      $inc: { count: 1 },
    },
    { upsert: true }
  );

  res.status(204).end();
}

const WebVitalSchema = z.object({
  pageType: z.enum(['home', 'class', 'subject', 'chapter', 'exercise', 'dashboard', 'other']),
  metric: z.enum(['LCP', 'INP', 'CLS']),
  value: z.number().min(0).max(60000),
  rating: z.enum(['good', 'needs-improvement', 'poor']).optional(),
});

export async function recordWebVital(req: Request, res: Response): Promise<void> {
  if (isObviousBot(req.headers['user-agent'])) {
    res.status(204).end();
    return;
  }

  const parsed = WebVitalSchema.safeParse(parseBeaconBody(req));
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid web vital payload' });
    return;
  }

  const { pageType, metric, value, rating } = parsed.data;
  const dateKey = getIstDateKey();
  const bucketInc =
    rating === 'poor'
      ? { poorCount: 1 }
      : rating === 'needs-improvement'
        ? { needsImprovementCount: 1 }
        : { goodCount: 1 };

  await WebVitalsDaily.findOneAndUpdate(
    { pageType, metric, dateKey },
    {
      $inc: {
        count: 1,
        sum: value,
        ...bucketInc,
      },
    },
    { upsert: true }
  );

  res.status(204).end();
}
