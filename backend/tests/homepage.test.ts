import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/index';
import { User } from '../src/models/User';
import { HomepageConfig } from '../src/models/HomepageConfig';
import { normalizeHomepage, HOMEPAGE_SECTION_IDS, DEFAULT_FAQS } from '../src/utils/homepageDefaults';

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
const EMAIL_DOMAIN = /@test-home\.com$/;

describe('normalizeHomepage', () => {
  it('returns every section with defaults when nothing is stored', () => {
    const hp = normalizeHomepage(null);
    expect(hp.sections.map((s) => s.id)).toEqual(HOMEPAGE_SECTION_IDS);
    expect(hp.sections.every((s) => s.enabled)).toBe(true);
    expect(hp.faqs.length).toBe(DEFAULT_FAQS.length);
    expect(hp.features.length).toBeGreaterThan(0);
    expect(hp.testimonials).toEqual([]);
  });

  it('maps legacy ids, drops unknown ones, keeps saved order and appends missing sections', () => {
    const hp = normalizeHomepage({
      sections: [
        { id: 'popular', name: 'x', enabled: true, order: 1 },
        { id: 'features', name: 'legacy', enabled: false, order: 2 },
        { id: 'boardToggle', name: 'legacy', enabled: true, order: 3 },
        { id: 'bogus', name: 'x', enabled: true, order: 4 },
        { id: 'hero', name: 'x', enabled: true, order: 5 },
      ],
    });
    const ids = hp.sections.map((s) => s.id);
    // saved order is preserved; missing sections slot in after their default neighbour
    expect(ids.indexOf('popular')).toBeLessThan(ids.indexOf('why'));
    expect(ids.indexOf('why')).toBeLessThan(ids.indexOf('hero'));
    expect(ids[0]).toBe('popular');
    expect(ids).not.toContain('bogus');
    expect(new Set(ids).size).toBe(HOMEPAGE_SECTION_IDS.length);
    expect(hp.sections.find((s) => s.id === 'why')?.enabled).toBe(false);
  });

  it('keeps an intentionally emptied FAQ list empty', () => {
    expect(normalizeHomepage({ faqs: [], faqsCustomized: true }).faqs).toEqual([]);
  });
});

describe('Homepage admin <-> public site wiring', () => {
  let adminToken: string;
  let editorToken: string;
  let original: Record<string, unknown> | null = null;

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/overtake_education');
    }
    // Snapshot the real homepage config so the shared dev DB is left untouched
    original = (await HomepageConfig.findOne().lean()) as Record<string, unknown> | null;

    await User.deleteMany({ email: { $regex: EMAIL_DOMAIN } });
    const [admin, editor] = await Promise.all([
      User.create({ name: 'Home Admin', email: 'admin@test-home.com', password: 'password123', role: 'admin' }),
      User.create({ name: 'Home Editor', email: 'editor@test-home.com', password: 'password123', role: 'editor' }),
    ]);
    const sign = (u: { _id: unknown; email: string; role: string }) =>
      jwt.sign({ userId: String(u._id), email: u.email, role: u.role, tokenVersion: 0 }, JWT_SECRET, {
        expiresIn: '15m',
      });
    adminToken = sign(admin);
    editorToken = sign(editor);
  });

  afterAll(async () => {
    await User.deleteMany({ email: { $regex: EMAIL_DOMAIN } });
    await HomepageConfig.deleteMany({});
    if (original) await HomepageConfig.collection.insertOne(original as any);
  });

  it('forbids editors from changing the homepage', async () => {
    const res = await request(app)
      .put('/api/admin/homepage')
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ hero: { titleLine1: 'Nope' } });
    expect(res.status).toBe(403);
  });

  it('returns the full editable config with the section catalog', async () => {
    const res = await request(app).get('/api/admin/homepage').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.sections.map((s: { id: string }) => s.id).sort()).toEqual([...HOMEPAGE_SECTION_IDS].sort());
    expect(res.body.data.hero.titleLine1).toBeTruthy();
    expect(Array.isArray(res.body.data.sectionCatalog)).toBe(true);
  });

  it('rejects unsafe links and unknown fields', async () => {
    const badUrl = await request(app)
      .put('/api/admin/homepage')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ hero: { secondaryCtaUrl: 'javascript:alert(1)' } });
    expect(badUrl.status).toBe(400);

    const unknown = await request(app)
      .put('/api/admin/homepage')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isAdmin: true });
    expect(unknown.status).toBe(400);
  });

  it('publishes admin edits to the public site config', async () => {
    const sections = HOMEPAGE_SECTION_IDS.map((id, i) => ({
      id,
      enabled: id !== 'stats',
      order: id === 'faqs' ? 0 : i + 1,
      title: id === 'faqs' ? 'Admin FAQ Heading' : '',
    }));
    const save = await request(app)
      .put('/api/admin/homepage')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sections,
        hero: { titleLine1: 'Admin Headline', trustPills: ['One', 'Two'] },
        faqs: [{ question: 'Q from admin?', answer: 'A from admin.', enabled: true }],
        testimonials: [
          { name: 'Asha', role: 'Class 10 student', quote: 'Helpful.', rating: 5, enabled: true },
          { name: 'Hidden', role: 'x', quote: 'hidden', enabled: false },
        ],
      });
    expect(save.status).toBe(200);

    const pub = await request(app).get('/api/content/site');
    expect(pub.status).toBe(200);
    const hp = pub.body.data.homepage;
    expect(hp.hero.titleLine1).toBe('Admin Headline');
    expect(hp.hero.trustPills).toEqual(['One', 'Two']);
    expect(hp.sections[0].id).toBe('faqs');
    expect(hp.sections[0].title).toBe('Admin FAQ Heading');
    expect(hp.sections.find((s: { id: string }) => s.id === 'stats').enabled).toBe(false);
    expect(hp.faqs).toEqual([{ question: 'Q from admin?', answer: 'A from admin.', enabled: true }]);
    expect(hp.testimonials.map((t: { name: string }) => t.name)).toEqual(['Asha']);
    expect(typeof hp.stats.exercisesCount).toBe('number');
    expect(Array.isArray(hp.classes)).toBe(true);
    for (const c of hp.classes) {
      expect(typeof c.chaptersCount).toBe('number');
      expect(typeof c.exercisesCount).toBe('number');
    }
  });
});
