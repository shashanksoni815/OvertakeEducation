import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/index';
import { User } from '../src/models/User';
import {
  runScheduledPublishingIfDue,
  resetOnDemandSchedulerForTests,
} from '../src/services/scheduler';

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
const EMAIL_DOMAIN = /@test-sched\.com$/;

describe('Async error safety, cron endpoint & scheduler controls', () => {
  let adminToken: string;
  let editorToken: string;

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/overtake_education');
    }
    await User.deleteMany({ email: { $regex: EMAIL_DOMAIN } });
    const [admin, editor] = await Promise.all([
      User.create({ name: 'Sched Admin', email: 'admin@test-sched.com', password: 'password123', role: 'admin' }),
      User.create({ name: 'Sched Editor', email: 'editor@test-sched.com', password: 'password123', role: 'editor' }),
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
  });

  afterEach(() => {
    delete process.env.CRON_SECRET;
  });

  it('returns 400 (instead of crashing the process) when an async handler throws a validation error', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');

    // Server is still alive afterwards
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
  });

  it('refuses the cron endpoint when CRON_SECRET is not configured', async () => {
    const res = await request(app).get('/api/cron/scheduled-tasks');
    expect(res.status).toBe(503);
  });

  it('rejects the cron endpoint with a wrong bearer secret', async () => {
    process.env.CRON_SECRET = 'correct-secret-value';
    const res = await request(app)
      .get('/api/cron/scheduled-tasks')
      .set('Authorization', 'Bearer wrong-secret-value');
    expect(res.status).toBe(401);
  });

  it('runs scheduled publishing via cron with the right secret and skips account cleanup by default', async () => {
    process.env.CRON_SECRET = 'correct-secret-value';
    const res = await request(app)
      .get('/api/cron/scheduled-tasks')
      .set('Authorization', 'Bearer correct-secret-value');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true, published: expect.any(Number), removedAccounts: null });
  });

  it('lets admins run scheduled publishing on demand, but not editors', async () => {
    const denied = await request(app)
      .post('/api/admin/scheduler/run')
      .set('Authorization', `Bearer ${editorToken}`);
    expect(denied.status).toBe(403);

    const ok = await request(app)
      .post('/api/admin/scheduler/run')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ published: expect.any(Number), message: expect.any(String) });
  });

  it('throttles on-demand publishing to one run per interval', async () => {
    resetOnDemandSchedulerForTests();
    const first = runScheduledPublishingIfDue(60_000);
    const concurrent = runScheduledPublishingIfDue(60_000);
    const [a, b] = await Promise.all([first, concurrent]); // concurrent caller shares the in-flight run
    expect(b).toBe(a);
    expect(await runScheduledPublishingIfDue(60_000)).toBe(0); // throttled
    resetOnDemandSchedulerForTests();
  });
});
