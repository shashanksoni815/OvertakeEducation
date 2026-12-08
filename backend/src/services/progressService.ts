import { Types } from 'mongoose';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { Progress } from '../models/Progress';
import { RecentView } from '../models/RecentView';
import { Subject } from '../models/Subject';

export interface SubjectProgressItem {
  subjectId: string;
  subjectName: string;
  subjectSlug: string;
  classSlug: string;
  color: string;
  completedCount: number;
  totalCount: number;
  percentage: number;
}

export interface ChapterProgressItem {
  chapterId: string;
  chapterTitle: string;
  chapterSlug: string;
  chapterNumber: number;
  subjectSlug: string;
  classSlug: string;
  completedCount: number;
  totalCount: number;
  percentage: number;
}

export interface RecommendedNextItem {
  type: 'exercise';
  reason: string;
  classSlug: string;
  subjectSlug: string;
  chapterSlug: string;
  exerciseSlug: string;
  title: string;
  chapterTitle: string;
  subjectName: string;
  url: string;
}

export async function getProgressSummaryAndRecommendations(
  userId: string | Types.ObjectId,
  preferredClass = 10
): Promise<{
  subjects: SubjectProgressItem[];
  chapters: ChapterProgressItem[];
  completedExerciseIds: string[];
  recommendedNext: RecommendedNextItem | null;
}> {
  const uid = new Types.ObjectId(String(userId));
  const now = new Date();
  const pubFilter = {
    status: 'published' as const,
    deletedAt: null,
    publishedAt: { $lte: now },
  };

  const [completedRecords, recentViews, publishedExercises, publishedChapters, publishedSubjects] =
    await Promise.all([
      Progress.find({ userId: uid, completed: true })
        .sort({ completedAt: -1 })
        .lean(),
      RecentView.find({ userId: uid }).sort({ viewedAt: -1 }).limit(10).lean(),
      Exercise.find(pubFilter)
        .select('_id title slug exerciseNumber chapterId classSlug subjectSlug chapterSlug order')
        .sort({ order: 1, exerciseNumber: 1 })
        .lean(),
      Chapter.find(pubFilter)
        .select('_id title slug chapterNumber subjectId classSlug subjectSlug order')
        .sort({ chapterNumber: 1, order: 1 })
        .lean(),
      Subject.find(pubFilter)
        .select('_id name slug classSlug color order')
        .sort({ order: 1, name: 1 })
        .lean(),
    ]);

  const completedExSet = new Set(completedRecords.map((p) => String(p.exerciseId)));

  const chapterTotalMap = new Map<string, number>();
  const chapterDoneMap = new Map<string, number>();
  const subjectTotalMap = new Map<string, number>();
  const subjectDoneMap = new Map<string, number>();
  const chapterById = new Map(publishedChapters.map((ch) => [String(ch._id), ch]));
  const subjectByKey = new Map(
    publishedSubjects.map((sub) => [`${sub.classSlug}/${sub.slug}`, sub])
  );

  for (const ex of publishedExercises) {
    const chId = String(ex.chapterId);
    const subKey = `${ex.classSlug}/${ex.subjectSlug}`;
    chapterTotalMap.set(chId, (chapterTotalMap.get(chId) ?? 0) + 1);
    subjectTotalMap.set(subKey, (subjectTotalMap.get(subKey) ?? 0) + 1);

    if (completedExSet.has(String(ex._id))) {
      chapterDoneMap.set(chId, (chapterDoneMap.get(chId) ?? 0) + 1);
      subjectDoneMap.set(subKey, (subjectDoneMap.get(subKey) ?? 0) + 1);
    }
  }

  const subjects: SubjectProgressItem[] = publishedSubjects
    .map((sub) => {
      const key = `${sub.classSlug}/${sub.slug}`;
      const totalCount = subjectTotalMap.get(key) ?? 0;
      const completedCount = subjectDoneMap.get(key) ?? 0;
      const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      return {
        subjectId: String(sub._id),
        subjectName: sub.name,
        subjectSlug: sub.slug,
        classSlug: sub.classSlug,
        color: sub.color || '#4F46E5',
        completedCount,
        totalCount,
        percentage,
      };
    })
    .filter((item) => item.totalCount > 0);

  const chapters: ChapterProgressItem[] = publishedChapters
    .map((ch) => {
      const chId = String(ch._id);
      const totalCount = chapterTotalMap.get(chId) ?? 0;
      const completedCount = chapterDoneMap.get(chId) ?? 0;
      const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      return {
        chapterId: chId,
        chapterTitle: ch.title,
        chapterSlug: ch.slug,
        chapterNumber: ch.chapterNumber,
        subjectSlug: ch.subjectSlug,
        classSlug: ch.classSlug,
        completedCount,
        totalCount,
        percentage,
      };
    })
    .filter((item) => item.totalCount > 0);

  // Rule-based Recommended Next:
  // 1) Next incomplete exercise in current chapter (from most recent completion or view)
  // 2) Next chapter in current subject
  // 3) Next subject in same class or preferred class
  let recommendedNext: RecommendedNextItem | null = null;

  const anchor = completedRecords[0]
    ? {
        classSlug: completedRecords[0].classSlug,
        subjectSlug: completedRecords[0].subjectSlug,
        chapterSlug: completedRecords[0].chapterSlug,
      }
    : recentViews[0]
      ? {
          classSlug: recentViews[0].classSlug,
          subjectSlug: recentViews[0].subjectSlug,
          chapterSlug: recentViews[0].chapterSlug,
        }
      : null;

  const makeRecommendation = (
    ex: (typeof publishedExercises)[number],
    reason: string
  ): RecommendedNextItem => {
    const ch = chapterById.get(String(ex.chapterId));
    const sub = subjectByKey.get(`${ex.classSlug}/${ex.subjectSlug}`);
    return {
      type: 'exercise',
      reason,
      classSlug: ex.classSlug,
      subjectSlug: ex.subjectSlug,
      chapterSlug: ex.chapterSlug,
      exerciseSlug: ex.slug,
      title: ex.title,
      chapterTitle: ch?.title || ex.chapterSlug,
      subjectName: sub?.name || ex.subjectSlug,
      url: `/ncert-solutions/${ex.classSlug}/${ex.subjectSlug}/${ex.chapterSlug}/${ex.slug}`,
    };
  };

  if (anchor) {
    // 1. Same chapter next incomplete exercise
    const sameChapterNext = publishedExercises.find(
      (ex) =>
        ex.classSlug === anchor.classSlug &&
        ex.subjectSlug === anchor.subjectSlug &&
        ex.chapterSlug === anchor.chapterSlug &&
        !completedExSet.has(String(ex._id))
    );
    if (sameChapterNext) {
      recommendedNext = makeRecommendation(sameChapterNext, 'Next exercise in your current chapter');
    }

    // 2. Next incomplete chapter in same subject
    if (!recommendedNext) {
      const subjectChapters = publishedChapters.filter(
        (ch) => ch.classSlug === anchor.classSlug && ch.subjectSlug === anchor.subjectSlug
      );
      for (const ch of subjectChapters) {
        const nextEx = publishedExercises.find(
          (ex) => String(ex.chapterId) === String(ch._id) && !completedExSet.has(String(ex._id))
        );
        if (nextEx) {
          recommendedNext = makeRecommendation(nextEx, `Continue ${subjectByKey.get(`${anchor.classSlug}/${anchor.subjectSlug}`)?.name || anchor.subjectSlug}`);
          break;
        }
      }
    }

    // 3. Next subject in same class
    if (!recommendedNext) {
      const classSubjects = publishedSubjects.filter(
        (sub) => sub.classSlug === anchor.classSlug && sub.slug !== anchor.subjectSlug
      );
      for (const sub of classSubjects) {
        const nextEx = publishedExercises.find(
          (ex) =>
            ex.classSlug === anchor.classSlug &&
            ex.subjectSlug === sub.slug &&
            !completedExSet.has(String(ex._id))
        );
        if (nextEx) {
          recommendedNext = makeRecommendation(nextEx, `Explore ${sub.name}`);
          break;
        }
      }
    }
  }

  // Fallback: preferred class first incomplete exercise, then any published exercise
  if (!recommendedNext) {
    const prefSlug = `class-${preferredClass}`;
    const preferredEx =
      publishedExercises.find(
        (ex) => ex.classSlug === prefSlug && !completedExSet.has(String(ex._id))
      ) ||
      publishedExercises.find((ex) => !completedExSet.has(String(ex._id))) ||
      publishedExercises[0];

    if (preferredEx) {
      recommendedNext = makeRecommendation(preferredEx, 'Recommended starting point');
    }
  }

  return {
    subjects,
    chapters,
    completedExerciseIds: Array.from(completedExSet),
    recommendedNext,
  };
}
