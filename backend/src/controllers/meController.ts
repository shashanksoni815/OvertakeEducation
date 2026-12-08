import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { Bookmark } from '../models/Bookmark';
import { Chapter } from '../models/Chapter';
import { DailyQuestion } from '../models/DailyQuestion';
import { DailyQuestionAttempt } from '../models/DailyQuestionAttempt';
import { Exercise } from '../models/Exercise';
import { Progress } from '../models/Progress';
import { RecentView } from '../models/RecentView';
import { Solution } from '../models/Solution';
import { User } from '../models/User';
import { UserBadge } from '../models/UserBadge';
import { getIstDateKey } from '../constants/badges';
import { getProgressSummaryAndRecommendations } from '../services/progressService';
import { generateOrGetCachedExercisePdf, getPdfEngine } from '../services/pdfService';
import { deleteUserCascade } from '../services/accountService';
import { buildAccountDeletedTemplate, enqueueEmail } from '../services/emailService';
import {
  buildStreakSummary,
  evaluateAndAwardBadges,
  getAllBadgesWithStatus,
  recordStudyActivity,
} from '../services/streakService';

const BookmarkSchema = z.object({
  targetType: z.enum(['chapter', 'exercise', 'solution']).default('solution'),
  chapterId: z.string().min(1),
  exerciseId: z.string().optional(),
  solutionId: z.string().optional(),
  classSlug: z.string().optional(),
  subjectSlug: z.string().optional(),
  chapterSlug: z.string().optional(),
  exerciseSlug: z.string().optional(),
  title: z.string().optional(),
});

export async function getBookmarks(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const bookmarks = await Bookmark.find({ userId }).sort({ createdAt: -1 }).lean();
  res.json({ data: bookmarks });
}

export async function addBookmark(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const data = BookmarkSchema.parse(req.body);

  let classSlug = data.classSlug || '';
  let subjectSlug = data.subjectSlug || '';
  let chapterSlug = data.chapterSlug || '';
  let exerciseSlug = data.exerciseSlug || '';
  let title = data.title || '';

  if (!classSlug || !subjectSlug || !chapterSlug || !title) {
    const [ch, ex, sol] = await Promise.all([
      Chapter.findById(data.chapterId).select('classSlug subjectSlug slug title').lean(),
      data.exerciseId
        ? Exercise.findById(data.exerciseId).select('slug title chapterSlug classSlug subjectSlug').lean()
        : null,
      data.solutionId
        ? Solution.findById(data.solutionId).select('questionNumber title').lean()
        : null,
    ]);
    if (ch) {
      classSlug = classSlug || ch.classSlug;
      subjectSlug = subjectSlug || ch.subjectSlug;
      chapterSlug = chapterSlug || ch.slug;
    }
    if (ex) {
      classSlug = classSlug || ex.classSlug;
      subjectSlug = subjectSlug || ex.subjectSlug;
      chapterSlug = chapterSlug || ex.chapterSlug;
      exerciseSlug = exerciseSlug || ex.slug;
    }
    if (!title) {
      if (sol) {
        title = `${ex?.title || 'Exercise'} • Q${sol.questionNumber}`;
      } else if (ex) {
        title = ex.title;
      } else if (ch) {
        title = ch.title;
      } else {
        title = 'Saved Study Item';
      }
    }
  }

  const filter: Record<string, unknown> = {
    userId,
    targetType: data.targetType,
    chapterId: data.chapterId,
    exerciseId: data.exerciseId || undefined,
    solutionId: data.solutionId || undefined,
  };

  const bookmark = await Bookmark.findOneAndUpdate(
    filter,
    {
      ...data,
      classSlug: classSlug || 'class-10',
      subjectSlug: subjectSlug || 'maths',
      chapterSlug: chapterSlug || 'chapter',
      exerciseSlug: exerciseSlug || undefined,
      title,
      userId,
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  const newBadges = await evaluateAndAwardBadges(userId);
  res.status(201).json({ data: bookmark, newBadges });
}

const RemoveBookmarkSchema = z.object({
  bookmarkId: z.string().optional(),
  targetType: z.enum(['chapter', 'exercise', 'solution']).optional(),
  chapterId: z.string().optional(),
  exerciseId: z.string().optional(),
  solutionId: z.string().optional(),
});

export async function removeBookmark(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const data = RemoveBookmarkSchema.parse(req.body);

  if (data.bookmarkId) {
    await Bookmark.deleteOne({ _id: data.bookmarkId, userId });
    res.json({ message: 'Bookmark removed successfully' });
    return;
  }

  const query: Record<string, unknown> = { userId };
  if (data.solutionId) {
    query.solutionId = data.solutionId;
  } else {
    if (data.targetType) query.targetType = data.targetType;
    if (data.chapterId) query.chapterId = data.chapterId;
    if (data.exerciseId) query.exerciseId = data.exerciseId;
  }

  await Bookmark.deleteOne(query);
  res.json({ message: 'Bookmark removed successfully' });
}

const ProgressSchema = z.object({
  exerciseId: z.string().min(1),
  chapterId: z.string().optional(),
  subjectId: z.string().optional(),
  classSlug: z.string().optional(),
  subjectSlug: z.string().optional(),
  chapterSlug: z.string().optional(),
  exerciseSlug: z.string().optional(),
  completed: z.boolean().optional(),
  status: z.enum(['started', 'completed']).optional(),
});

export async function getProgress(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const subjectId = req.query.subjectId as string | undefined;
  const filter: Record<string, unknown> = { userId, completed: true };
  if (subjectId) {
    filter.subjectId = subjectId;
  }

  const progress = await Progress.find(filter).lean();
  res.json({ data: progress });
}

export async function markProgress(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const data = ProgressSchema.parse(req.body);
  const completed =
    data.completed !== undefined ? data.completed : data.status !== 'started';

  const exercise = await Exercise.findById(data.exerciseId)
    .populate({ path: 'chapterId', select: 'subjectId' })
    .lean();

  if (!exercise) {
    res.status(404).json({ error: 'Exercise not found' });
    return;
  }

  const populatedChapter = exercise.chapterId as unknown as {
    _id: unknown;
    subjectId?: unknown;
  };
  const resolvedChapterId = data.chapterId || String(populatedChapter?._id || exercise.chapterId);
  const resolvedSubjectId =
    data.subjectId && /^[0-9a-fA-F]{24}$/.test(data.subjectId)
      ? data.subjectId
      : populatedChapter?.subjectId
        ? String(populatedChapter.subjectId)
        : resolvedChapterId;

  const progress = await Progress.findOneAndUpdate(
    { userId, exerciseId: data.exerciseId },
    {
      userId,
      exerciseId: exercise._id,
      chapterId: resolvedChapterId,
      subjectId: resolvedSubjectId,
      classSlug: data.classSlug || exercise.classSlug,
      subjectSlug: data.subjectSlug || exercise.subjectSlug,
      chapterSlug: data.chapterSlug || exercise.chapterSlug,
      exerciseSlug: data.exerciseSlug || exercise.slug,
      completed,
      completedAt: new Date(),
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  let streakResult = null;
  if (completed) {
    streakResult = await recordStudyActivity(userId, 'exercise');
  }

  res.json({
    data: progress,
    streak: streakResult?.streak ?? null,
    newBadges: streakResult?.newBadges ?? [],
  });
}

export async function unmarkProgress(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { exerciseId } = req.body as { exerciseId?: string };
  if (!exerciseId) {
    res.status(400).json({ error: 'exerciseId is required' });
    return;
  }

  await Progress.deleteOne({ userId, exerciseId });
  res.json({ message: 'Progress unmarked' });
}

const ProfileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Display name must be at least 2 characters').max(80),
  preferredBoard: z.enum(['cbse', 'mp-board']),
  preferredClass: z.number().int().min(6).max(12),
});

export async function updateProfile(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const data = ProfileUpdateSchema.parse(req.body);

  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        name: data.name,
        preferredBoard: data.preferredBoard,
        preferredClass: data.preferredClass,
      },
    },
    { returnDocument: 'after' }
  ).select('-password');

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      preferredBoard: user.preferredBoard || 'cbse',
      preferredClass: user.preferredClass || 10,
    },
    message: 'Preferences updated successfully',
  });
}

const RecentViewSchema = z.object({
  targetType: z.enum(['chapter', 'exercise']),
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  chapterSlug: z.string().min(1),
  exerciseSlug: z.string().optional().default(''),
  title: z.string().min(1).max(200),
});

export async function recordRecentView(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const data = RecentViewSchema.parse(req.body);
  const view = await RecentView.findOneAndUpdate(
    {
      userId,
      classSlug: data.classSlug,
      subjectSlug: data.subjectSlug,
      chapterSlug: data.chapterSlug,
      exerciseSlug: data.exerciseSlug || '',
    },
    {
      $set: {
        targetType: data.targetType,
        title: data.title,
        viewedAt: new Date(),
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  // Enforce a hard cap of 20 recent views per user
  const overflow = await RecentView.find({ userId })
    .sort({ viewedAt: -1 })
    .skip(20)
    .select('_id')
    .lean();

  if (overflow.length > 0) {
    await RecentView.deleteMany({ _id: { $in: overflow.map((doc) => doc._id) } });
  }

  res.status(201).json({ data: view });
}

export async function clearRecentViews(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  await RecentView.deleteMany({ userId });
  res.json({ message: 'Recent history cleared' });
}

export async function getDashboard(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const user = await User.findById(userId).select('-password').lean();
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const preferredClass = user.preferredClass || 10;
  const preferredClassSlug = `class-${preferredClass}`;
  const todayKey = getIstDateKey();

  const [progressSummary, recentViews, bookmarks, earnedBadges, dailyQ, dailyAttempt] =
    await Promise.all([
      getProgressSummaryAndRecommendations(userId, preferredClass),
      RecentView.find({ userId }).sort({ viewedAt: -1 }).limit(20).lean(),
      Bookmark.find({ userId }).sort({ createdAt: -1 }).limit(30).lean(),
      UserBadge.find({ userId }).select('badgeKey earnedAt').lean(),
      DailyQuestion.findOne({ classSlug: preferredClassSlug, dateKey: todayKey }).lean(),
      DailyQuestionAttempt.findOne({
        userId,
        classSlug: preferredClassSlug,
        dateKey: todayKey,
      }).lean(),
    ]);

  const streak = buildStreakSummary(user.streak);
  const badges = getAllBadgesWithStatus(earnedBadges);

  res.json({
    data: {
      profile: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        preferredBoard: user.preferredBoard || 'cbse',
        preferredClass,
      },
      streak,
      stats: {
        dailyCorrectCount: user.stats?.dailyCorrectCount ?? 0,
        dailyAttemptCount: user.stats?.dailyAttemptCount ?? 0,
        quizzesCompleted: user.stats?.quizzesCompleted ?? 0,
        exercisesCompleted: progressSummary.completedExerciseIds.length,
        badgesEarned: badges.filter((b) => b.earned).length,
        totalBadges: badges.length,
      },
      progressSummary: {
        subjects: progressSummary.subjects,
        chapters: progressSummary.chapters,
        completedExerciseIds: progressSummary.completedExerciseIds,
      },
      recommendedNext: progressSummary.recommendedNext,
      recentViews,
      bookmarks,
      badges,
      dailyQuestionStatus: {
        classSlug: preferredClassSlug,
        dateKey: todayKey,
        available: Boolean(dailyQ),
        attempted: Boolean(dailyAttempt),
        isCorrect: dailyAttempt?.isCorrect ?? null,
      },
    },
  });
}

export async function downloadExercisePdf(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Authentication required to download PDFs' });
    return;
  }

  const exerciseId = String(req.params.exerciseId || '');
  if (!/^[0-9a-fA-F]{24}$/.test(exerciseId)) {
    res.status(400).json({ error: 'Invalid exercise ID' });
    return;
  }

  const exercise = await Exercise.findOne({
    _id: exerciseId,
    status: 'published',
    deletedAt: null,
  })
    .populate({ path: 'chapterId', select: 'title chapterNumber classLevelId subjectId' })
    .lean();

  if (!exercise) {
    res.status(404).json({ error: 'Exercise not found' });
    return;
  }

  if (getPdfEngine() === 'print') {
    res.status(200).json({
      fallback: 'print',
      reason: 'PDF_ENGINE is set to browser print mode',
    });
    return;
  }

  const chapterDoc = exercise.chapterId as unknown as {
    title?: string;
    chapterNumber?: number;
  };
  const updatedAtMs = new Date(
    exercise.contentUpdatedAt || exercise.updatedAt || exercise.publishedAt || Date.now()
  ).getTime();

  const classLabel = exercise.classSlug.replace('class-', 'Class ');
  const subjectName =
    exercise.subjectSlug.charAt(0).toUpperCase() +
    exercise.subjectSlug.slice(1).replace(/-/g, ' ');

  try {
    const { buffer, cacheHit } = await generateOrGetCachedExercisePdf({
      exerciseId: String(exercise._id),
      updatedAtMs,
      classSlug: exercise.classSlug,
      subjectSlug: exercise.subjectSlug,
      chapterSlug: exercise.chapterSlug,
      exerciseSlug: exercise.slug,
      title: exercise.title,
      classLabel,
      subjectName,
      chapterTitle: chapterDoc?.title || exercise.chapterSlug,
    });

    const filename = `${exercise.classSlug}-${exercise.subjectSlug}-${exercise.slug}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('X-PDF-Cache', cacheHit ? 'HIT' : 'MISS');
    res.send(buffer);
  } catch (err) {
    console.warn('Chromium PDF unavailable, falling back to browser print:', err);
    res.status(200).json({
      fallback: 'print',
      reason: 'Headless Chromium unavailable on host',
    });
  }
}

export async function exportMyData(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const user = await User.findById(userId)
    .select(
      'name email role preferredBoard preferredClass isEmailVerified ageBand accountStatus consents streak stats createdAt updatedAt'
    )
    .lean();

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const [bookmarks, progress, badges, recentViews, dailyQuestionAttempts] = await Promise.all([
    Bookmark.find({ userId }).lean(),
    Progress.find({ userId }).lean(),
    UserBadge.find({ userId }).lean(),
    RecentView.find({ userId }).lean(),
    DailyQuestionAttempt.find({ userId }).lean(),
  ]);

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="overtake-my-data.json"');
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    exportedAt: new Date().toISOString(),
    profile: user,
    bookmarks,
    progress,
    badges,
    recentViews,
    dailyQuestionAttempts,
  });
}

const DeleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required to delete your account'),
});

export async function deleteMyAccount(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { password } = DeleteAccountSchema.parse(req.body);
  const user = await User.findById(userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    res.status(401).json({ error: 'Incorrect password. Account deletion cancelled.' });
    return;
  }

  const deleted = await deleteUserCascade(userId);
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');

  if (deleted) {
    const tpl = buildAccountDeletedTemplate(deleted.name);
    await enqueueEmail({ to: deleted.email, ...tpl });
  }

  res.json({
    message: 'Your account and all personal data have been permanently deleted.',
  });
}
