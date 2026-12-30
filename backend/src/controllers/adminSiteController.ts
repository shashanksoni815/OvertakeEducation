import { Response } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Solution } from '../models/Solution';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { SiteSettings } from '../models/SiteSettings';
import { Banner } from '../models/Banner';
import { HomepageConfig } from '../models/HomepageConfig';
import {
  FEATURE_ICON_NAMES,
  HOMEPAGE_SECTION_DEFS,
  HOMEPAGE_SECTION_IDS,
  normalizeHomepage,
} from '../utils/homepageDefaults';
import { ContactMessage } from '../models/ContactMessage';
import { PageViewDaily } from '../models/PageViewDaily';
import { Subscriber } from '../models/Subscriber';
import { WebVitalsDaily } from '../models/WebVitalsDaily';
import { AuditLog } from '../models/AuditLog';
import { QuizQuestion } from '../models/QuizQuestion';
import { Media } from '../models/Media';
import { ExamDate } from '../models/ExamDate';
import { getLastNDaysIstKeys } from '../constants/badges';
import { logAudit } from '../utils/auditLogger';
import { clearApiCache, getCacheVersion, getSchedulerMode } from '../services/scheduler';

type StatusCountRow = { _id: string; count: number };

const toCountMap = (arr: StatusCountRow[]): Record<string, number> =>
  arr.reduce<Record<string, number>>((acc, curr) => {
    acc[curr._id] = curr.count;
    return acc;
  }, {});

const statusCountsPipeline = [
  { $match: { deletedAt: null } },
  { $group: { _id: '$status', count: { $sum: 1 } } },
];

export async function getDashboardStats(_req: AuthRequest, res: Response): Promise<void> {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const last7Keys = getLastNDaysIstKeys(7);
  const last14Keys = getLastNDaysIstKeys(14);
  const last30Keys = getLastNDaysIstKeys(30);
  const prev7Keys = last14Keys.slice(0, 7);
  const scheduledFilter = { status: 'scheduled' as const, deletedAt: null, publishedAt: { $gt: now } };

  const [
    totalUsers,
    signupsRaw,
    solutionCounts,
    chapterCounts,
    exerciseCounts,
    quizCounts,
    waitingForReview,
    recentlyUpdatedSolutions,
    totalSubscribers,
    pendingSubscribers,
    unreadMessages,
    totalViewsAgg,
    viewsDailyRaw,
    topPages7d,
    topPages30d,
    topSubjects30d,
    topClasses30d,
    webVitalsRaw,
    recentAuditActivity,
    usersByRoleRaw,
    inactiveUsers,
    unverifiedUsers,
    newUsers7d,
    mediaCount,
    activeBanners,
    upcomingExamDates,
    scheduledSolutions,
    scheduledChapters,
    scheduledExercises,
  ] = await Promise.all([
    User.countDocuments({ isActive: { $ne: false } }),
    User.aggregate<StatusCountRow>([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Solution.aggregate<StatusCountRow>(statusCountsPipeline),
    Chapter.aggregate<StatusCountRow>(statusCountsPipeline),
    Exercise.aggregate<StatusCountRow>(statusCountsPipeline),
    QuizQuestion.aggregate<StatusCountRow>(statusCountsPipeline),
    Solution.find({ status: 'in_review', deletedAt: null })
      .select('questionNumber questionText exerciseId updatedAt')
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
    Solution.find({ deletedAt: null })
      .select('questionNumber exerciseId status updatedAt version')
      .sort({ updatedAt: -1 })
      .limit(6)
      .lean(),
    Subscriber.countDocuments({ status: { $in: ['active', 'subscribed'] } }),
    Subscriber.countDocuments({ status: 'pending' }),
    ContactMessage.countDocuments({ status: 'new' }),
    PageViewDaily.aggregate([{ $group: { _id: null, total: { $sum: '$count' } } }]),
    PageViewDaily.aggregate<StatusCountRow>([
      { $match: { dateKey: { $in: last14Keys } } },
      { $group: { _id: '$dateKey', count: { $sum: '$count' } } },
    ]),
    PageViewDaily.aggregate([
      { $match: { dateKey: { $in: last7Keys } } },
      { $group: { _id: '$path', views: { $sum: '$count' }, contentType: { $first: '$contentType' } } },
      { $sort: { views: -1 } },
      { $limit: 8 },
    ]),
    PageViewDaily.aggregate([
      { $match: { dateKey: { $in: last30Keys } } },
      { $group: { _id: '$path', views: { $sum: '$count' }, contentType: { $first: '$contentType' } } },
      { $sort: { views: -1 } },
      { $limit: 8 },
    ]),
    PageViewDaily.aggregate([
      { $match: { dateKey: { $in: last30Keys }, subjectSlug: { $exists: true, $ne: null } } },
      { $group: { _id: '$subjectSlug', views: { $sum: '$count' } } },
      { $sort: { views: -1 } },
      { $limit: 6 },
    ]),
    PageViewDaily.aggregate([
      { $match: { dateKey: { $in: last30Keys }, classSlug: { $exists: true, $ne: null } } },
      { $group: { _id: '$classSlug', views: { $sum: '$count' } } },
      { $sort: { views: -1 } },
      { $limit: 7 },
    ]),
    WebVitalsDaily.aggregate([
      { $match: { dateKey: { $in: last7Keys } } },
      {
        $group: {
          _id: { pageType: '$pageType', metric: '$metric' },
          count: { $sum: '$count' },
          sum: { $sum: '$sum' },
          goodCount: { $sum: '$goodCount' },
        },
      },
      { $sort: { '_id.pageType': 1, '_id.metric': 1 } },
    ]),
    AuditLog.find().sort({ timestamp: -1 }).limit(8).lean(),
    User.aggregate<StatusCountRow>([
      { $match: { isActive: { $ne: false } } },
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]),
    User.countDocuments({ isActive: false }),
    User.countDocuments({ isActive: { $ne: false }, isEmailVerified: { $ne: true } }),
    User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    Media.countDocuments({ deletedAt: null }),
    Banner.countDocuments({
      enabled: true,
      $and: [
        { $or: [{ startsAt: null }, { startsAt: { $exists: false } }, { startsAt: { $lte: now } }] },
        { $or: [{ endsAt: null }, { endsAt: { $exists: false } }, { endsAt: { $gte: now } }] },
      ],
    }),
    ExamDate.countDocuments({ enabled: true, examDate: { $gte: now } }),
    Solution.find(scheduledFilter).select('questionNumber exerciseId publishedAt').sort({ publishedAt: 1 }).limit(6).lean(),
    Chapter.find(scheduledFilter).select('title classSlug subjectSlug publishedAt').sort({ publishedAt: 1 }).limit(6).lean(),
    Exercise.find(scheduledFilter).select('title classSlug subjectSlug chapterSlug publishedAt').sort({ publishedAt: 1 }).limit(6).lean(),
  ]);

  // Resolve exercise context (class / subject / chapter / title) for solutions shown on the dashboard
  const exerciseIds = [
    ...new Set(
      [...waitingForReview, ...scheduledSolutions].map((s) => String(s.exerciseId)).filter(Boolean)
    ),
  ];
  const exerciseDocs = exerciseIds.length
    ? await Exercise.find({ _id: { $in: exerciseIds } })
        .select('title classSlug subjectSlug chapterSlug')
        .lean()
    : [];
  const exerciseById = new Map(exerciseDocs.map((e) => [String(e._id), e]));
  const exerciseContext = (exerciseId: unknown): string => {
    const ex = exerciseById.get(String(exerciseId));
    return ex ? `${ex.classSlug} › ${ex.subjectSlug} › ${ex.title}` : '';
  };

  const solMap = toCountMap(solutionCounts);
  const chapMap = toCountMap(chapterCounts);
  const exMap = toCountMap(exerciseCounts);
  const quizMap = toCountMap(quizCounts);
  const usersByRole = toCountMap(usersByRoleRaw);

  const signupsByDay = new Map(signupsRaw.map((r) => [r._id, r.count]));
  const viewsByDay = new Map(viewsDailyRaw.map((r) => [r._id, r.count]));
  const sumKeys = (keys: string[]) => keys.reduce((acc, k) => acc + (viewsByDay.get(k) || 0), 0);

  const webVitals = webVitalsRaw.map((row) => ({
    pageType: row._id.pageType as string,
    metric: row._id.metric as string,
    count: row.count as number,
    avg: row.count > 0 ? Number(((row.sum as number) / (row.count as number)).toFixed(2)) : 0,
    goodPct: row.count > 0 ? Math.round(((row.goodCount as number) / (row.count as number)) * 100) : 0,
  }));

  const upcomingScheduled = [
    ...scheduledSolutions.map((s) => ({
      _id: String(s._id),
      type: 'Solution',
      title: `Question ${s.questionNumber}`,
      context: exerciseContext(s.exerciseId),
      publishedAt: s.publishedAt,
    })),
    ...scheduledChapters.map((c) => ({
      _id: String(c._id),
      type: 'Chapter',
      title: c.title,
      context: `${c.classSlug} › ${c.subjectSlug}`,
      publishedAt: c.publishedAt,
    })),
    ...scheduledExercises.map((e) => ({
      _id: String(e._id),
      type: 'Exercise',
      title: e.title,
      context: `${e.classSlug} › ${e.subjectSlug} › ${e.chapterSlug}`,
      publishedAt: e.publishedAt,
    })),
  ]
    .sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime())
    .slice(0, 8);

  const storageConfigured =
    Boolean(process.env.CLOUDINARY_CLOUD_NAME) &&
    Boolean(process.env.CLOUDINARY_API_KEY) &&
    Boolean(process.env.CLOUDINARY_API_SECRET);

  res.json({
    data: {
      totalUsers,
      totalSolutions: solMap.published || 0,
      totalChapters: chapMap.published || 0,
      totalExercises: exMap.published || 0,
      totalQuizQuestions: quizMap.published || 0,
      totalViews: Number(totalViewsAgg[0]?.total || 0),
      totalSubscribers,
      pendingSubscribers,
      unreadMessages,
      mediaCount,
      activeBanners,
      upcomingExamDates,
      recentSignups: signupsRaw,
      signupsDaily: last30Keys.map((date) => ({ date, count: signupsByDay.get(date) || 0 })),
      viewsDaily: last14Keys.map((date) => ({ date, count: viewsByDay.get(date) || 0 })),
      views7d: sumKeys(last7Keys),
      viewsPrev7d: sumKeys(prev7Keys),
      users: {
        byRole: usersByRole,
        inactive: inactiveUsers,
        unverified: unverifiedUsers,
        new7d: newUsers7d,
      },
      contentCounts: {
        solutions: solMap,
        chapters: chapMap,
        exercises: exMap,
        quizQuestions: quizMap,
      },
      waitingForReview,
      recentlyUpdatedSolutions,
      inReviewItems: waitingForReview.map((w) => ({
        _id: String(w._id),
        type: 'Solution',
        title: `Question ${w.questionNumber}`,
        context: exerciseContext(w.exerciseId),
        updatedAt: w.updatedAt,
      })),
      upcomingScheduled,
      recentActivity: recentAuditActivity.map((a) => ({
        _id: String(a._id),
        action: a.action,
        targetType: a.targetType,
        summary: a.summary,
        actor: { name: a.actor?.name, email: a.actor?.email, role: a.actor?.role },
        timestamp: a.timestamp,
      })),
      analytics: {
        topPages7d: topPages7d.map((p) => ({ path: p._id, views: p.views, contentType: p.contentType })),
        topPages30d: topPages30d.map((p) => ({ path: p._id, views: p.views, contentType: p.contentType })),
        topSubjects: topSubjects30d.map((s) => ({ subjectSlug: s._id, views: s.views })),
        topClasses: topClasses30d.map((c) => ({ classSlug: c._id, views: c.views })),
        webVitals,
      },
      system: {
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        environment: process.env.NODE_ENV || 'development',
        runtime: process.env.VERCEL ? 'vercel' : 'node',
        nodeVersion: process.version,
        uptimeSeconds: Math.round(process.uptime()),
        storage: storageConfigured ? 'cloudinary' : 'local',
        email: process.env.SMTP_HOST ? 'smtp' : 'console',
        scheduler: getSchedulerMode(),
        cacheVersion: getCacheVersion(),
        serverTime: now.toISOString(),
      },
    },
  });
}

// ==========================================
// SITE SETTINGS
// ==========================================

export async function getSiteSettings(_req: AuthRequest, res: Response): Promise<void> {
  let settings = await SiteSettings.findOne().lean();
  if (!settings) {
    settings = await SiteSettings.create({});
  }
  res.json({ data: settings });
}

const SiteSettingsUpdateSchema = z.object({
  popupEnabled: z.boolean(),
  popupDelaySeconds: z.number().int().min(1).max(120),
  popupCooldownHours: z.number().int().min(1).max(720),
  popupHeadline: z.string().min(1),
  popupBenefits: z.array(z.string().min(1)).min(1),
  sameAs: z.array(z.string().url()).optional(),
  ogDefaultImage: z.string().optional(),
});

export async function updateSiteSettings(req: AuthRequest, res: Response): Promise<void> {
  const data = SiteSettingsUpdateSchema.parse(req.body);

  let settings = await SiteSettings.findOne();
  if (!settings) {
    settings = new SiteSettings(data);
  } else {
    Object.assign(settings, data);
  }
  await settings.save();
  clearApiCache();

  await logAudit(req, {
    action: 'settings.update',
    targetType: 'SiteSettings',
    summary: 'Updated popup and global site settings',
    details: data,
  });

  res.json({ data: settings, message: 'Settings saved successfully' });
}

// ==========================================
// BANNERS
// ==========================================

export async function listBanners(_req: AuthRequest, res: Response): Promise<void> {
  const banners = await Banner.find().sort({ createdAt: -1 }).lean();
  res.json({ data: banners });
}

const BannerSchema = z.object({
  text: z.string().min(1),
  linkUrl: z.string().optional(),
  linkLabel: z.string().optional(),
  style: z.enum(['info', 'warning', 'success', 'accent']).default('accent'),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
  enabled: z.boolean().default(true),
});

export async function saveBanner(req: AuthRequest, res: Response): Promise<void> {
  const id = req.params.id ? String(req.params.id) : undefined;
  const data = BannerSchema.parse(req.body);

  const payload: any = {
    ...data,
    startsAt: data.startsAt ? new Date(data.startsAt) : undefined,
    endsAt: data.endsAt ? new Date(data.endsAt) : undefined,
  };

  let banner;
  if (id) {
    banner = await Banner.findByIdAndUpdate(id, payload, { new: true });
    await logAudit(req, { action: 'banner.update', targetType: 'Banner', targetId: id, summary: `Updated banner: ${data.text}` });
  } else {
    banner = await Banner.create(payload);
    await logAudit(req, { action: 'banner.create', targetType: 'Banner', targetId: banner._id.toString(), summary: `Created banner: ${data.text}` });
  }

  clearApiCache();
  res.json({ data: banner, message: 'Banner saved successfully' });
}

export async function deleteBanner(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  await Banner.findByIdAndDelete(id);
  clearApiCache();
  await logAudit(req, { action: 'banner.delete', targetType: 'Banner', targetId: id, summary: 'Deleted banner' });
  res.json({ message: 'Banner deleted successfully' });
}

// ==========================================
// HOMEPAGE CONFIG
// ==========================================

export async function getHomepageConfig(_req: AuthRequest, res: Response): Promise<void> {
  const config = await HomepageConfig.findOne().lean();
  res.json({
    data: {
      ...normalizeHomepage(config),
      sectionCatalog: HOMEPAGE_SECTION_DEFS,
      featureIcons: FEATURE_ICON_NAMES,
      updatedAt: config?.updatedAt ?? null,
    },
  });
}

const safeUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('/') || /^https:\/\//i.test(v), {
    message: 'Must be a site path starting with / or an https:// URL',
  });

const HomepageUpdateSchema = z
  .object({
    sections: z
      .array(
        z.object({
          id: z.string().min(1).max(40),
          enabled: z.boolean(),
          order: z.number().int().min(0).max(100).optional(),
          title: z.string().trim().max(160).optional(),
          subtitle: z.string().trim().max(400).optional(),
        })
      )
      .max(30)
      .optional(),
    hero: z
      .object({
        badge: z.string().trim().max(120),
        titleLine1: z.string().trim().min(1, 'Hero headline is required').max(120),
        titleLine2: z.string().trim().max(120),
        subtitle: z.string().trim().max(400),
        searchPlaceholder: z.string().trim().max(160),
        primaryCtaLabel: z.string().trim().min(1).max(60),
        secondaryCtaLabel: z.string().trim().max(60),
        secondaryCtaUrl: safeUrl,
        trustPills: z.array(z.string().trim().min(1).max(80)).max(6),
        showPreviewCard: z.boolean(),
      })
      .partial()
      .optional(),
    features: z
      .array(
        z.object({
          title: z.string().trim().min(1, 'Feature title is required').max(80),
          description: z.string().trim().max(300),
          iconName: z.enum(FEATURE_ICON_NAMES),
          color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value like #4F46E5'),
          enabled: z.boolean(),
        })
      )
      .max(12)
      .optional(),
    manualStats: z
      .object({
        studentsCount: z.number().int().min(0),
        solutionsCount: z.number().int().min(0),
        chaptersCount: z.number().int().min(0),
        exercisesCount: z.number().int().min(0),
        isManual: z.boolean(),
      })
      .partial()
      .optional(),
    faqs: z
      .array(
        z.object({
          question: z.string().trim().min(1, 'FAQ question is required').max(300),
          answer: z.string().trim().min(1, 'FAQ answer is required').max(2000),
          enabled: z.boolean(),
        })
      )
      .max(30)
      .optional(),
    testimonials: z
      .array(
        z.object({
          name: z.string().trim().min(1, 'Testimonial name is required').max(80),
          role: z.string().trim().min(1, 'Testimonial role is required').max(120),
          quote: z.string().trim().min(1, 'Testimonial quote is required').max(600),
          avatarUrl: safeUrl.optional(),
          rating: z.number().int().min(1).max(5).optional(),
          enabled: z.boolean(),
        })
      )
      .max(30)
      .optional(),
  })
  .strict();

export async function updateHomepageConfig(req: AuthRequest, res: Response): Promise<void> {
  const body = HomepageUpdateSchema.parse(req.body);
  const config = (await HomepageConfig.findOne()) ?? new HomepageConfig({});
  const current = normalizeHomepage(config.toObject());

  if (body.sections) {
    const known = new Set<string>(HOMEPAGE_SECTION_IDS);
    // Normalize through the same merge so unknown ids are dropped and missing ones appended
    const merged = normalizeHomepage({
      sections: body.sections
        .filter((s) => known.has(s.id))
        .map((s, i) => ({ ...s, order: s.order ?? i + 1 })),
    }).sections;
    config.sections = merged.map(({ id, name, enabled, order, title, subtitle }) => ({
      id,
      name,
      enabled,
      order,
      title,
      subtitle,
    })) as any;
  } else if (!config.sections?.length) {
    config.sections = current.sections as any;
  }

  if (body.hero) config.hero = { ...current.hero, ...body.hero };
  if (body.features) {
    config.features = body.features as any;
    config.featuresCustomized = true;
  }
  if (body.faqs) {
    config.faqs = body.faqs as any;
    config.faqsCustomized = true;
  }
  if (body.testimonials) config.testimonials = body.testimonials as any;
  if (body.manualStats) config.manualStats = { ...current.manualStats, ...body.manualStats };

  await config.save();
  clearApiCache();

  const changed = Object.keys(body);
  await logAudit(req, {
    action: 'homepage.update',
    targetType: 'HomepageConfig',
    summary: `Updated homepage: ${changed.join(', ') || 'no fields'}`,
  });

  res.json({
    data: { ...normalizeHomepage(config.toObject()), updatedAt: config.updatedAt },
    message: 'Homepage configuration saved',
  });
}

// ==========================================
// MESSAGES & SUBSCRIBERS
// ==========================================

export async function listContactMessages(req: AuthRequest, res: Response): Promise<void> {
  const { status, page = '1', limit = '20' } = req.query as {
    status?: string;
    page?: string;
    limit?: string;
  };

  const filter: any = {};
  if (status) filter.status = status;

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [messages, total] = await Promise.all([
    ContactMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    ContactMessage.countDocuments(filter),
  ]);

  res.json({
    data: messages,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  });
}

export async function updateMessageStatus(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { status } = req.body as { status: 'new' | 'read' | 'resolved' };
  const message = await ContactMessage.findByIdAndUpdate(id, { status }, { new: true });
  res.json({ data: message, message: `Message marked as ${status}` });
}

export async function deleteContactMessage(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  await ContactMessage.findByIdAndDelete(id);
  res.json({ message: 'Message deleted' });
}

export async function listSubscribers(req: AuthRequest, res: Response): Promise<void> {
  const { page = '1', limit = '50' } = req.query as { page?: string; limit?: string };
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [subscribers, total] = await Promise.all([
    Subscriber.find().sort({ consentAt: -1 }).skip(skip).limit(limitNum).lean(),
    Subscriber.countDocuments(),
  ]);

  res.json({
    data: subscribers,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  });
}

export async function exportSubscribersCsv(_req: AuthRequest, res: Response): Promise<void> {
  const subscribers = await Subscriber.find().sort({ consentAt: -1 }).lean();
  let csv = 'email,consentAt,source,status\n';
  for (const s of subscribers) {
    csv += `"${s.email}","${new Date(s.consentAt).toISOString()}","${s.source}","${s.status}"\n`;
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="subscribers.csv"');
  res.send(csv);
}

// ==========================================
// AUDIT LOGS & CACHE
// ==========================================

export async function listAuditLogs(req: AuthRequest, res: Response): Promise<void> {
  const { action, targetType, page = '1', limit = '30' } = req.query as {
    action?: string;
    targetType?: string;
    page?: string;
    limit?: string;
  };

  const filter: any = {};
  if (action) filter.action = action;
  if (targetType) filter.targetType = targetType;

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ timestamp: -1 }).skip(skip).limit(limitNum).lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    data: logs,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  });
}

export async function handleClearCache(req: AuthRequest, res: Response): Promise<void> {
  clearApiCache();
  await logAudit(req, {
    action: 'system.clear_cache',
    targetType: 'Cache',
    summary: 'Manually cleared in-memory API cache',
  });
  res.json({ message: 'API cache flushed successfully' });
}
