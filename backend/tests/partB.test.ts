import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/index';
import { connectDB } from '../src/config/db';
import { PageViewDaily } from '../src/models/PageViewDaily';
import { Progress } from '../src/models/Progress';
import { Subscriber } from '../src/models/Subscriber';
import { User } from '../src/models/User';
import { WebVitalsDaily } from '../src/models/WebVitalsDaily';
import {
  clearSentEmailsForTests,
  getSentEmailsForTests,
} from '../src/services/emailService';
import { cleanupUnverifiedAccounts } from '../src/services/scheduler';
import { scrubPii } from '../src/utils/logger';

function extractFirstUrlParam(text: string, param: string): string {
  const regex = new RegExp(`[?&]${param}=([^\\s&"']+)`);
  const match = regex.exec(text);
  return match ? decodeURIComponent(match[1]) : '';
}

function signAdminCookie(user: { _id: unknown; email: string; role: string }) {
  const secret = process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
  const token = jwt.sign(
    { userId: String(user._id), email: user.email, role: user.role },
    secret,
    { expiresIn: '15m' }
  );
  return `accessToken=${token}`;
}

describe('Phase 6 Part B: Email, Auth Flows, Privacy/Minors, Analytics & Health', () => {
  const suffix = Date.now();
  let adminUser: typeof User.prototype;
  let adminCookie = '';
  const cleanupEmails: string[] = [];

  beforeAll(async () => {
    await connectDB();
    adminUser = await User.create({
      name: 'PartB Admin',
      email: `admin-${suffix}@partb-test.edu`,
      password: 'Password123!',
      role: 'admin',
      isEmailVerified: true,
    });
    cleanupEmails.push(adminUser.email);
    adminCookie = signAdminCookie(adminUser);
  });

  beforeEach(() => {
    clearSentEmailsForTests();
    process.env.GUARDIAN_CONSENT_REQUIRED = 'false';
  });

  afterAll(async () => {
    process.env.GUARDIAN_CONSENT_REQUIRED = 'false';
    const users = await User.find({ email: { $in: cleanupEmails } }).select('_id').lean();
    const uids = users.map((u) => u._id);
    await Promise.all([
      User.deleteMany({ _id: { $in: uids } }),
      Progress.deleteMany({ userId: { $in: uids } }),
      Subscriber.deleteMany({ email: { $regex: '@partb-test\\.edu$' } }),
      PageViewDaily.deleteMany({ path: { $regex: 'partb-test' } }),
      WebVitalsDaily.deleteMany({ pageType: 'exercise', dateKey: '9999-99-99' }),
    ]);
  });

  it(
    'supports email verification, forgot/reset password, generic anti-enumeration, and revokes old sessions',
    async () => {
    const email = `verify-${suffix}@partb-test.edu`;
    cleanupEmails.push(email);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Verify Student',
      email,
      password: 'OldPassword1!',
      ageBand: '18_plus',
    });
    expect(regRes.status).toBe(201);
    const oldCookie = regRes.headers['set-cookie'];
    expect(regRes.body.user.isEmailVerified).toBe(false);

    const sentAfterReg = getSentEmailsForTests();
    const verifyMsg = sentAfterReg.find((m) => m.to === email && m.subject.includes('Verify'));
    expect(verifyMsg).toBeDefined();
    const verifyToken = extractFirstUrlParam(verifyMsg!.text, 'token');
    expect(verifyToken).toBeTruthy();

    const verifyRes = await request(app).get(`/api/auth/verify-email?token=${verifyToken}`);
    expect(verifyRes.status).toBe(200);

    const meVerified = await request(app).get('/api/auth/me').set('Cookie', oldCookie);
    expect(meVerified.status).toBe(200);
    expect(meVerified.body.user.isEmailVerified).toBe(true);

    // Unknown email forgot-password returns exact same generic 200 (no account enumeration)
    const unknownForgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'does-not-exist@partb-test.edu' });
    const knownForgot = await request(app).post('/api/auth/forgot-password').send({ email });
    expect(unknownForgot.status).toBe(200);
    expect(knownForgot.status).toBe(200);
    expect(unknownForgot.body.message).toBe(knownForgot.body.message);

    const resetMsg = getSentEmailsForTests().find(
      (m) => m.to === email && m.subject.includes('Reset')
    );
    expect(resetMsg).toBeDefined();
    const resetToken = extractFirstUrlParam(resetMsg!.text, 'token');

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: resetToken,
      password: 'NewPassword2!',
    });
    expect(resetRes.status).toBe(200);

    // Old session cookie MUST now be rejected immediately because tokenVersion incremented
    const oldSessionCheck = await request(app).get('/api/auth/me').set('Cookie', oldCookie);
    expect(oldSessionCheck.status).toBe(401);

    // New password works
    const newLogin = await request(app).post('/api/auth/login').send({
      email,
      password: 'NewPassword2!',
    });
    expect(newLogin.status).toBe(200);
  }, 15000);

  it('implements newsletter double opt-in (pending -> active) and signed one-click unsubscribe', async () => {
    const email = `news-${suffix}@partb-test.edu`;

    const subRes = await request(app).post('/api/newsletter').send({ email });
    expect(subRes.status).toBe(200);
    expect(subRes.body.pendingConfirmation).toBe(true);

    const subDoc1 = await Subscriber.findOne({ email }).lean();
    expect(subDoc1?.status).toBe('pending');

    const confirmEmail = getSentEmailsForTests().find((m) => m.to === email);
    expect(confirmEmail).toBeDefined();
    const confirmToken = extractFirstUrlParam(confirmEmail!.text, 'token');

    const confirmRes = await request(app).get(`/api/newsletter/confirm?token=${confirmToken}`);
    expect(confirmRes.status).toBe(200);

    const subDoc2 = await Subscriber.findOne({ email }).lean();
    expect(subDoc2?.status).toBe('active');

    const unsubToken = subDoc2!.unsubscribeToken!;
    expect(unsubToken).toBeTruthy();

    const unsubRes = await request(app).get(
      `/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubToken)}`
    );
    expect(unsubRes.status).toBe(200);

    const subDoc3 = await Subscriber.findOne({ email }).lean();
    expect(subDoc3?.status).toBe('unsubscribed');
  });

  it('enforces GUARDIAN_CONSENT_REQUIRED state machine for under-18 students (pending -> confirm -> withdraw/delete)', async () => {
    process.env.GUARDIAN_CONSENT_REQUIRED = 'true';
    const studentEmail = `minor-${suffix}@partb-test.edu`;
    const guardianEmail = `parent-${suffix}@partb-test.edu`;
    cleanupEmails.push(studentEmail);

    // Missing guardian email -> 400
    const missingGuardian = await request(app).post('/api/auth/register').send({
      name: 'Minor Student',
      email: studentEmail,
      password: 'Password123!',
      ageBand: 'under_18',
    });
    expect(missingGuardian.status).toBe(400);

    // Valid minor registration -> pending_guardian_consent
    const regMinor = await request(app).post('/api/auth/register').send({
      name: 'Minor Student',
      email: studentEmail,
      password: 'Password123!',
      ageBand: 'under_18',
      guardianEmail,
    });
    expect(regMinor.status).toBe(201);
    expect(regMinor.body.pendingGuardianConsent).toBe(true);
    expect(regMinor.body.user.accountStatus).toBe('pending_guardian_consent');

    // Login blocked until guardian approves (403)
    const blockedLogin = await request(app).post('/api/auth/login').send({
      email: studentEmail,
      password: 'Password123!',
    });
    expect(blockedLogin.status).toBe(403);
    expect(blockedLogin.body.code).toBe('GUARDIAN_CONSENT_REQUIRED');

    // Guardian approves via emailed link
    const guardianMail = getSentEmailsForTests().find((m) => m.to === guardianEmail);
    expect(guardianMail).toBeDefined();
    const approveMatch = /action=approve&token=([^\s&]+)/.exec(guardianMail!.text);
    const withdrawMatch = /action=withdraw&token=([^\s&]+)/.exec(guardianMail!.text);
    expect(approveMatch).toBeTruthy();
    expect(withdrawMatch).toBeTruthy();

    const approveRes = await request(app).get(`/api/auth/guardian/confirm?token=${approveMatch![1]}`);
    expect(approveRes.status).toBe(200);

    // Login now succeeds and consent notice is logged
    const activeLogin = await request(app).post('/api/auth/login').send({
      email: studentEmail,
      password: 'Password123!',
    });
    expect(activeLogin.status).toBe(200);

    // Withdrawing consent cascades deletion of user and all data
    const withdrawRes = await request(app).get(
      `/api/auth/guardian/withdraw?token=${withdrawMatch![1]}`
    );
    expect(withdrawRes.status).toBe(200);
    const remainingUser = await User.findOne({ email: studentEmail }).lean();
    expect(remainingUser).toBeNull();
  });

  it('supports JSON data export, password-checked complete account deletion, and 30-day unverified cleanup', async () => {
    const email = `delete-${suffix}@partb-test.edu`;
    cleanupEmails.push(email);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Self Delete Student',
      email,
      password: 'DeletePass1!',
      ageBand: '18_plus',
    });
    const cookie = regRes.headers['set-cookie'];

    // Data export returns machine-readable JSON with consents & empty arrays
    const exportRes = await request(app).get('/api/me/export').set('Cookie', cookie);
    expect(exportRes.status).toBe(200);
    expect(exportRes.body.profile.email).toBe(email);
    expect(Array.isArray(exportRes.body.progress)).toBe(true);
    expect(Array.isArray(exportRes.body.profile.consents)).toBe(true);

    // Wrong password rejected (401)
    const wrongDelete = await request(app)
      .delete('/api/me/account')
      .set('Cookie', cookie)
      .send({ password: 'WrongPassword!' });
    expect(wrongDelete.status).toBe(401);

    // Right password deletes user cleanly
    const rightDelete = await request(app)
      .delete('/api/me/account')
      .set('Cookie', cookie)
      .send({ password: 'DeletePass1!' });
    expect(rightDelete.status).toBe(200);
    expect(await User.findOne({ email })).toBeNull();

    // 30-day unverified cleanup test
    const staleEmail = `stale-${suffix}@partb-test.edu`;
    cleanupEmails.push(staleEmail);
    const oldDate = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000);
    await User.collection.insertOne({
      name: 'Stale Student',
      email: staleEmail,
      password: 'hashedpasswordplaceholder',
      role: 'student',
      isActive: true,
      isEmailVerified: false,
      createdAt: oldDate,
      updatedAt: oldDate,
    });
    const cleaned = await cleanupUnverifiedAccounts();
    expect(cleaned).toBeGreaterThanOrEqual(1);
    expect(await User.findOne({ email: staleEmail })).toBeNull();
  });

  it('counts first-party analytics while filtering bots & checks health/ready/PII scrubbing', async () => {
    const testPath = `/ncert-solutions/class-10/maths/partb-test-${suffix}`;

    // Bot User-Agent must be ignored (204, zero DB increment)
    const botRes = await request(app)
      .post('/api/analytics/pageview')
      .set('User-Agent', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')
      .send({ path: testPath, contentType: 'chapter', classSlug: 'class-10', subjectSlug: 'maths' });
    expect(botRes.status).toBe(204);
    expect(await PageViewDaily.findOne({ path: testPath })).toBeNull();

    // Normal browser UA behind SSR /api proxy (X-Forwarded-For set) increments count cleanly with zero IP/UA stored and no trust-proxy ValidationError
    const humanRes = await request(app)
      .post('/api/analytics/pageview')
      .set('X-Forwarded-For', '203.0.113.10')
      .set('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0')
      .send({ path: testPath, contentType: 'chapter', classSlug: 'class-10', subjectSlug: 'maths' });
    expect(humanRes.status).toBe(204);

    const savedView = await PageViewDaily.findOne({ path: testPath }).lean();
    expect(savedView).toBeTruthy();
    expect(savedView!.count).toBe(1);
    expect((savedView as unknown as Record<string, unknown>).ip).toBeUndefined();
    expect((savedView as unknown as Record<string, unknown>).userAgent).toBeUndefined();

    // Admin dashboard aggregates analytics
    const adminDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', adminCookie);
    expect(adminDash.status).toBe(200);
    expect(adminDash.body.data.analytics).toBeDefined();
    expect(adminDash.body.data.analytics.topPages7d.some((p: { path: string }) => p.path === testPath)).toBe(true);

    // Health + Ready + PII log scrubber
    const health = await request(app).get('/api/health');
    const ready = await request(app).get('/api/ready');
    expect(health.status).toBe(200);
    expect(ready.status).toBe(200);
    expect(ready.body.status).toBe('ready');

    const scrubbed = scrubPii({
      email: 'student@example.com',
      ip: '192.168.1.5',
      msg: 'Reset requested for student@example.com',
    }) as Record<string, unknown>;
    expect(scrubbed.email).toBe('[redacted]');
    expect(scrubbed.ip).toBe('[redacted]');
    expect(String(scrubbed.msg)).not.toContain('student@example.com');
  });
});
