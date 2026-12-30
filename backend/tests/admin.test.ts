import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/index';
import { User } from '../src/models/User';
import { validateSolutionForPublish } from '../src/utils/publishValidator';
import { inspectFileMagicBytes, sanitizeSvg } from '../src/utils/fileSecurity';
import { parseYouTubeUrl } from '../src/utils/youtube';

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';

function createToken(user: { _id: unknown; email: string; role: string }) {
  return jwt.sign(
    { userId: String(user._id), email: user.email, role: user.role, tokenVersion: 0 },
    JWT_SECRET,
    { expiresIn: '15m' }
  );
}

describe('Admin Panel API & Security Tests', () => {
  let studentUser: any;
  let editorUser: any;
  let adminUser: any;
  let superadminUser: any;

  let studentToken: string;
  let editorToken: string;
  let adminToken: string;
  let superadminToken: string;

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/overtake_education');
    }

    // Clean up test users
    await User.deleteMany({ email: { $regex: /@test-admin\.com$/ } });

    studentUser = await User.create({
      name: 'Test Student',
      email: 'student@test-admin.com',
      password: 'password123',
      role: 'student',
      isActive: true,
      tokenVersion: 0,
    });
    studentToken = createToken(studentUser);

    editorUser = await User.create({
      name: 'Test Editor',
      email: 'editor@test-admin.com',
      password: 'password123',
      role: 'editor',
      isActive: true,
      tokenVersion: 0,
    });
    editorToken = createToken(editorUser);

    adminUser = await User.create({
      name: 'Test Admin',
      email: 'admin@test-admin.com',
      password: 'password123',
      role: 'admin',
      isActive: true,
      tokenVersion: 0,
    });
    adminToken = createToken(adminUser);

    superadminUser = await User.create({
      name: 'Test Superadmin',
      email: 'superadmin@test-admin.com',
      password: 'password123',
      role: 'superadmin',
      isActive: true,
      tokenVersion: 0,
    });
    superadminToken = createToken(superadminUser);
  });

  describe('1. Role-Based Permissions & Guard Rails', () => {
    it('should reject unauthenticated request to /api/admin/dashboard with 401', async () => {
      const res = await request(app).get('/api/admin/dashboard');
      expect(res.status).toBe(401);
    });

    it('should reject student from accessing /api/admin/dashboard with 403', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(403);
    });

    it('should allow editor to access /api/admin/dashboard and set X-Robots-Tag', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${editorToken}`);
      expect(res.status).toBe(200);
      expect(res.headers['x-robots-tag']).toContain('noindex');
      expect(res.body.data).toHaveProperty('totalUsers');
    });

    it('should return control-center metrics: daily series, pipeline, users and system health', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${editorToken}`);
      expect(res.status).toBe(200);
      const d = res.body.data;
      expect(d.viewsDaily).toHaveLength(14);
      expect(d.signupsDaily).toHaveLength(30);
      expect(d.signupsDaily[0]).toEqual({ date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), count: expect.any(Number) });
      expect(d.contentCounts).toHaveProperty('quizQuestions');
      expect(d.users).toMatchObject({ inactive: expect.any(Number), unverified: expect.any(Number), new7d: expect.any(Number) });
      expect(Array.isArray(d.upcomingScheduled)).toBe(true);
      expect(d.system).toMatchObject({
        database: 'connected',
        storage: expect.stringMatching(/^(cloudinary|local)$/),
        email: expect.stringMatching(/^(smtp|console)$/),
        cacheVersion: expect.any(Number),
      });
    });

    it('should return the content tree nested as classes > subjects > chapters > exercises', async () => {
      const res = await request(app)
        .get('/api/admin/tree')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      for (const cls of res.body.data) {
        expect(Array.isArray(cls.subjects)).toBe(true);
        for (const sub of cls.subjects) {
          expect(String(sub.classLevelId)).toBe(String(cls._id));
          expect(Array.isArray(sub.chapters)).toBe(true);
          for (const ch of sub.chapters) {
            expect(String(ch.subjectId)).toBe(String(sub._id));
            expect(Array.isArray(ch.exercises)).toBe(true);
          }
        }
      }
    });

    it('should 404 (not crash or fall through to SSR) for a missing local upload', async () => {
      const res = await request(app).get('/uploads/does-not-exist.png');
      expect(res.status).toBe(404);
    });

    it('should forbid editor from accessing user management /api/admin/users', async () => {
      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${editorToken}`);
      expect(res.status).toBe(403);
    });

    it('should allow admin to access user management /api/admin/users', async () => {
      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should prevent admin from promoting user to admin or superadmin (only superadmin can)', async () => {
      const res = await request(app)
        .put(`/api/admin/users/${studentUser._id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'admin' });
      expect(res.status).toBe(403);
      expect(res.body.error).toContain('superadmin');
    });

    it('should allow superadmin to promote student to editor', async () => {
      const res = await request(app)
        .put(`/api/admin/users/${studentUser._id}/role`)
        .set('Authorization', `Bearer ${superadminToken}`)
        .send({ role: 'editor' });
      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe('editor');
    });

    it('should prevent users from changing their own role', async () => {
      const res = await request(app)
        .put(`/api/admin/users/${superadminUser._id}/role`)
        .set('Authorization', `Bearer ${superadminToken}`)
        .send({ role: 'editor' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('cannot change your own role');
    });

    it('should prevent deactivating the last active superadmin', async () => {
      const res = await request(app)
        .put(`/api/admin/users/${superadminUser._id}/active`)
        .set('Authorization', `Bearer ${superadminToken}`)
        .send({ isActive: false });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('cannot deactivate');
    });
  });

  describe('2. Publish Validation Engine', () => {
    const validExerciseId = new mongoose.Types.ObjectId().toString();

    it('should fail publish validation when KaTeX formula syntax is broken', async () => {
      const issues = await validateSolutionForPublish(validExerciseId, {
        questionNumber: 999,
        blocks: [
          {
            id: 'b1',
            type: 'text',
            content: 'Here is an invalid equation:',
          },
          {
            id: 'b2',
            type: 'math',
            latex: '\\frac{1}{', // Unclosed braces
            displayMode: true,
          },
          {
            id: 'b3',
            type: 'finalAnswer',
            answer: '42',
          },
        ],
      });

      expect(issues.some(i => i.field.includes('math') || i.message.includes('LaTeX'))).toBe(true);
    });

    it('should fail publish validation when image block has no alt text', async () => {
      const issues = await validateSolutionForPublish(validExerciseId, {
        questionNumber: 998,
        questionText: 'Test question',
        blocks: [
          {
            id: 'b1',
            type: 'image',
            src: 'https://res.cloudinary.com/demo/image/upload/sample.webp',
            alt: '', // Missing alt
          },
          {
            id: 'b2',
            type: 'finalAnswer',
            answer: 'Done',
          },
        ],
      });

      expect(issues.some(i => i.message.includes('missing required alt text'))).toBe(true);
    });

    it('should fail publish validation when finalAnswer block is missing', async () => {
      const issues = await validateSolutionForPublish(validExerciseId, {
        questionNumber: 997,
        questionText: 'Test question',
        blocks: [
          {
            id: 'b1',
            type: 'text',
            content: 'Step without final answer.',
          },
        ],
      });

      expect(issues.some(i => i.message.includes('Final Answer'))).toBe(true);
    });

    it('should pass publish validation when all blocks and syntax are valid', async () => {
      const issues = await validateSolutionForPublish(validExerciseId, {
        questionNumber: 996,
        questionText: 'Test question',
        blocks: [
          {
            id: 'b1',
            type: 'text',
            content: 'Given the equation:',
          },
          {
            id: 'b2',
            type: 'math',
            latex: 'E = mc^2',
            displayMode: true,
          },
          {
            id: 'b3',
            type: 'finalAnswer',
            answer: 'The energy is E = mc^2',
          },
        ],
      });

      expect(issues).toHaveLength(0);
    });
  });

  describe('3. YouTube Parser Utility', () => {
    it('should correctly extract 11-character video ID from multiple YouTube URL formats', () => {
      expect(parseYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ').youtubeId).toBe('dQw4w9WgXcQ');
      expect(parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ?t=42').youtubeId).toBe('dQw4w9WgXcQ');
      expect(parseYouTubeUrl('https://www.youtube.com/embed/dQw4w9WgXcQ').youtubeId).toBe('dQw4w9WgXcQ');
      expect(parseYouTubeUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ').youtubeId).toBe('dQw4w9WgXcQ');
      expect(parseYouTubeUrl('dQw4w9WgXcQ').youtubeId).toBe('dQw4w9WgXcQ');
      expect(() => parseYouTubeUrl('https://example.com/not-youtube')).toThrow();
    });
  });

  describe('4. File Security & Magic Byte Inspection', () => {
    it('should identify valid PNG, JPEG, and WebP buffers', () => {
      // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
      expect(inspectFileMagicBytes(pngBuffer)?.mimeType).toBe('image/png');

      // JPEG magic bytes: FF D8 FF
      const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
      expect(inspectFileMagicBytes(jpegBuffer)?.mimeType).toBe('image/jpeg');

      // Fake file: text file disguised
      const fakeBuffer = Buffer.from('<!DOCTYPE html><script>alert(1)</script>');
      expect(inspectFileMagicBytes(fakeBuffer)?.valid).toBe(false);
    });

    it('should sanitize SVG by removing script tags and javascript: hrefs', () => {
      const maliciousSvg = `<svg xmlns="http://www.w3.org/2000/svg"><script>alert('xss')</script><a href="javascript:alert(1)"><circle cx="10" cy="10" r="5" /></a></svg>`;
      const cleanSvg = sanitizeSvg(maliciousSvg);
      expect(cleanSvg).not.toContain('<script');
      expect(cleanSvg).not.toContain('javascript:');
      expect(cleanSvg).toContain('<circle');
    });
  });

  describe('5. Public Contact & Newsletter Interactions', () => {
    it('should reject contact message when honeypot website field is filled (bot detection)', async () => {
      const res = await request(app)
        .post('/api/contact')
        .send({
          name: 'Spam Bot',
          email: 'bot@spam.com',
          subject: 'Buy cheap watches',
          message: 'Click this link now!',
          website: 'http://spam.com', // honeypot
        });
      // Honeypot silently responds with success to fool bots
      expect(res.status).toBe(200);
      expect(res.body.message).toContain('shortly');
    });

    it('should accept valid contact submission and store message', async () => {
      const res = await request(app)
        .post('/api/contact')
        .send({
          name: 'Rohan Sharma',
          email: 'rohan@example.com',
          subject: 'Feedback on Class 10 Maths',
          message: 'The solutions for Chapter 1 are really helpful and clear. Thank you!',
        });
      expect(res.status).toBe(201);
      expect(res.body.message).toContain('shortly');
    });

    it('should register newsletter subscriber and handle duplicates cleanly', async () => {
      const email = `sub-${Date.now()}@example.com`;
      const res1 = await request(app).post('/api/newsletter').send({ email, source: 'footer' });
      expect(res1.status).toBe(200);
      expect(res1.body.message).toContain('confirm');

      const res2 = await request(app).post('/api/newsletter').send({ email, source: 'footer' });
      expect(res2.status).toBe(200);
      expect(res2.body.message).toContain('confirm');
    });
  });
});
