import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Solution } from '../models/Solution';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { SiteSettings } from '../models/SiteSettings';
import { Banner } from '../models/Banner';
import { HomepageConfig } from '../models/HomepageConfig';
import { ContactMessage } from '../models/ContactMessage';
import { PageViewDaily } from '../models/PageViewDaily';
import { Subscriber } from '../models/Subscriber';
import { WebVitalsDaily } from '../models/WebVitalsDaily';
import { AuditLog } from '../models/AuditLog';
import { getLastNDaysIstKeys } from '../constants/badges';
import { logAudit } from '../utils/auditLogger';
import { clearApiCache } from '../services/scheduler';

export async function getDashboardStats(_req: AuthRequest, res: Response): Promise<void> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const last7Keys = getLastNDaysIstKeys(7);
  const last30Keys = getLastNDaysIstKeys(30);

  const [
    totalUsers,
    recentSignups,
    solutionCounts,
    chapterCounts,
    exerciseCounts,
    waitingForReview,
    recentlyUpdatedSolutions,
    totalSubscribers,
    unreadMessages,
    totalViewsAgg,
    topPages7d,
    topPages30d,
    topSubjects7d,
    topClasses7d,
    webVitalsRaw,
    recentAuditActivity,
  ] = await Promise.all([
    User.countDocuments({ isActive: true }),
    User.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Solution.aggregate([
      { $match: { deletedAt: null } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Chapter.aggregate([
      { $match: { deletedAt: null } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Exercise.aggregate([
      { $match: { deletedAt: null } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Solution.find({ status: 'in_review', deletedAt: null })
      .select('questionNumber exerciseId updatedAt')
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
    Solution.find({ deletedAt: null })
      .select('questionNumber exerciseId status updatedAt version')
      .sort({ updatedAt: -1 })
      .limit(6)
      .lean(),
    Subscriber.countDocuments({ status: { $in: ['active', 'subscribed'] } }),
    ContactMessage.countDocuments({ status: 'new' }),
    PageViewDaily.aggregate([{ $group: { _id: null, total: { $sum: '$count' } } }]),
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
  ]);

  const sumCountMap = (arr: Array<{ _id: string; count: number }>) =>
    arr.reduce((acc, curr) => ({ ...acc, [curr._id]: curr.count }), {} as Record<string, number>);

  const solMap = sumCountMap(solutionCounts);
  const chapMap = sumCountMap(chapterCounts);
  const exMap = sumCountMap(exerciseCounts);

  const webVitals = webVitalsRaw.map((row) => ({
    pageType: row._id.pageType as string,
    metric: row._id.metric as string,
    count: row.count as number,
    avg: row.count > 0 ? Number(((row.sum as number) / (row.count as number)).toFixed(2)) : 0,
    goodPct: row.count > 0 ? Math.round(((row.goodCount as number) / (row.count as number)) * 100) : 0,
  }));

  res.json({
    data: {
      totalUsers,
      totalSolutions: solMap.published || 0,
      totalChapters: chapMap.published || 0,
      totalExercises: exMap.published || 0,
      totalViews: Number(totalViewsAgg[0]?.total || 0),
      totalSubscribers,
      unreadMessages,
      recentSignups,
      contentCounts: {
        solutions: solMap,
        chapters: chapMap,
        exercises: exMap,
      },
      waitingForReview,
      recentlyUpdatedSolutions,
      inReviewItems: waitingForReview.map((w) => ({
        _id: String(w._id),
        type: 'Solution',
        title: `Question ${w.questionNumber}`,
        updatedAt: w.updatedAt,
      })),
      recentActivity: recentAuditActivity.map((a) => ({
        _id: String(a._id),
        action: a.action,
        targetType: a.targetType,
        summary: a.summary,
        timestamp: a.timestamp,
      })),
      analytics: {
        topPages7d: topPages7d.map((p) => ({ path: p._id, views: p.views, contentType: p.contentType })),
        topPages30d: topPages30d.map((p) => ({ path: p._id, views: p.views, contentType: p.contentType })),
        topSubjects: topSubjects7d.map((s) => ({ subjectSlug: s._id, views: s.views })),
        topClasses: topClasses7d.map((c) => ({ classSlug: c._id, views: c.views })),
        webVitals,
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
  let config = await HomepageConfig.findOne().lean();
  if (!config) {
    config = await HomepageConfig.create({
      sections: [
        { id: 'hero', name: 'Hero Section', enabled: true, order: 1 },
        { id: 'classes', name: 'Choose Your Class', enabled: true, order: 2 },
        { id: 'subjects', name: 'Subjects Grid', enabled: true, order: 3 },
        { id: 'boardSpecial', name: 'Board Special Strip', enabled: true, order: 4 },
        { id: 'popular', name: 'Popular Chapters', enabled: true, order: 5 },
        { id: 'why', name: 'Why Overtake', enabled: true, order: 6 },
        { id: 'stats', name: 'Stats Counter', enabled: true, order: 7 },
        { id: 'testimonials', name: 'Testimonials Carousel', enabled: true, order: 8 },
        { id: 'faqs', name: 'FAQ Accordion', enabled: true, order: 9 },
        { id: 'newsletter', name: 'Newsletter CTA', enabled: true, order: 10 },
      ],
      manualStats: { studentsCount: 0, solutionsCount: 0, chaptersCount: 0, isManual: false },
      faqs: [],
      testimonials: [],
    });
  }
  res.json({ data: config });
}

export async function updateHomepageConfig(req: AuthRequest, res: Response): Promise<void> {
  let config = await HomepageConfig.findOne();
  if (!config) {
    config = new HomepageConfig(req.body);
  } else {
    Object.assign(config, req.body);
  }
  await config.save();
  clearApiCache();

  await logAudit(req, {
    action: 'homepage.update',
    targetType: 'HomepageConfig',
    summary: 'Updated homepage section order, testimonials, FAQs, and stats',
  });

  res.json({ data: config, message: 'Homepage configuration saved' });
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
