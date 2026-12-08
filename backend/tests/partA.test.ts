import fs from 'node:fs';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/index';
import { connectDB } from '../src/config/db';
import { getIstDateKey } from '../src/constants/badges';
import { DailyQuestion } from '../src/models/DailyQuestion';
import { DailyQuestionAttempt } from '../src/models/DailyQuestionAttempt';
import { ExamDate } from '../src/models/ExamDate';
import { Exercise } from '../src/models/Exercise';
import { Progress } from '../src/models/Progress';
import { QuizQuestion } from '../src/models/QuizQuestion';
import { RecentView } from '../src/models/RecentView';
import { User } from '../src/models/User';
import { UserBadge } from '../src/models/UserBadge';
import {
  clearPdfCacheForExercise,
  getPdfCacheFilePath,
  setPdfRenderOverrideForTests,
} from '../src/services/pdfService';
import {
  buildStreakSummary,
  evaluateAndAwardBadges,
  recordStudyActivity,
} from '../src/services/streakService';

function signCookieForUser(user: { _id: unknown; email: string; role: string }) {
  const secret = process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
  const token = jwt.sign(
    { userId: String(user._id), email: user.email, role: user.role },
    secret,
    { expiresIn: '15m' }
  );
  return `accessToken=${token}`;
}

describe('Phase 6 Part A: Streaks, Badges, Progress, Quizzes, PDF & Exam Dates', () => {
  let student: typeof User.prototype;
  let editor: typeof User.prototype;
  let admin: typeof User.prototype;
  let studentCookie: string;
  let editorCookie: string;
  let adminCookie: string;

  const createdQuestionIds: string[] = [];
  const createdExamIds: string[] = [];

  beforeAll(async () => {
    await connectDB();

    const suffix = Date.now();
    await User.deleteMany({ email: { $regex: '@parta-test\\.edu$' } });

    student = await User.create({
      name: 'PartA Student',
      email: `student-${suffix}@parta-test.edu`,
      password: 'Password123!',
      role: 'student',
      preferredClass: 10,
      preferredBoard: 'cbse',
    });
    editor = await User.create({
      name: 'PartA Editor',
      email: `editor-${suffix}@parta-test.edu`,
      password: 'Password123!',
      role: 'editor',
    });
    admin = await User.create({
      name: 'PartA Admin',
      email: `admin-${suffix}@parta-test.edu`,
      password: 'Password123!',
      role: 'admin',
    });

    studentCookie = signCookieForUser(student);
    editorCookie = signCookieForUser(editor);
    adminCookie = signCookieForUser(admin);
  });

  afterAll(async () => {
    setPdfRenderOverrideForTests(null);
    await Promise.all([
      User.deleteMany({ _id: { $in: [student._id, editor._id, admin._id] } }),
      UserBadge.deleteMany({ userId: student._id }),
      Progress.deleteMany({ userId: student._id }),
      RecentView.deleteMany({ userId: student._id }),
      DailyQuestionAttempt.deleteMany({ userId: student._id }),
      ...(createdQuestionIds.length > 0
        ? [QuizQuestion.deleteMany({ _id: { $in: createdQuestionIds } })]
        : []),
      ...(createdExamIds.length > 0
        ? [ExamDate.deleteMany({ _id: { $in: createdExamIds } })]
        : []),
    ]);
  });

  beforeEach(() => {
    setPdfRenderOverrideForTests(null);
  });

  it('handles IST (Asia/Kolkata) midnight boundaries, same-day idempotency, concurrency, and reset cleanly', async () => {
    // Reset student streak cleanly
    await User.findByIdAndUpdate(student._id, {
      $set: { streak: { count: 0, longestStreak: 0, activeDays: [] } },
    });

    // 23:50 IST on 2026-12-01 = 18:20 UTC on 2026-12-01
    const dec1LateIst = new Date('2026-12-01T23:50:00.000+05:30');
    expect(getIstDateKey(dec1LateIst)).toBe('2026-12-01');

    const res1 = await recordStudyActivity(student._id, 'exercise', dec1LateIst);
    expect(res1.streak.count).toBe(1);
    expect(res1.streak.lastActiveDate).toBe('2026-12-01');

    // Same IST day (still 23:55 IST Dec 1) -> idempotent
    const res1Again = await recordStudyActivity(
      student._id,
      'daily_question',
      new Date('2026-12-01T23:55:00.000+05:30')
    );
    expect(res1Again.streak.count).toBe(1);

    // 00:10 IST on 2026-12-02 = 18:40 UTC on 2026-12-01 (same UTC date, NEW IST day!)
    // Fire 4 concurrent requests simultaneously to test atomic conditional update
    const dec2EarlyIst = new Date('2026-12-02T00:10:00.000+05:30');
    expect(getIstDateKey(dec2EarlyIst)).toBe('2026-12-02');

    const concurrentResults = await Promise.all([
      recordStudyActivity(student._id, 'exercise', dec2EarlyIst),
      recordStudyActivity(student._id, 'daily_question', dec2EarlyIst),
      recordStudyActivity(student._id, 'quiz', dec2EarlyIst),
      recordStudyActivity(student._id, 'exercise', dec2EarlyIst),
    ]);

    for (const r of concurrentResults) {
      expect(r.streak.count).toBe(2);
      expect(r.streak.longestStreak).toBe(2);
    }

    // Skipped day (2026-12-04 IST) -> resets to 1 with positive reset notice
    const dec4Ist = new Date('2026-12-04T10:00:00.000+05:30');
    const resetRes = await recordStudyActivity(student._id, 'exercise', dec4Ist);
    expect(resetRes.streak.count).toBe(1);
    expect(resetRes.streak.longestStreak).toBe(2);
    expect(resetRes.streak.wasResetNotice).toBe(true);
    expect(resetRes.streak.message).toBe('Start a new streak today');

    // Read-only streak summary when stale also prompts positively
    const staleSummary = buildStreakSummary(
      { count: 5, longestStreak: 5, lastActiveDate: '2026-11-01', activeDays: ['2026-11-01'] },
      dec4Ist
    );
    expect(staleSummary.count).toBe(0);
    expect(staleSummary.wasResetNotice).toBe(true);
    expect(staleSummary.message).toBe('Start a new streak today');
  });

  it('awards badges idempotently under concurrent evaluations and calculates progress & recommendations', async () => {
    const mathsEx1 = await Exercise.findOne({
      classSlug: 'class-10',
      subjectSlug: 'maths',
      chapterSlug: 'chapter-1-real-numbers',
      slug: 'exercise-1-1',
    }).lean();
    const mathsEx2 = await Exercise.findOne({
      classSlug: 'class-10',
      subjectSlug: 'maths',
      chapterSlug: 'chapter-1-real-numbers',
      slug: 'exercise-1-2',
    }).lean();

    expect(mathsEx1).toBeTruthy();
    expect(mathsEx2).toBeTruthy();

    await Progress.deleteMany({ userId: student._id });
    await UserBadge.deleteMany({ userId: student._id });

    // Mark Exercise 1.1 completed via API
    const markRes = await request(app)
      .put('/api/me/progress')
      .set('Cookie', studentCookie)
      .send({ exerciseId: String(mathsEx1!._id), completed: true });

    expect(markRes.status).toBe(200);
    expect(Array.isArray(markRes.body.newBadges)).toBe(true);
    expect(markRes.body.newBadges.some((b: { key: string }) => b.key === 'first_step')).toBe(true);

    // Concurrent re-evaluation must never duplicate badges
    await Promise.all([
      evaluateAndAwardBadges(student._id),
      evaluateAndAwardBadges(student._id),
      evaluateAndAwardBadges(student._id),
    ]);
    const badgeDocs = await UserBadge.find({ userId: student._id, badgeKey: 'first_step' }).lean();
    expect(badgeDocs.length).toBe(1);

    // Dashboard computes progress percentage (1/2 = 50% in Ch 1) and recommends Exercise 1.2
    const dashRes = await request(app)
      .get('/api/me/dashboard')
      .set('Cookie', studentCookie);

    expect(dashRes.status).toBe(200);
    const ch1Progress = dashRes.body.data.progressSummary.chapters.find(
      (c: { chapterSlug: string; classSlug: string }) =>
        c.classSlug === 'class-10' && c.chapterSlug === 'chapter-1-real-numbers'
    );
    expect(ch1Progress).toBeDefined();
    expect(ch1Progress.percentage).toBe(50);

    expect(dashRes.body.data.recommendedNext).toBeDefined();
    expect(dashRes.body.data.recommendedNext.exerciseSlug).toBe(mathsEx2!.slug);
  });

  it('selects daily questions without repeating until exhausted, hides empty pools, and never leaks answers', async () => {
    const todayKey = getIstDateKey();
    await DailyQuestion.deleteMany({ classSlug: 'class-10', dateKey: todayKey });

    // Empty class pool returns null cleanly
    const emptyDaily = await request(app).get('/api/quiz/daily?classSlug=class-6');
    expect(emptyDaily.status).toBe(200);
    expect(emptyDaily.body.data).toBeNull();

    // Class 10 daily question fetches question without isCorrect or explanationMarkdown
    const dailyRes = await request(app).get('/api/quiz/daily?classSlug=class-10');
    expect(dailyRes.status).toBe(200);
    expect(dailyRes.body.data).not.toBeNull();

    const q = dailyRes.body.data.question;
    expect(q.explanationMarkdown).toBeUndefined();
    for (const opt of q.options) {
      expect(opt.isCorrect).toBeUndefined();
    }

    // Subsequent call same day returns exact same daily question
    const dailyRes2 = await request(app).get('/api/quiz/daily?classSlug=class-10');
    expect(dailyRes2.body.data.question._id).toBe(q._id);

    // Simulate yesterday having used q._id and verify a fresh daily draw avoids q._id
    await DailyQuestion.deleteMany({ classSlug: 'class-10' });
    await DailyQuestion.create({
      classSlug: 'class-10',
      dateKey: '2026-01-01',
      questionId: new mongoose.Types.ObjectId(q._id),
    });
    const dailyNoRepeat = await request(app).get('/api/quiz/daily?classSlug=class-10');
    expect(dailyNoRepeat.body.data.question._id).not.toBe(q._id);

    // Check answer via /api/quiz/check (even wrong answer counts for daily streak for logged-in user)
    const dbQ = await QuizQuestion.findById(dailyNoRepeat.body.data.question._id).lean();
    const wrongOpt = dbQ!.options.find((o) => !o.isCorrect)!;

    await DailyQuestionAttempt.deleteMany({ userId: student._id });
    const checkRes = await request(app)
      .post('/api/quiz/check')
      .set('Cookie', studentCookie)
      .send({
        questionId: String(dbQ!._id),
        selectedOptionId: wrongOpt.id,
        mode: 'daily',
        classSlug: 'class-10',
      });

    expect(checkRes.status).toBe(200);
    expect(checkRes.body.data.isCorrect).toBe(false);
    expect(checkRes.body.data.correctOptionId).toBeTruthy();
    expect(checkRes.body.data.explanationMarkdown).toBeTruthy();
    expect(checkRes.body.data.streak).toBeTruthy();

    // Chapter quick quiz: 5 questions on Maths Ch 1 without isCorrect, hidden (<5) on Chemistry
    const mathsQuiz = await request(app).get(
      '/api/quiz/chapter/class-10/maths/chapter-1-real-numbers'
    );
    expect(mathsQuiz.status).toBe(200);
    expect(mathsQuiz.body.data.available).toBe(true);
    expect(mathsQuiz.body.data.questions.length).toBe(5);
    for (const item of mathsQuiz.body.data.questions) {
      expect(item.explanationMarkdown).toBeUndefined();
      for (const opt of item.options) {
        expect(opt.isCorrect).toBeUndefined();
      }
    }

    const emptyChapterQuiz = await request(app).get(
      '/api/quiz/chapter/class-12/chemistry/non-existent-chapter'
    );
    expect(emptyChapterQuiz.status).toBe(200);
    expect(emptyChapterQuiz.body.data.available).toBe(false);
    expect(emptyChapterQuiz.body.data.questions).toEqual([]);
  });

  it('enforces RBAC permissions and LaTeX / option validation on question bank admin CRUD', async () => {
    const validPayload = {
      questionMarkdown: 'Find $\\sqrt{144}$.',
      options: [
        { id: 'a', markdown: '$12$', isCorrect: true },
        { id: 'b', markdown: '$14$', isCorrect: false },
      ],
      explanationMarkdown: 'Since $12^2 = 144$, $\\sqrt{144} = 12$.',
      classSlug: 'class-10',
      subjectSlug: 'maths',
      difficulty: 'easy',
      status: 'draft',
    };

    // Student blocked (403)
    const studentRes = await request(app)
      .post('/api/admin/quiz-questions')
      .set('Cookie', studentCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send(validPayload);
    expect(studentRes.status).toBe(403);

    // Editor cannot publish (403)
    const editorPub = await request(app)
      .post('/api/admin/quiz-questions')
      .set('Cookie', editorCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ ...validPayload, status: 'published' });
    expect(editorPub.status).toBe(403);

    // Invalid: two correct options rejected (400)
    const twoCorrect = await request(app)
      .post('/api/admin/quiz-questions')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        ...validPayload,
        options: [
          { id: 'a', markdown: '$12$', isCorrect: true },
          { id: 'b', markdown: '$14$', isCorrect: true },
        ],
      });
    expect(twoCorrect.status).toBe(400);

    // Invalid LaTeX rejected (400)
    const badLatex = await request(app)
      .post('/api/admin/quiz-questions')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        ...validPayload,
        questionMarkdown: 'Broken math $\\frac{1$',
      });
    expect(badLatex.status).toBe(400);

    // Editor CAN create draft cleanly
    const editorDraft = await request(app)
      .post('/api/admin/quiz-questions')
      .set('Cookie', editorCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send(validPayload);
    expect(editorDraft.status).toBe(201);
    const createdId = String(editorDraft.body.data._id);
    createdQuestionIds.push(createdId);

    // Admin CAN publish the draft
    const adminPub = await request(app)
      .put(`/api/admin/quiz-questions/${createdId}/status`)
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ status: 'published' });
    expect(adminPub.status).toBe(200);
    expect(adminPub.body.data.status).toBe('published');
  });

  it('requires login, caches PDF on disk, invalidates on update, and enforces rate limits on PDF endpoint', async () => {
    const ex = await Exercise.findOne({
      classSlug: 'class-10',
      subjectSlug: 'maths',
      slug: 'exercise-1-1',
    }).lean();
    expect(ex).toBeTruthy();

    const exId = String(ex!._id);
    await clearPdfCacheForExercise(exId);

    // Logged out -> 401
    const unauthRes = await request(app).get(`/api/me/exercises/${exId}/pdf`);
    expect(unauthRes.status).toBe(401);

    // Print engine mode returns fallback instruction
    process.env.PDF_ENGINE = 'print';
    const printModeRes = await request(app)
      .get(`/api/me/exercises/${exId}/pdf`)
      .set('Cookie', studentCookie);
    expect(printModeRes.status).toBe(200);
    expect(printModeRes.body.fallback).toBe('print');

    // Chromium mode with injected mock renderer validates cache + invalidation
    process.env.PDF_ENGINE = 'chromium';
    let renderCalls = 0;
    setPdfRenderOverrideForTests(async (input) => {
      renderCalls += 1;
      return Buffer.from(`%PDF-1.4\n% Mock PDF for ${input.title}\n%%EOF`, 'utf8');
    });

    const firstPdf = await request(app)
      .get(`/api/me/exercises/${exId}/pdf`)
      .set('Cookie', studentCookie);
    expect(firstPdf.status).toBe(200);
    expect(firstPdf.headers['content-type']).toContain('application/pdf');
    expect(firstPdf.headers['x-pdf-cache']).toBe('MISS');
    expect(renderCalls).toBe(1);

    const ts1 = new Date(
      ex!.contentUpdatedAt || ex!.updatedAt || ex!.publishedAt || Date.now()
    ).getTime();
    const cacheFile1 = getPdfCacheFilePath(exId, ts1);
    expect(fs.existsSync(cacheFile1)).toBe(true);

    // Second request serves from disk cache without calling renderer again
    const cachedPdf = await request(app)
      .get(`/api/me/exercises/${exId}/pdf`)
      .set('Cookie', studentCookie);
    expect(cachedPdf.status).toBe(200);
    expect(cachedPdf.headers['x-pdf-cache']).toBe('HIT');
    expect(renderCalls).toBe(1);

    // Simulate exercise content update -> old cache invalidates, new cache renders
    const newTs = new Date(ts1 + 60000);
    await Exercise.updateOne({ _id: ex!._id }, { $set: { contentUpdatedAt: newTs } });

    const invalidatedPdf = await request(app)
      .get(`/api/me/exercises/${exId}/pdf`)
      .set('Cookie', studentCookie);
    expect(invalidatedPdf.status).toBe(200);
    expect(invalidatedPdf.headers['x-pdf-cache']).toBe('MISS');
    expect(renderCalls).toBe(2);
    expect(fs.existsSync(cacheFile1)).toBe(false);

    // Verify per-user rate limit triggers cleanly (>10 calls/min for same user)
    let hit429 = false;
    for (let i = 0; i < 12; i++) {
      const r = await request(app)
        .get(`/api/me/exercises/${exId}/pdf`)
        .set('Cookie', studentCookie);
      if (r.status === 429) {
        hit429 = true;
        break;
      }
    }
    expect(hit429).toBe(true);

    await clearPdfCacheForExercise(exId);
    process.env.PDF_ENGINE = 'print';
  });

  it('creates, lists upcoming, and hides past ExamDates cleanly', async () => {
    const pastRes = await request(app)
      .post('/api/admin/exam-dates')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Past Test Exam Should Stay Hidden',
        examDate: '2020-01-15',
        classLevel: 10,
        enabled: true,
      });
    expect(pastRes.status).toBe(201);
    createdExamIds.push(String(pastRes.body.data._id));

    const futureRes = await request(app)
      .post('/api/admin/exam-dates')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Future Unit Test Countdown',
        examDate: '2030-03-01',
        classLevel: 10,
        board: 'cbse',
        enabled: true,
      });
    expect(futureRes.status).toBe(201);
    createdExamIds.push(String(futureRes.body.data._id));

    const publicRes = await request(app).get('/api/content/exam-dates?classLevel=10&board=cbse');
    expect(publicRes.status).toBe(200);
    const names = (publicRes.body.data as Array<{ name: string }>).map((d) => d.name);
    expect(names).toContain('Future Unit Test Countdown');
    expect(names).not.toContain('Past Test Exam Should Stay Hidden');
  });
});
