import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/index';
import { Chapter } from '../src/models/Chapter';
import { Exercise } from '../src/models/Exercise';
import { ClassLevel } from '../src/models/ClassLevel';
import { Subject } from '../src/models/Subject';

describe('Backend Phase 5 SEO, Sitemaps, Redirects & Query Index Tests', () => {
  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/overtake_education');
    }
  });

  it('GET /api/seo/sitemap.xml returns valid XML sitemapindex', async () => {
    const res = await request(app).get('/api/seo/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('xml');
    expect(res.text).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(res.text).toContain('/sitemaps/pages.xml');
    expect(res.text).toContain('/sitemaps/class-10.xml');
  });

  it('GET /api/seo/sitemaps/class-10.xml contains published indexable URLs and omits changefreq/priority & noindex/draft items', async () => {
    const sub = await Subject.findOne({ classSlug: 'class-10', slug: 'maths' });
    const cls = await ClassLevel.findOne({ slug: 'class-10' });
    expect(sub).toBeTruthy();
    expect(cls).toBeTruthy();

    // Create a temporary noindex chapter and draft chapter to verify exclusion
    await Chapter.deleteMany({ slug: { $in: ['temp-noindex-ch', 'temp-draft-ch'] } });
    await Chapter.create([
      {
        title: 'Temp Noindex Chapter',
        slug: 'temp-noindex-ch',
        chapterNumber: 98,
        subjectId: sub!._id,
        classLevelId: cls!._id,
        classSlug: 'class-10',
        subjectSlug: 'maths',
        status: 'published',
        noindex: true,
        publishedAt: new Date(),
        deletedAt: null,
      },
      {
        title: 'Temp Draft Chapter',
        slug: 'temp-draft-ch',
        chapterNumber: 99,
        subjectId: sub!._id,
        classLevelId: cls!._id,
        classSlug: 'class-10',
        subjectSlug: 'maths',
        status: 'draft',
        noindex: false,
        publishedAt: new Date(),
        deletedAt: null,
      },
    ]);

    // Invalidate sitemap cache cleanly via admin or directly
    const { invalidateSitemapCache } = await import('../src/controllers/seoController');
    invalidateSitemapCache();

    const res = await request(app).get('/api/seo/sitemaps/class-10.xml');
    expect(res.status).toBe(200);
    expect(res.text).toContain('chapter-1-real-numbers');
    expect(res.text).toContain('exercise-1-1');
    expect(res.text).not.toContain('temp-noindex-ch');
    expect(res.text).not.toContain('temp-draft-ch');
    expect(res.text).not.toContain('<changefreq>');
    expect(res.text).not.toContain('<priority>');

    await Chapter.deleteMany({ slug: { $in: ['temp-noindex-ch', 'temp-draft-ch'] } });
    invalidateSitemapCache();
  });

  it('returns 410 for archived or soft-deleted content and 404 for unknown slugs', async () => {
    const resUnknown = await request(app).get('/api/content/classes/non-existent-class-xyz');
    expect(resUnknown.status).toBe(404);

    const cls = await ClassLevel.findOne({ slug: 'class-10' });
    const sub = await Subject.findOne({ classSlug: 'class-10', slug: 'maths' });
    await Chapter.deleteMany({ slug: 'temp-archived-ch' });
    await Chapter.create({
      title: 'Archived Test Chapter',
      slug: 'temp-archived-ch',
      chapterNumber: 97,
      subjectId: sub!._id,
      classLevelId: cls!._id,
      classSlug: 'class-10',
      subjectSlug: 'maths',
      status: 'archived',
      publishedAt: new Date(),
      deletedAt: null,
    });

    const resArchived = await request(app).get(
      '/api/content/classes/class-10/subjects/maths/chapters/temp-archived-ch',
    );
    expect(resArchived.status).toBe(410);
    expect(resArchived.body.gone).toBe(true);

    await Chapter.deleteMany({ slug: 'temp-archived-ch' });
  });

  it('uses MongoDB indexes (IXSCAN) for slug & hierarchy published queries', async () => {
    await Chapter.ensureIndexes();
    await Exercise.ensureIndexes();

    const chapterExplain = await Chapter.findOne({
      classSlug: 'class-10',
      subjectSlug: 'maths',
      slug: 'chapter-1-real-numbers',
      status: 'published',
      deletedAt: null,
    }).explain('executionStats') as any;

    const stage = JSON.stringify(chapterExplain.queryPlanner?.winningPlan || {});
    expect(stage).toContain('IXSCAN');
  });
});
