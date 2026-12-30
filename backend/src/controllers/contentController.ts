import { Request, Response } from 'express';
import { z } from 'zod';
import { Board } from '../models/Board';
import { ClassLevel } from '../models/ClassLevel';
import { Subject } from '../models/Subject';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { PageViewDaily } from '../models/PageViewDaily';
import { Solution } from '../models/Solution';
import { getLastNDaysIstKeys } from '../constants/badges';
import { verifyPdfPrintToken } from '../services/pdfService';

const publishedFilter = () => ({
  status: 'published' as const,
  deletedAt: null,
  publishedAt: { $lte: new Date() },
});

async function isArchivedOrDeleted(
  model: { findOne: (q: Record<string, unknown>) => { select: (s: string) => { lean: () => Promise<any> } } },
  query: Record<string, unknown>
): Promise<boolean> {
  const existing = await model
    .findOne({
      ...query,
      $or: [{ status: 'archived' }, { deletedAt: { $ne: null } }],
    })
    .select('_id')
    .lean();
  return Boolean(existing);
}

export async function getBoards(_req: Request, res: Response): Promise<void> {
  const boards = await Board.find(publishedFilter()).select('-__v').sort({ name: 1 }).lean();
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ data: boards });
}

export async function getClasses(_req: Request, res: Response): Promise<void> {
  const classes = await ClassLevel.find(publishedFilter()).select('-__v').sort({ level: 1 }).lean();
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ data: classes });
}

const ClassSlugParam = z.object({
  classSlug: z.string().min(1),
});

export async function getClassDetail(req: Request, res: Response): Promise<void> {
  const { classSlug } = ClassSlugParam.parse(req.params);

  const classItem = await ClassLevel.findOne({ slug: classSlug, ...publishedFilter() })
    .select('-__v')
    .lean();

  if (!classItem) {
    if (await isArchivedOrDeleted(ClassLevel, { slug: classSlug })) {
      res.status(410).json({ error: 'Class content has been archived or removed', gone: true });
      return;
    }
    res.status(404).json({ error: 'Class not found' });
    return;
  }

  const subjects = await Subject.find({ classSlug, ...publishedFilter() })
    .select('-__v')
    .sort({ order: 1, name: 1 })
    .lean();

  // Aggregate chapter counts per subject
  const chapterCounts = await Chapter.aggregate([
    { $match: { classSlug, ...publishedFilter() } },
    { $group: { _id: '$subjectSlug', count: { $sum: 1 } } },
  ]);

  const countMap = new Map<string, number>();
  for (const item of chapterCounts) {
    countMap.set(item._id as string, item.count as number);
  }

  const subjectsWithCounts = subjects.map((sub) => ({
    ...sub,
    chaptersCount: countMap.get(sub.slug) ?? 0,
  }));

  // Popular chapters in this class
  const popularChapters = await Chapter.find({ classSlug, ...publishedFilter() })
    .select('title slug chapterNumber subjectSlug badge order')
    .sort({ featured: -1, order: 1 })
    .limit(4)
    .lean();

  res.set('Cache-Control', 'public, max-age=60');
  res.json({
    data: {
      class: classItem,
      subjects: subjectsWithCounts,
      popularChapters,
    },
  });
}

const SubjectParam = z.object({
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
});

export async function getSubjectDetail(req: Request, res: Response): Promise<void> {
  const { classSlug, subjectSlug } = SubjectParam.parse(req.params);

  const [classItem, subject] = await Promise.all([
    ClassLevel.findOne({ slug: classSlug, ...publishedFilter() }).select('label slug level').lean(),
    Subject.findOne({ classSlug, slug: subjectSlug, ...publishedFilter() }).select('-__v').lean(),
  ]);

  if (!classItem || !subject) {
    if (
      (await isArchivedOrDeleted(ClassLevel, { slug: classSlug })) ||
      (await isArchivedOrDeleted(Subject, { classSlug, slug: subjectSlug }))
    ) {
      res.status(410).json({ error: 'Subject content has been archived or removed', gone: true });
      return;
    }
    res.status(404).json({ error: 'Subject not found' });
    return;
  }

  const chapters = await Chapter.find({ classSlug, subjectSlug, ...publishedFilter() })
    .select('-__v')
    .sort({ chapterNumber: 1, order: 1 })
    .lean();

  // Count exercises and solutions for each chapter
  const [exerciseCounts, solutionCounts] = await Promise.all([
    Exercise.aggregate([
      { $match: { classSlug, subjectSlug, ...publishedFilter() } },
      { $group: { _id: '$chapterSlug', count: { $sum: 1 } } },
    ]),
    Solution.aggregate([
      {
        $lookup: {
          from: 'exercises',
          localField: 'exerciseId',
          foreignField: '_id',
          as: 'exercise',
        },
      },
      { $unwind: '$exercise' },
      {
        $match: {
          'exercise.classSlug': classSlug,
          'exercise.subjectSlug': subjectSlug,
          ...publishedFilter(),
        },
      },
      { $group: { _id: '$exercise.chapterSlug', count: { $sum: 1 } } },
    ]),
  ]);

  const exMap = new Map<string, number>();
  for (const item of exerciseCounts) exMap.set(item._id as string, item.count as number);

  const solMap = new Map<string, number>();
  for (const item of solutionCounts) solMap.set(item._id as string, item.count as number);

  const chaptersWithCounts = chapters.map((ch) => ({
    ...ch,
    exercisesCount: exMap.get(ch.slug) ?? 0,
    solutionsCount: solMap.get(ch.slug) ?? 0,
  }));

  res.set('Cache-Control', 'public, max-age=60');
  res.json({
    data: {
      class: classItem,
      subject,
      chapters: chaptersWithCounts,
    },
  });
}

const ChapterParam = z.object({
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  chapterSlug: z.string().min(1),
});

export async function getChapterDetail(req: Request, res: Response): Promise<void> {
  const { classSlug, subjectSlug, chapterSlug } = ChapterParam.parse(req.params);

  const [classItem, subject, chapter] = await Promise.all([
    ClassLevel.findOne({ slug: classSlug, ...publishedFilter() }).select('label slug level').lean(),
    Subject.findOne({ classSlug, slug: subjectSlug, ...publishedFilter() }).select('name slug color').lean(),
    Chapter.findOne({ classSlug, subjectSlug, slug: chapterSlug, ...publishedFilter() }).select('-__v').lean(),
  ]);

  if (!classItem || !subject || !chapter) {
    if (
      (await isArchivedOrDeleted(ClassLevel, { slug: classSlug })) ||
      (await isArchivedOrDeleted(Subject, { classSlug, slug: subjectSlug })) ||
      (await isArchivedOrDeleted(Chapter, { classSlug, subjectSlug, slug: chapterSlug }))
    ) {
      res.status(410).json({ error: 'Chapter content has been archived or removed', gone: true });
      return;
    }
    res.status(404).json({ error: 'Chapter not found' });
    return;
  }

  // Exercises plus prev/next/other chapters in the same subject, fetched in parallel
  const [exercises, prevChapter, nextChapter, otherChapters] = await Promise.all([
    Exercise.find({ classSlug, subjectSlug, chapterSlug, ...publishedFilter() })
      .select('-__v')
      .sort({ order: 1, exerciseNumber: 1 })
      .lean(),
    Chapter.findOne({
      classSlug,
      subjectSlug,
      chapterNumber: { $lt: chapter.chapterNumber },
      ...publishedFilter(),
    })
      .select('title slug chapterNumber')
      .sort({ chapterNumber: -1 })
      .lean(),
    Chapter.findOne({
      classSlug,
      subjectSlug,
      chapterNumber: { $gt: chapter.chapterNumber },
      ...publishedFilter(),
    })
      .select('title slug chapterNumber')
      .sort({ chapterNumber: 1 })
      .lean(),
    Chapter.find({
      classSlug,
      subjectSlug,
      slug: { $ne: chapterSlug },
      ...publishedFilter(),
    })
      .select('title slug chapterNumber')
      .sort({ chapterNumber: 1 })
      .limit(6)
      .lean(),
  ]);

  res.set('Cache-Control', 'public, max-age=60');
  res.json({
    data: {
      class: classItem,
      subject,
      chapter,
      exercises,
      prevChapter,
      nextChapter,
      otherChapters,
    },
  });
}

const ExerciseParam = z.object({
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  chapterSlug: z.string().min(1),
  exerciseSlug: z.string().min(1),
});

export async function getExerciseDetail(req: Request, res: Response): Promise<void> {
  const { classSlug, subjectSlug, chapterSlug, exerciseSlug } = ExerciseParam.parse(req.params);

  const [classItem, subject, chapter, exercise] = await Promise.all([
    ClassLevel.findOne({ slug: classSlug, ...publishedFilter() }).select('label slug level').lean(),
    Subject.findOne({ classSlug, slug: subjectSlug, ...publishedFilter() }).select('name slug color').lean(),
    Chapter.findOne({ classSlug, subjectSlug, slug: chapterSlug, ...publishedFilter() }).select('title slug chapterNumber summary keyPoints').lean(),
    Exercise.findOne({ classSlug, subjectSlug, chapterSlug, slug: exerciseSlug, ...publishedFilter() }).select('-__v').lean(),
  ]);

  if (!classItem || !subject || !chapter || !exercise) {
    if (
      (await isArchivedOrDeleted(ClassLevel, { slug: classSlug })) ||
      (await isArchivedOrDeleted(Subject, { classSlug, slug: subjectSlug })) ||
      (await isArchivedOrDeleted(Chapter, { classSlug, subjectSlug, slug: chapterSlug })) ||
      (await isArchivedOrDeleted(Exercise, { classSlug, subjectSlug, chapterSlug, slug: exerciseSlug }))
    ) {
      res.status(410).json({ error: 'Exercise content has been archived or removed', gone: true });
      return;
    }
    res.status(404).json({ error: 'Exercise not found' });
    return;
  }

  // Independent lookups run in parallel: sidebar exercises, this exercise's solutions, related chapters
  const [chapterExercises, rawSolutions, relatedChapters] = await Promise.all([
    Exercise.find({ classSlug, subjectSlug, chapterSlug, ...publishedFilter() })
      .select('title slug exerciseNumber order')
      .sort({ order: 1, exerciseNumber: 1 })
      .lean(),
    Solution.find({ exerciseId: exercise._id, ...publishedFilter() })
      .select('-__v -isSample')
      .sort({ order: 1, questionNumber: 1 })
      .lean(),
    Chapter.find({
      classSlug,
      subjectSlug,
      slug: { $ne: chapterSlug },
      ...publishedFilter(),
    })
      .select('title slug chapterNumber')
      .sort({ chapterNumber: 1 })
      .limit(4)
      .lean(),
  ]);

  const solutions = rawSolutions.map((sol) => ({
    ...sol,
    solutionBlocks: sol.blocks || [],
    title: sol.questionText || `Question ${sol.questionNumber}`,
    difficulty: (sol as any).difficulty || 'medium',
  }));

  // Prev / next exercise
  const currentIdx = chapterExercises.findIndex((ex) => ex.slug === exerciseSlug);
  const prevExercise = currentIdx > 0 ? chapterExercises[currentIdx - 1] : null;
  const nextExercise = currentIdx >= 0 && currentIdx < chapterExercises.length - 1 ? chapterExercises[currentIdx + 1] : null;

  res.set('Cache-Control', 'public, max-age=60');
  res.json({
    data: {
      class: classItem,
      subject,
      chapter,
      exercise,
      chapterExercises,
      solutions,
      prevExercise,
      nextExercise,
      relatedChapters,
    },
  });
}

export async function getPrintExerciseDetail(req: Request, res: Response): Promise<void> {
  const { classSlug, subjectSlug, chapterSlug, exerciseSlug } = ExerciseParam.parse(req.params);
  const pdfToken =
    typeof req.query.pdfToken === 'string'
      ? req.query.pdfToken
      : typeof req.headers['x-pdf-token'] === 'string'
        ? req.headers['x-pdf-token']
        : '';

  const exercise = await Exercise.findOne({
    classSlug,
    subjectSlug,
    chapterSlug,
    slug: exerciseSlug,
    ...publishedFilter(),
  })
    .select('-__v')
    .lean();

  if (!exercise) {
    res.status(404).json({ error: 'Exercise not found' });
    return;
  }

  if (!pdfToken || !verifyPdfPrintToken(pdfToken, String(exercise._id))) {
    res.status(403).json({ error: 'Valid signed PDF token is required' });
    return;
  }

  const [classItem, subject, chapter, rawSolutions] = await Promise.all([
    ClassLevel.findOne({ slug: classSlug, ...publishedFilter() }).select('label slug level').lean(),
    Subject.findOne({ classSlug, slug: subjectSlug, ...publishedFilter() }).select('name slug color').lean(),
    Chapter.findOne({ classSlug, subjectSlug, slug: chapterSlug, ...publishedFilter() })
      .select('title slug chapterNumber summary')
      .lean(),
    Solution.find({ exerciseId: exercise._id, ...publishedFilter() })
      .select('-__v -isSample')
      .sort({ order: 1, questionNumber: 1 })
      .lean(),
  ]);

  if (!classItem || !subject || !chapter) {
    res.status(404).json({ error: 'Exercise parent hierarchy not found' });
    return;
  }

  const solutions = rawSolutions.map((sol) => ({
    ...sol,
    solutionBlocks: sol.blocks || [],
    title: sol.questionText || `Question ${sol.questionNumber}`,
    difficulty: (sol as { difficulty?: string }).difficulty || 'medium',
  }));

  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    data: {
      class: classItem,
      subject,
      chapter,
      exercise,
      solutions,
    },
  });
}

export async function getPopularChapters(_req: Request, res: Response): Promise<void> {
  const recentKeys = getLastNDaysIstKeys(7);
  const [chapters, topChapterViews] = await Promise.all([
    Chapter.find({ ...publishedFilter() })
      .select('title slug chapterNumber classSlug subjectSlug badge order featured summary')
      .sort({ featured: -1, order: 1, publishedAt: -1 })
      .limit(24)
      .lean(),
    PageViewDaily.aggregate([
      { $match: { contentType: 'chapter', dateKey: { $in: recentKeys } } },
      { $group: { _id: '$path', views: { $sum: '$count' } } },
    ]),
  ]);

  const viewMap = new Map<string, number>();
  for (const row of topChapterViews) {
    viewMap.set(String(row._id), Number(row.views || 0));
  }

  const blended = chapters
    .map((ch) => {
      const path = `/ncert-solutions/${ch.classSlug}/${ch.subjectSlug}/${ch.slug}`.toLowerCase();
      const views = viewMap.get(path) ?? 0;
      const score = (ch.featured ? 1000 : 0) + views;
      return { ...ch, _score: score };
    })
    .sort((a, b) => b._score - a._score)
    .slice(0, 6)
    .map(({ _score, ...rest }) => rest);

  res.set('Cache-Control', 'public, max-age=60');
  res.json({ data: blended });
}

export async function searchContent(req: Request, res: Response): Promise<void> {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 20);

  if (!query || query.length < 2) {
    res.status(400).json({ error: 'Search query must be at least 2 characters long' });
    return;
  }

  const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const [classes, subjects, chapters, exercises] = await Promise.all([
    ClassLevel.find({
      $or: [{ label: regex }, { slug: regex }],
      ...publishedFilter(),
    })
      .select('label slug level isBoardPriority')
      .limit(3)
      .lean(),

    Subject.find({
      $or: [{ name: regex }, { slug: regex }],
      ...publishedFilter(),
    })
      .select('name slug color classSlug')
      .limit(4)
      .lean(),

    Chapter.find({
      $or: [{ title: regex }, { summary: regex }],
      ...publishedFilter(),
    })
      .select('title slug chapterNumber classSlug subjectSlug badge')
      .limit(limit)
      .lean(),

    Exercise.find({
      $or: [{ title: regex }, { exerciseNumber: regex }],
      ...publishedFilter(),
    })
      .select('title slug exerciseNumber classSlug subjectSlug chapterSlug')
      .limit(limit)
      .lean(),
  ]);

  res.set('Cache-Control', 'public, max-age=30');
  res.json({
    data: {
      classes,
      subjects,
      chapters,
      exercises,
    },
  });
}
