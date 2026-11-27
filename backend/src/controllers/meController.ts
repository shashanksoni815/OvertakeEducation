import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { Bookmark } from '../models/Bookmark';
import { Progress } from '../models/Progress';

const BookmarkSchema = z.object({
  targetType: z.enum(['chapter', 'exercise']),
  chapterId: z.string().min(1),
  exerciseId: z.string().optional(),
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  chapterSlug: z.string().min(1),
  exerciseSlug: z.string().optional(),
  title: z.string().min(1),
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

  const filter = {
    userId,
    targetType: data.targetType,
    chapterId: data.chapterId,
    ...(data.exerciseId ? { exerciseId: data.exerciseId } : {}),
  };

  const bookmark = await Bookmark.findOneAndUpdate(
    filter,
    {
      ...data,
      userId,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(201).json({ data: bookmark });
}

export async function removeBookmark(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { targetType, chapterId, exerciseId } = req.body as {
    targetType?: string;
    chapterId?: string;
    exerciseId?: string;
  };

  if (!targetType || !chapterId) {
    res.status(400).json({ error: 'targetType and chapterId are required' });
    return;
  }

  await Bookmark.deleteOne({
    userId,
    targetType,
    chapterId,
    ...(exerciseId ? { exerciseId } : {}),
  });

  res.json({ message: 'Bookmark removed successfully' });
}

const ProgressSchema = z.object({
  exerciseId: z.string().min(1),
  chapterId: z.string().min(1),
  subjectId: z.string().min(1),
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  chapterSlug: z.string().min(1),
  exerciseSlug: z.string().min(1),
  completed: z.boolean().default(true),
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

  const progress = await Progress.findOneAndUpdate(
    { userId, exerciseId: data.exerciseId },
    {
      ...data,
      userId,
      completedAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json({ data: progress });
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
