import { Response } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { AuthRequest } from '../middleware/auth';
import { ClassLevel } from '../models/ClassLevel';
import { Subject } from '../models/Subject';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { Solution } from '../models/Solution';
import { SolutionRevision } from '../models/SolutionRevision';
import { Redirect } from '../models/Redirect';
import { validateSolutionForPublish } from '../utils/publishValidator';
import { logAudit } from '../utils/auditLogger';
import { clearApiCache } from '../services/scheduler';
import { clearPdfCacheForExercise } from '../services/pdfService';

export async function getAdminTree(_req: AuthRequest, res: Response): Promise<void> {
  const [classes, subjects, chapters, exercises] = await Promise.all([
    ClassLevel.find({ deletedAt: null }).sort({ level: 1 }).lean(),
    Subject.find({ deletedAt: null }).sort({ order: 1, name: 1 }).lean(),
    Chapter.find({ deletedAt: null }).sort({ chapterNumber: 1, order: 1 }).lean(),
    Exercise.find({ deletedAt: null }).sort({ order: 1, exerciseNumber: 1 }).lean(),
  ]);

  // Group children by parent id so the client gets a ready-to-render nested tree:
  // classes[] -> subjects[] -> chapters[] -> exercises[]
  const groupBy = <T extends Record<string, any>>(items: T[], key: string) => {
    const map = new Map<string, T[]>();
    for (const item of items) {
      const parentId = item[key] ? String(item[key]) : '';
      const bucket = map.get(parentId);
      if (bucket) bucket.push(item);
      else map.set(parentId, [item]);
    }
    return map;
  };

  const exercisesByChapter = groupBy(exercises, 'chapterId');
  const chaptersBySubject = groupBy(chapters, 'subjectId');
  const subjectsByClass = groupBy(subjects, 'classLevelId');

  const tree = classes.map((cls) => ({
    ...cls,
    subjects: (subjectsByClass.get(String(cls._id)) || []).map((sub) => ({
      ...sub,
      chapters: (chaptersBySubject.get(String(sub._id)) || []).map((ch) => ({
        ...ch,
        exercises: exercisesByChapter.get(String(ch._id)) || [],
      })),
    })),
  }));

  res.json({ data: tree });
}

const ReorderSchema = z.object({
  targetType: z.enum(['class', 'subject', 'chapter', 'exercise', 'solution']),
  orderedIds: z.array(z.string().min(1)),
});

export async function reorderItems(req: AuthRequest, res: Response): Promise<void> {
  const { targetType, orderedIds } = ReorderSchema.parse(req.body);

  const modelMap: Record<string, any> = {
    class: ClassLevel,
    subject: Subject,
    chapter: Chapter,
    exercise: Exercise,
    solution: Solution,
  };

  const Model = modelMap[targetType];
  const updatePromises = orderedIds.map((id, index) =>
    Model.updateOne({ _id: new Types.ObjectId(id) }, { $set: { order: index + 1 } })
  );

  await Promise.all(updatePromises);
  clearApiCache();

  await logAudit(req, {
    action: `${targetType}.reorder`,
    targetType,
    summary: `Reordered ${orderedIds.length} ${targetType}(s)`,
  });

  res.json({ message: 'Items reordered successfully' });
}

const StatusTransitionSchema = z.object({
  targetType: z.enum(['class', 'subject', 'chapter', 'exercise', 'solution']),
  id: z.string().min(1),
  status: z.enum(['draft', 'in_review', 'scheduled', 'published', 'archived']),
  publishedAt: z.string().datetime().optional(),
  note: z.string().optional(),
});

export async function changeItemStatus(req: AuthRequest, res: Response): Promise<void> {
  const { targetType, id, status, publishedAt, note } = StatusTransitionSchema.parse(req.body);
  const userRole = req.user?.role;

  // Role permissions check:
  // Editor can only move draft -> in_review
  if (userRole === 'editor' && status !== 'in_review') {
    res.status(403).json({
      error: 'Editors can only submit items for review (status: in_review). Publishing requires an admin.',
    });
    return;
  }

  const modelMap: Record<string, any> = {
    class: ClassLevel,
    subject: Subject,
    chapter: Chapter,
    exercise: Exercise,
    solution: Solution,
  };

  const Model = modelMap[targetType];
  const item = await Model.findById(id);

  if (!item || item.deletedAt) {
    res.status(404).json({ error: `${targetType} not found` });
    return;
  }

  // If publishing or scheduling a solution, run strict publish validation
  if (targetType === 'solution' && (status === 'published' || status === 'scheduled')) {
    const issues = await validateSolutionForPublish(item.exerciseId.toString(), {
      questionNumber: item.questionNumber,
      questionText: item.questionText,
      blocks: item.blocks || [],
      seoTitle: item.seoTitle,
      seoDescription: item.seoDescription,
      _id: item._id.toString(),
    });

    if (issues.length > 0) {
      res.status(400).json({
        error: 'Validation failed: Please resolve the issues before publishing',
        issues,
      });
      return;
    }
  }

  const prevStatus = item.status;
  item.status = status;
  if (publishedAt) {
    item.publishedAt = new Date(publishedAt);
  } else if (status === 'published' && (!item.publishedAt || item.publishedAt > new Date())) {
    item.publishedAt = new Date();
  }
  if (status === 'published') {
    item.contentUpdatedAt = new Date();
  }
  item.version = (item.version || 1) + 1;
  await item.save();

  clearApiCache();

  await logAudit(req, {
    action: `${targetType}.status_change`,
    targetType,
    targetId: id,
    summary: `Changed ${targetType} status from ${prevStatus} to ${status}${note ? ` (${note})` : ''}`,
    details: { prevStatus, newStatus: status, note },
  });

  res.json({ data: item, message: `Status updated to ${status}` });
}

// ==========================================
// SOLUTIONS CONTROLLERS
// ==========================================

const SolutionSaveSchema = z.object({
  exerciseId: z.string().min(1),
  questionNumber: z.number().int().positive(),
  questionText: z.string().min(1, 'Question statement is required'),
  blocks: z.array(z.any()),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  marks: z.number().optional(),
  hints: z.array(z.string()).optional(),
  formulasUsed: z.array(z.string()).optional(),
  commonMistakes: z.array(z.string()).optional(),
  seoTitle: z.string().max(60).optional(),
  seoDescription: z.string().max(160).optional(),
  ogImage: z.string().optional(),
  canonicalOverride: z.string().optional(),
  noindex: z.boolean().default(false),
  status: z.enum(['draft', 'in_review', 'scheduled', 'published', 'archived']).default('draft'),
  publishedAt: z.string().datetime().optional(),
  version: z.number().optional(),
});

export async function getAdminSolutions(req: AuthRequest, res: Response): Promise<void> {
  const { exerciseId, status, search } = req.query as {
    exerciseId?: string;
    status?: string;
    search?: string;
  };

  const filter: any = { deletedAt: null };
  if (exerciseId) filter.exerciseId = new Types.ObjectId(exerciseId);
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { questionText: { $regex: search, $options: 'i' } },
      { questionNumber: isNaN(Number(search)) ? -1 : Number(search) },
    ];
  }

  const solutions = await Solution.find(filter)
    .sort({ order: 1, questionNumber: 1 })
    .lean();

  res.json({ data: solutions });
}

export async function getAdminSolutionById(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const solution = await Solution.findOne({ _id: id, deletedAt: null }).lean();
  if (!solution) {
    res.status(404).json({ error: 'Solution not found' });
    return;
  }

  // Fetch revision history
  const revisions = await SolutionRevision.find({ solutionId: id })
    .sort({ version: -1 })
    .limit(20)
    .populate('savedBy', 'name email role')
    .lean();

  res.json({ data: { solution, revisions } });
}

export async function saveAdminSolution(req: AuthRequest, res: Response): Promise<void> {
  const id = req.params.id ? String(req.params.id) : undefined;
  const data = SolutionSaveSchema.parse(req.body);
  const userRole = req.user?.role;
  const userId = req.user?.userId;

  // Editor cannot edit published solution
  if (id && userRole === 'editor') {
    const existing = await Solution.findById(id).select('status').lean();
    if (existing?.status === 'published') {
      res.status(403).json({ error: 'Editors cannot modify already published solutions.' });
      return;
    }
  }

  // If publishing or scheduling, validate requirements
  if (data.status === 'published' || data.status === 'scheduled') {
    const issues = await validateSolutionForPublish(data.exerciseId, {
      ...data,
      _id: id,
    });
    if (issues.length > 0) {
      res.status(400).json({
        error: 'Validation failed: Please resolve the issues before publishing',
        issues,
      });
      return;
    }
  }

  if (id) {
    // UPDATE with Optimistic Concurrency Check
    const solution = await Solution.findById(id);
    if (!solution || solution.deletedAt) {
      res.status(404).json({ error: 'Solution not found' });
      return;
    }

    if (data.version !== undefined && solution.version !== data.version) {
      res.status(409).json({
        error: 'Conflict: This solution was modified by another user.',
        currentVersion: solution.version,
        currentData: solution,
      });
      return;
    }

    // Save previous snapshot in revisions
    await SolutionRevision.create({
      solutionId: solution._id,
      version: solution.version,
      blocks: solution.blocks,
      questionText: solution.questionText,
      savedBy: new Types.ObjectId(userId),
      createdAt: new Date(),
    });

    // Prune revisions beyond last 20
    const count = await SolutionRevision.countDocuments({ solutionId: solution._id });
    if (count > 20) {
      const oldest = await SolutionRevision.find({ solutionId: solution._id })
        .sort({ version: 1 })
        .limit(count - 20)
        .select('_id');
      await SolutionRevision.deleteMany({ _id: { $in: oldest.map((o) => o._id) } });
    }

    Object.assign(solution, {
      ...data,
      exerciseId: new Types.ObjectId(data.exerciseId),
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : solution.publishedAt,
      contentUpdatedAt: new Date(),
      version: solution.version + 1,
    });

    await solution.save();
    await Exercise.updateOne(
      { _id: data.exerciseId },
      { $set: { contentUpdatedAt: new Date() } }
    );
    await clearPdfCacheForExercise(data.exerciseId);
    clearApiCache();

    await logAudit(req, {
      action: 'solution.update',
      targetType: 'Solution',
      targetId: id,
      summary: `Updated Question ${solution.questionNumber} (v${solution.version})`,
    });

    res.json({ data: solution, message: 'Solution saved successfully' });
  } else {
    // CREATE
    const count = await Solution.countDocuments({ exerciseId: data.exerciseId, deletedAt: null });
    const solution = await Solution.create({
      ...data,
      exerciseId: new Types.ObjectId(data.exerciseId),
      order: count + 1,
      version: 1,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : new Date(),
    });

    await SolutionRevision.create({
      solutionId: solution._id,
      version: 1,
      blocks: solution.blocks,
      questionText: solution.questionText,
      savedBy: new Types.ObjectId(userId),
      createdAt: new Date(),
    });

    clearApiCache();

    await logAudit(req, {
      action: 'solution.create',
      targetType: 'Solution',
      targetId: solution._id.toString(),
      summary: `Created Question ${solution.questionNumber}`,
    });

    res.status(201).json({ data: solution, message: 'Solution created successfully' });
  }
}

export async function restoreSolutionRevision(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  const revisionId = String(req.params.revisionId);
  const userRole = req.user?.role;

  if (userRole === 'editor') {
    const existing = await Solution.findById(id).select('status').lean();
    if (existing?.status === 'published') {
      res.status(403).json({ error: 'Editors cannot modify already published solutions.' });
      return;
    }
  }

  const [solution, revision] = await Promise.all([
    Solution.findById(id),
    SolutionRevision.findById(revisionId),
  ]);

  if (!solution || !revision) {
    res.status(404).json({ error: 'Solution or revision not found' });
    return;
  }

  solution.blocks = revision.blocks;
  solution.questionText = revision.questionText;
  solution.contentUpdatedAt = new Date();
  solution.version = solution.version + 1;
  await solution.save();

  clearApiCache();

  await logAudit(req, {
    action: 'solution.restore_revision',
    targetType: 'Solution',
    targetId: id,
    summary: `Restored solution revision v${revision.version}`,
  });

  res.json({ data: solution, message: `Restored revision v${revision.version}` });
}

export async function deleteAdminSolution(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  const hardDelete = req.query.hard === 'true' && req.user?.role === 'superadmin';

  const solution = await Solution.findById(id);
  if (!solution) {
    res.status(404).json({ error: 'Solution not found' });
    return;
  }

  if (hardDelete) {
    await Solution.deleteOne({ _id: id });
    await SolutionRevision.deleteMany({ solutionId: id });
  } else {
    solution.deletedAt = new Date();
    await solution.save();
  }

  clearApiCache();

  await logAudit(req, {
    action: hardDelete ? 'solution.hard_delete' : 'solution.soft_delete',
    targetType: 'Solution',
    targetId: id,
    summary: `${hardDelete ? 'Hard deleted' : 'Soft deleted'} solution Q${solution.questionNumber}`,
  });

  res.json({ message: 'Solution deleted successfully' });
}

// ==========================================
// CHAPTER & EXERCISE MANAGEMENT
// ==========================================

const ChapterSaveSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  chapterNumber: z.number().int().positive(),
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  summary: z.string().optional().default(''),
  keyPoints: z.array(z.string()).optional().default([]),
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional().default([]),
  badge: z.string().optional(),
  lectureVideo: z.object({ youtubeId: z.string(), title: z.string() }).optional(),
  featured: z.boolean().default(false),
  seoTitle: z.string().max(60).optional(),
  seoDescription: z.string().max(160).optional(),
  ogImage: z.string().optional(),
  canonicalOverride: z.string().optional(),
  noindex: z.boolean().default(false),
  status: z.enum(['draft', 'in_review', 'scheduled', 'published', 'archived']).default('published'),
  publishedAt: z.string().datetime().optional(),
  version: z.number().optional(),
});

export async function saveAdminChapter(req: AuthRequest, res: Response): Promise<void> {
  const id = req.params.id ? String(req.params.id) : undefined;
  const data = ChapterSaveSchema.parse(req.body);

  if (id) {
    const chapter = await Chapter.findById(id);
    if (!chapter || chapter.deletedAt) {
      res.status(404).json({ error: 'Chapter not found' });
      return;
    }

    // Check slug change on published content -> create Redirect
    if (chapter.status === 'published' && chapter.slug !== data.slug) {
      const oldPath = `/ncert-solutions/${chapter.classSlug}/${chapter.subjectSlug}/${chapter.slug}`;
      const newPath = `/ncert-solutions/${data.classSlug}/${data.subjectSlug}/${data.slug}`;
      await Redirect.findOneAndUpdate(
        { fromPath: oldPath },
        { toPath: newPath, statusCode: 301, createdAt: new Date() },
        { upsert: true }
      );
    }

    Object.assign(chapter, {
      ...data,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : chapter.publishedAt,
      contentUpdatedAt: new Date(),
      version: (chapter.version || 1) + 1,
    });

    await chapter.save();
    clearApiCache();

    await logAudit(req, {
      action: 'chapter.update',
      targetType: 'Chapter',
      targetId: id,
      summary: `Updated Chapter ${chapter.chapterNumber}: ${chapter.title}`,
    });

    res.json({ data: chapter, message: 'Chapter updated successfully' });
  } else {
    const [subjectDoc, classDoc] = await Promise.all([
      Subject.findOne({ classSlug: data.classSlug, slug: data.subjectSlug }),
      ClassLevel.findOne({ slug: data.classSlug }),
    ]);

    if (!subjectDoc || !classDoc) {
      res.status(400).json({ error: 'Invalid class or subject slug' });
      return;
    }

    const chapter = await Chapter.create({
      ...data,
      subjectId: subjectDoc._id,
      classLevelId: classDoc._id,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : new Date(),
      version: 1,
    });

    clearApiCache();

    await logAudit(req, {
      action: 'chapter.create',
      targetType: 'Chapter',
      targetId: chapter._id.toString(),
      summary: `Created Chapter ${chapter.chapterNumber}: ${chapter.title}`,
    });

    res.status(201).json({ data: chapter, message: 'Chapter created successfully' });
  }
}

const ExerciseSaveSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  exerciseNumber: z.string().min(1),
  chapterId: z.string().min(1),
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  chapterSlug: z.string().min(1),
  lectureVideo: z.object({ youtubeId: z.string(), title: z.string() }).optional(),
  seoTitle: z.string().max(60).optional(),
  seoDescription: z.string().max(160).optional(),
  ogImage: z.string().optional(),
  canonicalOverride: z.string().optional(),
  noindex: z.boolean().default(false),
  status: z.enum(['draft', 'in_review', 'scheduled', 'published', 'archived']).default('published'),
  publishedAt: z.string().datetime().optional(),
  version: z.number().optional(),
});

export async function saveAdminExercise(req: AuthRequest, res: Response): Promise<void> {
  const id = req.params.id ? String(req.params.id) : undefined;
  const data = ExerciseSaveSchema.parse(req.body);

  if (id) {
    const exercise = await Exercise.findById(id);
    if (!exercise || exercise.deletedAt) {
      res.status(404).json({ error: 'Exercise not found' });
      return;
    }

    if (exercise.status === 'published' && exercise.slug !== data.slug) {
      const oldPath = `/ncert-solutions/${exercise.classSlug}/${exercise.subjectSlug}/${exercise.chapterSlug}/${exercise.slug}`;
      const newPath = `/ncert-solutions/${data.classSlug}/${data.subjectSlug}/${data.chapterSlug}/${data.slug}`;
      await Redirect.findOneAndUpdate(
        { fromPath: oldPath },
        { toPath: newPath, statusCode: 301, createdAt: new Date() },
        { upsert: true }
      );
    }

    Object.assign(exercise, {
      ...data,
      chapterId: new Types.ObjectId(data.chapterId),
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : exercise.publishedAt,
      contentUpdatedAt: new Date(),
      version: (exercise.version || 1) + 1,
    });

    await exercise.save();
    await clearPdfCacheForExercise(id);
    clearApiCache();

    await logAudit(req, {
      action: 'exercise.update',
      targetType: 'Exercise',
      targetId: id,
      summary: `Updated ${exercise.title}`,
    });

    res.json({ data: exercise, message: 'Exercise updated successfully' });
  } else {
    const count = await Exercise.countDocuments({ chapterId: data.chapterId, deletedAt: null });
    const exercise = await Exercise.create({
      ...data,
      chapterId: new Types.ObjectId(data.chapterId),
      order: count + 1,
      version: 1,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : new Date(),
    });

    clearApiCache();

    await logAudit(req, {
      action: 'exercise.create',
      targetType: 'Exercise',
      targetId: exercise._id.toString(),
      summary: `Created ${exercise.title}`,
    });

    res.status(201).json({ data: exercise, message: 'Exercise created successfully' });
  }
}

// Preview endpoint: returns full student view payload for any status
export async function getAdminPreview(req: AuthRequest, res: Response): Promise<void> {
  const { classSlug, subjectSlug, chapterSlug, exerciseSlug } = req.params;

  const [classDoc, subjectDoc, chapterDoc, exerciseDoc] = await Promise.all([
    ClassLevel.findOne({ slug: classSlug, deletedAt: null }).lean(),
    Subject.findOne({ classSlug, slug: subjectSlug, deletedAt: null }).lean(),
    Chapter.findOne({ classSlug, subjectSlug, slug: chapterSlug, deletedAt: null }).lean(),
    exerciseSlug
      ? Exercise.findOne({ classSlug, subjectSlug, chapterSlug, slug: exerciseSlug, deletedAt: null }).lean()
      : null,
  ]);

  if (!classDoc || !subjectDoc || !chapterDoc) {
    res.status(404).json({ error: 'Preview content not found' });
    return;
  }

  let solutions: any[] = [];
  let chapterExercises: any[] = [];

  if (exerciseDoc) {
    [chapterExercises, solutions] = await Promise.all([
      Exercise.find({ classSlug, subjectSlug, chapterSlug, deletedAt: null }).sort({ order: 1 }).lean(),
      Solution.find({ exerciseId: exerciseDoc._id, deletedAt: null }).sort({ order: 1, questionNumber: 1 }).lean(),
    ]);
  }

  res.json({
    data: {
      class: classDoc,
      subject: subjectDoc,
      chapter: chapterDoc,
      exercise: exerciseDoc,
      chapterExercises,
      solutions: solutions.map((s) => ({
        ...s,
        solutionBlocks: s.blocks || [],
        title: s.questionText || `Question ${s.questionNumber}`,
      })),
      isPreview: true,
    },
  });
}
