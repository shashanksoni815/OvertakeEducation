import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { ClassLevel } from '../models/ClassLevel';
import { Subject } from '../models/Subject';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { Redirect } from '../models/Redirect';
import { logAudit } from '../utils/auditLogger';
import { notifySsrRevalidate } from '../services/scheduler';

interface CachedSitemap {
  xml: string;
  generatedAt: number;
}

const sitemapCache = new Map<string, CachedSitemap>();

export function invalidateSitemapCache(): void {
  sitemapCache.clear();
}

function getSiteUrl(): string {
  const raw =
    process.env.SITE_URL ||
    process.env.CLIENT_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');
  return raw.replace(/\/+$/, '');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function publishedFilter() {
  return {
    status: 'published' as const,
    deletedAt: null,
    publishedAt: { $lte: new Date() },
    noindex: { $ne: true },
  };
}

function toIsoDate(d?: Date | string | null): string {
  if (!d) return new Date().toISOString();
  const parsed = d instanceof Date ? d : new Date(d);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function buildUrlsetXml(entries: Array<{ loc: string; lastmod?: string }>): string {
  // Google sitemap limits: max 50,000 URLs per file
  const capped = entries.slice(0, 50_000);
  const items = capped
    .map((e) => {
      const lastmodTag = e.lastmod ? `<lastmod>${escapeXml(e.lastmod)}</lastmod>` : '';
      return `  <url><loc>${escapeXml(e.loc)}</loc>${lastmodTag}</url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>`;
}

export async function generateSitemapIndexXml(): Promise<string> {
  const cached = sitemapCache.get('index');
  if (cached) return cached.xml;

  const siteUrl = getSiteUrl();
  const classes = await ClassLevel.find(publishedFilter())
    .select('level slug updatedAt publishedAt')
    .sort({ level: 1 })
    .lean();

  const latestChapters = await Chapter.find(publishedFilter())
    .select('classSlug contentUpdatedAt updatedAt publishedAt')
    .sort({ updatedAt: -1 })
    .lean();

  const latestByClass = new Map<string, string>();
  for (const ch of latestChapters) {
    if (!latestByClass.has(ch.classSlug)) {
      latestByClass.set(ch.classSlug, toIsoDate(ch.contentUpdatedAt || ch.updatedAt || ch.publishedAt));
    }
  }

  const sitemaps: Array<{ loc: string; lastmod: string }> = [
    {
      loc: `${siteUrl}/sitemaps/pages.xml`,
      lastmod: classes[0] ? toIsoDate(classes[0].updatedAt || classes[0].publishedAt) : new Date().toISOString(),
    },
  ];

  for (const c of classes) {
    sitemaps.push({
      loc: `${siteUrl}/sitemaps/class-${c.level}.xml`,
      lastmod: latestByClass.get(c.slug) || toIsoDate(c.updatedAt || c.publishedAt),
    });
  }

  const items = sitemaps
    .map((s) => `  <sitemap><loc>${escapeXml(s.loc)}</loc><lastmod>${escapeXml(s.lastmod)}</lastmod></sitemap>`)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>`;
  sitemapCache.set('index', { xml, generatedAt: Date.now() });
  return xml;
}

export async function generatePagesSitemapXml(): Promise<string> {
  const cached = sitemapCache.get('pages');
  if (cached) return cached.xml;

  const siteUrl = getSiteUrl();
  const staticPaths = [
    '/',
    '/ncert-solutions',
    '/about',
    '/contact',
    '/privacy',
    '/terms',
    '/cookies',
    '/parents',
    '/disclaimer',
    '/sitemap',
  ];

  const classes = await ClassLevel.find(publishedFilter())
    .select('slug updatedAt publishedAt')
    .sort({ level: 1 })
    .lean();

  const latestClassDate = classes[0]
    ? toIsoDate(classes[0].updatedAt || classes[0].publishedAt)
    : new Date().toISOString();

  const entries: Array<{ loc: string; lastmod?: string }> = staticPaths.map((p) => ({
    loc: `${siteUrl}${p === '/' ? '/' : p}`,
    lastmod: latestClassDate,
  }));

  for (const c of classes) {
    entries.push({
      loc: `${siteUrl}/ncert-solutions/${c.slug}`,
      lastmod: toIsoDate(c.updatedAt || c.publishedAt),
    });
  }

  const xml = buildUrlsetXml(entries);
  sitemapCache.set('pages', { xml, generatedAt: Date.now() });
  return xml;
}

export async function generateClassSitemapXml(levelNum: number): Promise<string | null> {
  const cacheKey = `class-${levelNum}`;
  const cached = sitemapCache.get(cacheKey);
  if (cached) return cached.xml;

  const filter = publishedFilter();
  const classItem = await ClassLevel.findOne({ level: levelNum, ...filter })
    .select('slug updatedAt publishedAt')
    .lean();

  if (!classItem) return null;

  const [subjects, chapters, exercises] = await Promise.all([
    Subject.find({ classSlug: classItem.slug, ...filter })
      .select('slug updatedAt publishedAt')
      .sort({ order: 1, slug: 1 })
      .lean(),
    Chapter.find({ classSlug: classItem.slug, ...filter })
      .select('slug subjectSlug contentUpdatedAt updatedAt publishedAt')
      .sort({ chapterNumber: 1, order: 1 })
      .lean(),
    Exercise.find({ classSlug: classItem.slug, ...filter })
      .select('slug subjectSlug chapterSlug contentUpdatedAt updatedAt publishedAt')
      .sort({ order: 1, slug: 1 })
      .lean(),
  ]);

  const siteUrl = getSiteUrl();
  const entries: Array<{ loc: string; lastmod?: string }> = [];

  const validSubjects = new Set<string>();
  for (const sub of subjects) {
    validSubjects.add(sub.slug);
    entries.push({
      loc: `${siteUrl}/ncert-solutions/${classItem.slug}/${sub.slug}`,
      lastmod: toIsoDate(sub.updatedAt || sub.publishedAt),
    });
  }

  const validChapters = new Set<string>();
  for (const ch of chapters) {
    if (!validSubjects.has(ch.subjectSlug)) continue;
    validChapters.add(`${ch.subjectSlug}/${ch.slug}`);
    entries.push({
      loc: `${siteUrl}/ncert-solutions/${classItem.slug}/${ch.subjectSlug}/${ch.slug}`,
      lastmod: toIsoDate(ch.contentUpdatedAt || ch.updatedAt || ch.publishedAt),
    });
  }

  for (const ex of exercises) {
    if (!validChapters.has(`${ex.subjectSlug}/${ex.chapterSlug}`)) continue;
    entries.push({
      loc: `${siteUrl}/ncert-solutions/${classItem.slug}/${ex.subjectSlug}/${ex.chapterSlug}/${ex.slug}`,
      lastmod: toIsoDate(ex.contentUpdatedAt || ex.updatedAt || ex.publishedAt),
    });
  }

  const xml = buildUrlsetXml(entries);
  sitemapCache.set(cacheKey, { xml, generatedAt: Date.now() });
  return xml;
}

export async function getSitemapIndex(_req: Request, res: Response): Promise<void> {
  const xml = await generateSitemapIndexXml();
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.send(xml);
}

export async function getPagesSitemap(_req: Request, res: Response): Promise<void> {
  const xml = await generatePagesSitemapXml();
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.send(xml);
}

export async function getClassSitemap(req: Request, res: Response): Promise<void> {
  const rawLevel = String(req.params.level || '').replace(/\.xml$/i, '');
  const levelNum = parseInt(rawLevel, 10);
  if (Number.isNaN(levelNum) || levelNum < 1 || levelNum > 12) {
    res.status(404).type('text/plain').send('Sitemap not found');
    return;
  }

  const xml = await generateClassSitemapXml(levelNum);
  if (!xml) {
    res.status(404).type('text/plain').send('Sitemap not found');
    return;
  }

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.send(xml);
}

export async function getRedirectsList(_req: Request, res: Response): Promise<void> {
  const redirects = await Redirect.find().select('fromPath toPath statusCode -_id').lean();
  res.setHeader('Cache-Control', 'no-cache');
  res.json({ data: redirects });
}

export async function getHtmlSitemapTree(_req: Request, res: Response): Promise<void> {
  const filter = publishedFilter();
  const [classes, subjects, chapters] = await Promise.all([
    ClassLevel.find(filter).select('level slug label').sort({ level: 1 }).lean(),
    Subject.find(filter).select('name slug classSlug color order').sort({ order: 1, name: 1 }).lean(),
    Chapter.find(filter)
      .select('title slug chapterNumber classSlug subjectSlug')
      .sort({ chapterNumber: 1, order: 1 })
      .lean(),
  ]);

  const tree = classes.map((c) => {
    const classSubjects = subjects
      .filter((s) => s.classSlug === c.slug)
      .map((s) => ({
        ...s,
        chapters: chapters.filter((ch) => ch.classSlug === c.slug && ch.subjectSlug === s.slug),
      }));
    return {
      ...c,
      subjects: classSubjects,
    };
  });

  res.setHeader('Cache-Control', 'public, max-age=120');
  res.json({ data: tree });
}

export async function regenerateSitemaps(req: AuthRequest, res: Response): Promise<void> {
  invalidateSitemapCache();
  await generateSitemapIndexXml();
  await generatePagesSitemapXml();

  const classes = await ClassLevel.find(publishedFilter()).select('level').sort({ level: 1 }).lean();
  for (const c of classes) {
    await generateClassSitemapXml(c.level);
  }

  await notifySsrRevalidate();

  await logAudit(req, {
    action: 'seo.regenerate_sitemap',
    targetType: 'Sitemap',
    summary: `Regenerated XML sitemaps for ${classes.length} published class levels`,
  });

  res.json({
    message: `Regenerated sitemap index and ${classes.length + 1} child sitemap files`,
    classesCount: classes.length,
  });
}
