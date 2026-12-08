import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { getIstDateKey } from '../constants/badges';
import { DailyQuestion } from '../models/DailyQuestion';
import { DailyQuestionAttempt } from '../models/DailyQuestionAttempt';
import { IQuizQuestion, QuizQuestion } from '../models/QuizQuestion';
import { User } from '../models/User';
import { recordStudyActivity } from '../services/streakService';
import { logAudit } from '../utils/auditLogger';
import { QuizQuestionInputSchema, validateQuizQuestionContent } from '../utils/quizValidator';

const publishedQuizFilter = () => ({
  status: 'published' as const,
  deletedAt: null,
  publishedAt: { $lte: new Date() },
});

function toPublicQuestionDto(q: Pick<
  IQuizQuestion,
  '_id' | 'questionMarkdown' | 'options' | 'classSlug' | 'subjectSlug' | 'chapterSlug' | 'difficulty' | 'isSample'
>) {
  return {
    _id: String(q._id),
    questionMarkdown: q.questionMarkdown,
    // Security rule: NEVER include isCorrect or explanationMarkdown in public question payloads
    options: (q.options || []).map((opt) => ({
      id: opt.id,
      markdown: opt.markdown,
    })),
    classSlug: q.classSlug,
    subjectSlug: q.subjectSlug,
    chapterSlug: q.chapterSlug || null,
    difficulty: q.difficulty,
    isSample: Boolean(q.isSample),
  };
}

function normalizeClassSlug(raw?: string): string {
  if (!raw) return 'class-10';
  const trimmed = raw.trim().toLowerCase();
  if (/^class-(6|7|8|9|10|11|12)$/.test(trimmed)) return trimmed;
  if (/^(6|7|8|9|10|11|12)$/.test(trimmed)) return `class-${trimmed}`;
  return 'class-10';
}

export async function getDailyQuestion(req: AuthRequest, res: Response): Promise<void> {
  const classSlug = normalizeClassSlug(
    typeof req.query.classSlug === 'string' ? req.query.classSlug : undefined
  );
  const dateKey = getIstDateKey();

  let daily = await DailyQuestion.findOne({ classSlug, dateKey }).lean();
  let question = daily
    ? await QuizQuestion.findOne({ _id: daily.questionId, ...publishedQuizFilter() }).lean()
    : null;

  if (!question) {
    const pool = await QuizQuestion.find({ classSlug, ...publishedQuizFilter() })
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    if (pool.length === 0) {
      res.set('Cache-Control', 'no-store');
      res.json({ data: null });
      return;
    }

    const recentHistory = await DailyQuestion.find({ classSlug })
      .sort({ dateKey: -1 })
      .limit(pool.length)
      .lean();

    const recentlyUsedIds = new Set(recentHistory.map((d) => String(d.questionId)));
    const unseen = pool.filter((item) => !recentlyUsedIds.has(String(item._id)));

    let chosen = unseen[0];
    if (!chosen) {
      // Pool exhausted: cycle cleanly avoiding yesterday's question if pool has > 1
      const mostRecentId = recentHistory[0] ? String(recentHistory[0].questionId) : null;
      const orderedBackfill = [...recentHistory]
        .reverse()
        .map((h) => pool.find((p) => String(p._id) === String(h.questionId)))
        .filter((item): item is (typeof pool)[number] => Boolean(item));
      chosen =
        orderedBackfill.find((item) => String(item._id) !== mostRecentId) ||
        pool[0];
    }

    daily = await DailyQuestion.findOneAndUpdate(
      { classSlug, dateKey },
      { $setOnInsert: { classSlug, dateKey, questionId: chosen._id } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean();

    const finalId = daily?.questionId || chosen._id;
    question =
      String(finalId) === String(chosen._id)
        ? chosen
        : await QuizQuestion.findById(finalId).lean();
  }

  if (!question) {
    res.json({ data: null });
    return;
  }

  let attemptResult: {
    selectedOptionId: string;
    isCorrect: boolean;
    correctOptionId: string;
    explanationMarkdown: string;
  } | null = null;

  if (req.user?.userId) {
    const existingAttempt = await DailyQuestionAttempt.findOne({
      userId: req.user.userId,
      classSlug,
      dateKey,
    }).lean();
    if (existingAttempt) {
      const correctOption = question.options.find((o) => o.isCorrect);
      attemptResult = {
        selectedOptionId: existingAttempt.selectedOptionId,
        isCorrect: existingAttempt.isCorrect,
        correctOptionId: correctOption?.id || '',
        explanationMarkdown: question.explanationMarkdown,
      };
    }
  }

  res.set('Cache-Control', 'no-store');
  res.json({
    data: {
      dateKey,
      classSlug,
      question: toPublicQuestionDto(question),
      attempt: attemptResult,
    },
  });
}

const CheckQuizSchema = z.object({
  questionId: z.string().min(1),
  selectedOptionId: z.string().min(1),
  mode: z.enum(['daily', 'practice']).default('daily'),
  classSlug: z.string().optional(),
});

export async function checkQuizAnswer(req: AuthRequest, res: Response): Promise<void> {
  const data = CheckQuizSchema.parse(req.body);
  if (!/^[0-9a-fA-F]{24}$/.test(data.questionId)) {
    res.status(400).json({ error: 'Invalid question ID' });
    return;
  }

  const question = await QuizQuestion.findOne({
    _id: data.questionId,
    ...publishedQuizFilter(),
  }).lean();

  if (!question) {
    res.status(404).json({ error: 'Question not found' });
    return;
  }

  const chosenOpt = question.options.find((o) => o.id === data.selectedOptionId);
  if (!chosenOpt) {
    res.status(400).json({ error: 'Selected option does not belong to this question' });
    return;
  }

  const correctOpt = question.options.find((o) => o.isCorrect);
  const isCorrect = Boolean(chosenOpt.isCorrect);

  let alreadyAnswered = false;
  let streak = null;
  let newBadges: unknown[] = [];

  if (req.user?.userId && data.mode === 'daily') {
    const classSlug = normalizeClassSlug(data.classSlug || question.classSlug);
    const dateKey = getIstDateKey();

    const existing = await DailyQuestionAttempt.findOne({
      userId: req.user.userId,
      classSlug,
      dateKey,
    }).lean();

    if (existing) {
      alreadyAnswered = true;
    } else {
      try {
        await DailyQuestionAttempt.create({
          userId: req.user.userId,
          classSlug,
          dateKey,
          questionId: question._id,
          selectedOptionId: data.selectedOptionId,
          isCorrect,
          answeredAt: new Date(),
        });

        await User.findByIdAndUpdate(req.user.userId, {
          $inc: {
            'stats.dailyAttemptCount': 1,
            ...(isCorrect ? { 'stats.dailyCorrectCount': 1 } : {}),
          },
        });

        // Both right and wrong answers count as study activity for the streak
        const activity = await recordStudyActivity(req.user.userId, 'daily_question');
        streak = activity.streak;
        newBadges = activity.newBadges;
      } catch (err: unknown) {
        const mongoErr = err as { code?: number };
        if (mongoErr?.code === 11000) {
          alreadyAnswered = true;
        } else {
          throw err;
        }
      }
    }
  }

  res.json({
    data: {
      questionId: String(question._id),
      selectedOptionId: data.selectedOptionId,
      isCorrect,
      correctOptionId: correctOpt?.id || '',
      explanationMarkdown: question.explanationMarkdown,
      alreadyAnswered,
      streak,
      newBadges,
    },
  });
}

export async function getChapterQuickQuiz(req: Request, res: Response): Promise<void> {
  const classSlug = String(req.params.classSlug || '').toLowerCase();
  const subjectSlug = String(req.params.subjectSlug || '').toLowerCase();
  const chapterSlug = String(req.params.chapterSlug || '').toLowerCase();

  const pool = await QuizQuestion.find({
    classSlug,
    subjectSlug,
    chapterSlug,
    ...publishedQuizFilter(),
  })
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  if (pool.length < 5) {
    res.json({
      data: {
        available: false,
        totalAvailable: pool.length,
        questions: [],
      },
    });
    return;
  }

  res.json({
    data: {
      available: true,
      totalAvailable: pool.length,
      questions: pool.slice(0, 5).map(toPublicQuestionDto),
    },
  });
}

const ChapterQuizSubmitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOptionId: z.string().min(1),
      })
    )
    .min(1)
    .max(10),
});

export async function submitChapterQuickQuiz(req: AuthRequest, res: Response): Promise<void> {
  const classSlug = String(req.params.classSlug || '').toLowerCase();
  const subjectSlug = String(req.params.subjectSlug || '').toLowerCase();
  const chapterSlug = String(req.params.chapterSlug || '').toLowerCase();

  const { answers } = ChapterQuizSubmitSchema.parse(req.body);
  const questionIds = answers.map((a) => a.questionId).filter((id) => /^[0-9a-fA-F]{24}$/.test(id));

  const questions = await QuizQuestion.find({
    _id: { $in: questionIds },
    classSlug,
    subjectSlug,
    chapterSlug,
    ...publishedQuizFilter(),
  }).lean();

  const qMap = new Map(questions.map((q) => [String(q._id), q]));
  let score = 0;

  const results = answers.map((ans) => {
    const q = qMap.get(ans.questionId);
    if (!q) {
      return {
        questionId: ans.questionId,
        selectedOptionId: ans.selectedOptionId,
        correctOptionId: '',
        isCorrect: false,
        explanationMarkdown: 'Question unavailable.',
      };
    }
    const chosen = q.options.find((o) => o.id === ans.selectedOptionId);
    const correct = q.options.find((o) => o.isCorrect);
    const isCorrect = Boolean(chosen?.isCorrect);
    if (isCorrect) score += 1;

    return {
      questionId: String(q._id),
      selectedOptionId: ans.selectedOptionId,
      correctOptionId: correct?.id || '',
      isCorrect,
      explanationMarkdown: q.explanationMarkdown,
    };
  });

  let streak = null;
  let newBadges: unknown[] = [];

  if (req.user?.userId && results.length > 0) {
    await User.findByIdAndUpdate(req.user.userId, {
      $inc: { 'stats.quizzesCompleted': 1 },
    });
    const activity = await recordStudyActivity(req.user.userId, 'quiz');
    streak = activity.streak;
    newBadges = activity.newBadges;
  }

  res.json({
    data: {
      score,
      total: answers.length,
      results,
      streak,
      newBadges,
    },
  });
}

// ==========================================
// ADMIN QUESTION BANK CRUD
// ==========================================

export async function listAdminQuizQuestions(req: AuthRequest, res: Response): Promise<void> {
  const { classSlug, subjectSlug, chapterSlug, status } = req.query as {
    classSlug?: string;
    subjectSlug?: string;
    chapterSlug?: string;
    status?: string;
  };

  const filter: Record<string, unknown> = { deletedAt: null };
  if (classSlug) filter.classSlug = classSlug.toLowerCase();
  if (subjectSlug) filter.subjectSlug = subjectSlug.toLowerCase();
  if (chapterSlug) filter.chapterSlug = chapterSlug.toLowerCase();
  if (status) filter.status = status;

  const questions = await QuizQuestion.find(filter)
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();

  res.json({ data: questions });
}

export async function saveAdminQuizQuestion(req: AuthRequest, res: Response): Promise<void> {
  const id = req.params.id ? String(req.params.id) : undefined;
  const userRole = req.user?.role;
  const parsed = QuizQuestionInputSchema.parse(req.body);

  const issues = validateQuizQuestionContent({
    questionMarkdown: parsed.questionMarkdown,
    options: parsed.options,
    explanationMarkdown: parsed.explanationMarkdown,
  });

  if (issues.length > 0) {
    res.status(400).json({ error: issues[0].message, issues });
    return;
  }

  const targetStatus = parsed.status || (id ? undefined : 'draft');

  // RBAC: Editors cannot edit published items or publish directly
  if (userRole === 'editor') {
    if (
      targetStatus &&
      !['draft', 'in_review'].includes(targetStatus)
    ) {
      res.status(403).json({ error: 'Editors cannot publish or archive quiz questions.' });
      return;
    }
    if (id) {
      const existing = await QuizQuestion.findById(id).select('status').lean();
      if (existing && existing.status === 'published') {
        res.status(403).json({ error: 'Editors cannot modify already published quiz questions.' });
        return;
      }
    }
  }

  const payload = {
    questionMarkdown: parsed.questionMarkdown.trim(),
    options: parsed.options.map((opt) => ({
      id: opt.id.trim(),
      markdown: opt.markdown.trim(),
      isCorrect: Boolean(opt.isCorrect),
    })),
    explanationMarkdown: parsed.explanationMarkdown.trim(),
    classSlug: parsed.classSlug.trim().toLowerCase(),
    subjectSlug: parsed.subjectSlug.trim().toLowerCase(),
    chapterSlug: parsed.chapterSlug ? parsed.chapterSlug.trim().toLowerCase() : undefined,
    difficulty: parsed.difficulty,
    isSample: Boolean(parsed.isSample),
    ...(targetStatus ? { status: targetStatus } : {}),
    ...(parsed.publishedAt ? { publishedAt: new Date(parsed.publishedAt) } : {}),
    updatedBy: req.user?.userId,
  };

  let question;
  if (id) {
    question = await QuizQuestion.findByIdAndUpdate(
      id,
      { $set: payload, $inc: { version: 1 } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!question) {
      res.status(404).json({ error: 'Quiz question not found' });
      return;
    }
    await logAudit(req, {
      action: 'quiz.update',
      targetType: 'QuizQuestion',
      targetId: id,
      summary: `Updated quiz question (${payload.classSlug}/${payload.subjectSlug})`,
    });
  } else {
    question = await QuizQuestion.create({
      ...payload,
      createdBy: req.user?.userId,
    });
    await logAudit(req, {
      action: 'quiz.create',
      targetType: 'QuizQuestion',
      targetId: String(question._id),
      summary: `Created quiz question (${payload.classSlug}/${payload.subjectSlug})`,
    });
  }

  res.status(id ? 200 : 201).json({ data: question });
}

const QuizStatusSchema = z.object({
  status: z.enum(['draft', 'in_review', 'scheduled', 'published', 'archived']),
});

export async function changeAdminQuizStatus(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id || '');
  const { status } = QuizStatusSchema.parse(req.body);
  const role = req.user?.role;

  if (role === 'editor' && !['draft', 'in_review'].includes(status)) {
    res.status(403).json({ error: 'Only admins can publish or archive quiz questions.' });
    return;
  }

  const question = await QuizQuestion.findById(id);
  if (!question || question.deletedAt) {
    res.status(404).json({ error: 'Quiz question not found' });
    return;
  }

  if (status === 'published') {
    const issues = validateQuizQuestionContent({
      questionMarkdown: question.questionMarkdown,
      options: question.options,
      explanationMarkdown: question.explanationMarkdown,
    });
    if (issues.length > 0) {
      res.status(400).json({ error: issues[0].message, issues });
      return;
    }
    question.publishedAt = question.publishedAt || new Date();
  }

  question.status = status;
  question.updatedBy = req.user?.userId as unknown as IQuizQuestion['updatedBy'];
  await question.save();

  await logAudit(req, {
    action: 'quiz.status',
    targetType: 'QuizQuestion',
    targetId: id,
    summary: `Changed quiz question status to ${status}`,
  });

  res.json({ data: question });
}

export async function deleteAdminQuizQuestion(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id || '');
  const existing = await QuizQuestion.findByIdAndUpdate(
    id,
    { $set: { deletedAt: new Date(), status: 'archived' } },
    { returnDocument: 'after' }
  );

  if (!existing) {
    res.status(404).json({ error: 'Quiz question not found' });
    return;
  }

  await logAudit(req, {
    action: 'quiz.delete',
    targetType: 'QuizQuestion',
    targetId: id,
    summary: 'Archived / soft-deleted quiz question',
  });

  res.json({ message: 'Quiz question archived' });
}
