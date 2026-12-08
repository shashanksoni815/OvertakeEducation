import { Types } from 'mongoose';
import {
  BADGE_BY_KEY,
  BADGE_CATALOG,
  BadgeDefinition,
  getIstDateKey,
  getLastNDaysIstKeys,
  getPreviousIstDateKey,
} from '../constants/badges';
import { Bookmark } from '../models/Bookmark';
import { Exercise } from '../models/Exercise';
import { Progress } from '../models/Progress';
import { IUser, User } from '../models/User';
import { UserBadge } from '../models/UserBadge';

export type StudyActivityType = 'exercise' | 'daily_question' | 'quiz';

export interface AwardedBadgeDto extends BadgeDefinition {
  earnedAt: Date;
}

export interface StreakSummaryDto {
  count: number;
  longestStreak: number;
  lastActiveDate?: string;
  activeToday: boolean;
  wasResetNotice: boolean;
  message: string;
  sevenDayStrip: Array<{ dateKey: string; label: string; active: boolean }>;
}

export interface StudyActivityResult {
  streak: StreakSummaryDto;
  newBadges: AwardedBadgeDto[];
}

function buildRecentDaysWindow(existingDays: string[] | undefined, todayKey: string): string[] {
  const merged = new Set(existingDays ?? []);
  merged.add(todayKey);
  return Array.from(merged)
    .sort()
    .slice(-35);
}

export function buildStreakSummary(
  streak: Partial<IUser['streak']> | undefined,
  now: Date = new Date(),
  justReset = false
): StreakSummaryDto {
  const todayKey = getIstDateKey(now);
  const yesterdayKey = getPreviousIstDateKey(todayKey);
  const lastActiveDate = streak?.lastActiveDate;
  const rawCount = streak?.count ?? 0;
  const longestStreak = streak?.longestStreak ?? rawCount;

  const isCurrentOrYesterday = lastActiveDate === todayKey || lastActiveDate === yesterdayKey;
  const effectiveCount = isCurrentOrYesterday ? rawCount : 0;
  const activeToday = lastActiveDate === todayKey;
  const stalePast = Boolean(lastActiveDate && !isCurrentOrYesterday);
  const wasResetNotice = justReset || stalePast;

  const activeSet = new Set(streak?.activeDays ?? (lastActiveDate ? [lastActiveDate] : []));
  const lastSeven = getLastNDaysIstKeys(7, now);
  const weekdayFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
  });

  const sevenDayStrip = lastSeven.map((key) => {
    const dt = new Date(`${key}T12:00:00.000+05:30`);
    return {
      dateKey: key,
      label: weekdayFormatter.format(dt),
      active: activeSet.has(key),
    };
  });

  let message = 'Complete an exercise or daily question to start your streak.';
  if (wasResetNotice) {
    message = 'Start a new streak today';
  } else if (activeToday && effectiveCount === 1) {
    message = 'Great start! Day 1 of your streak is logged.';
  } else if (activeToday && effectiveCount > 1) {
    message = `Nice consistency — ${effectiveCount} days in a row!`;
  } else if (lastActiveDate === yesterdayKey && effectiveCount > 0) {
    message = `You studied yesterday (${effectiveCount}-day streak). Ready for today?`;
  }

  return {
    count: effectiveCount,
    longestStreak,
    lastActiveDate,
    activeToday,
    wasResetNotice,
    message,
    sevenDayStrip,
  };
}

export async function evaluateAndAwardBadges(
  userId: string | Types.ObjectId
): Promise<AwardedBadgeDto[]> {
  const uid = new Types.ObjectId(String(userId));
  const now = new Date();

  const [user, completedProgress, existingBadges, bookmarksCount] = await Promise.all([
    User.findById(uid).select('streak stats').lean(),
    Progress.find({ userId: uid, completed: true })
      .select('exerciseId chapterId subjectSlug')
      .lean(),
    UserBadge.find({ userId: uid }).select('badgeKey').lean(),
    Bookmark.countDocuments({ userId: uid }),
  ]);

  if (!user) return [];

  const alreadyEarned = new Set(existingBadges.map((b) => b.badgeKey));
  const candidates = new Set<string>();

  const completedCount = completedProgress.length;
  const distinctSubjects = new Set(completedProgress.map((p) => p.subjectSlug));
  const longestStreak = Math.max(user.streak?.longestStreak ?? 0, user.streak?.count ?? 0);

  if (completedCount >= 1) candidates.add('first_step');
  if (completedCount >= 5) candidates.add('exercise_five');
  if (distinctSubjects.size >= 3) candidates.add('subject_explorer');
  if (longestStreak >= 3) candidates.add('getting_warm');
  if (longestStreak >= 7) candidates.add('week_strong');
  if (longestStreak >= 30) candidates.add('month_legend');
  if ((user.stats?.quizzesCompleted ?? 0) >= 1) candidates.add('quiz_starter');
  if ((user.stats?.dailyAttemptCount ?? 0) >= 10) candidates.add('curious_mind');
  if ((user.stats?.dailyCorrectCount ?? 0) >= 5) candidates.add('sharp_mind');
  if (bookmarksCount >= 1) candidates.add('revision_keeper');

  // Check Chapter Finisher if user has completed at least one exercise and hasn't earned it yet
  if (!alreadyEarned.has('chapter_finisher') && completedProgress.length > 0) {
    const completedByChapter = new Map<string, Set<string>>();
    for (const p of completedProgress) {
      const chId = String(p.chapterId);
      if (!completedByChapter.has(chId)) {
        completedByChapter.set(chId, new Set());
      }
      completedByChapter.get(chId)!.add(String(p.exerciseId));
    }

    const chapterIds = Array.from(completedByChapter.keys()).map((id) => new Types.ObjectId(id));
    const publishedTotals = await Exercise.aggregate([
      {
        $match: {
          chapterId: { $in: chapterIds },
          status: 'published',
          deletedAt: null,
          publishedAt: { $lte: now },
        },
      },
      {
        $group: {
          _id: '$chapterId',
          exerciseIds: { $addToSet: '$_id' },
        },
      },
    ]);

    for (const row of publishedTotals) {
      const chId = String(row._id);
      const completedSet = completedByChapter.get(chId);
      const requiredIds: string[] = (row.exerciseIds || []).map((id: Types.ObjectId) => String(id));
      if (
        requiredIds.length > 0 &&
        completedSet &&
        requiredIds.every((id) => completedSet.has(id))
      ) {
        candidates.add('chapter_finisher');
        break;
      }
    }
  }

  const newlyAwarded: AwardedBadgeDto[] = [];
  for (const key of candidates) {
    if (alreadyEarned.has(key)) continue;
    const def = BADGE_BY_KEY.get(key);
    if (!def) continue;

    try {
      const created = await UserBadge.create({
        userId: uid,
        badgeKey: key,
        earnedAt: now,
      });
      alreadyEarned.add(key);
      newlyAwarded.push({
        ...def,
        earnedAt: created.earnedAt,
      });
    } catch (err: unknown) {
      // Unique index E11000 guarantees concurrent awarding stays idempotent
      const mongoErr = err as { code?: number };
      if (mongoErr?.code !== 11000) {
        throw err;
      }
    }
  }

  return newlyAwarded;
}

export async function recordStudyActivity(
  userId: string | Types.ObjectId,
  _type: StudyActivityType,
  now: Date = new Date()
): Promise<StudyActivityResult> {
  const uid = new Types.ObjectId(String(userId));
  const todayKey = getIstDateKey(now);
  const yesterdayKey = getPreviousIstDateKey(todayKey);

  let updatedUser: IUser | null = null;
  let wasReset = false;

  // Retry loop on conditional atomic compare-and-set so concurrent requests never double-increment
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = await User.findById(uid).select('streak').lean();
    if (!current) {
      throw new Error('User not found while recording study activity');
    }

    const prevDate = current.streak?.lastActiveDate;
    const prevCount = current.streak?.count ?? 0;
    const prevLongest = current.streak?.longestStreak ?? prevCount;
    const nextActiveDays = buildRecentDaysWindow(current.streak?.activeDays, todayKey);

    if (prevDate === todayKey) {
      // Same IST day: idempotent no-op for count; ensure activeDays includes today
      const sameDayUser = await User.findOneAndUpdate(
        { _id: uid, 'streak.lastActiveDate': todayKey },
        { $addToSet: { 'streak.activeDays': todayKey } },
        { returnDocument: 'after' }
      );
      if (sameDayUser) {
        updatedUser = sameDayUser;
        wasReset = false;
        break;
      }
      continue;
    }

    let nextCount = 1;
    let candidateReset = false;
    if (prevDate === yesterdayKey) {
      nextCount = prevCount + 1;
    } else {
      nextCount = 1;
      candidateReset = Boolean(prevDate);
    }

    const nextLongest = Math.max(prevLongest, nextCount);
    const matchCondition: Record<string, unknown> = prevDate
      ? { _id: uid, 'streak.lastActiveDate': prevDate }
      : {
          _id: uid,
          $or: [
            { 'streak.lastActiveDate': { $exists: false } },
            { 'streak.lastActiveDate': null },
            { 'streak.lastActiveDate': '' },
          ],
        };

    const resDoc = await User.findOneAndUpdate(
      matchCondition,
      {
        $set: {
          'streak.count': nextCount,
          'streak.longestStreak': nextLongest,
          'streak.lastActiveDate': todayKey,
          'streak.activeDays': nextActiveDays,
        },
      },
      { returnDocument: 'after' }
    );

    if (resDoc) {
      updatedUser = resDoc;
      wasReset = candidateReset;
      break;
    }
  }

  if (!updatedUser) {
    updatedUser = await User.findById(uid);
  }

  const newBadges = await evaluateAndAwardBadges(uid);
  const streak = buildStreakSummary(updatedUser?.streak, now, wasReset);

  return { streak, newBadges };
}

export function getAllBadgesWithStatus(
  earnedBadges: Array<{ badgeKey: string; earnedAt: Date }>
) {
  const earnedMap = new Map(earnedBadges.map((b) => [b.badgeKey, b.earnedAt]));
  return BADGE_CATALOG.map((badge) => {
    const earnedAt = earnedMap.get(badge.key) || null;
    return {
      ...badge,
      earned: Boolean(earnedAt),
      earnedAt,
    };
  });
}
