export const IST_TIMEZONE = 'Asia/Kolkata';

export interface BadgeDefinition {
  key: string;
  name: string;
  description: string;
  criteria: string;
  icon: string;
}

export const BADGE_CATALOG: readonly BadgeDefinition[] = [
  {
    key: 'first_step',
    name: 'First Step',
    description: 'You completed your very first NCERT exercise.',
    criteria: 'Complete 1 published exercise',
    icon: 'footprints',
  },
  {
    key: 'getting_warm',
    name: '3-Day Streak',
    description: 'Three steady days of learning in a row.',
    criteria: 'Reach a 3-day study streak',
    icon: 'flame',
  },
  {
    key: 'week_strong',
    name: '7-Day Streak',
    description: 'A full week of consistent daily practice.',
    criteria: 'Reach a 7-day study streak',
    icon: 'calendar-check',
  },
  {
    key: 'month_legend',
    name: '30-Day Streak',
    description: 'Thirty days of calm, steady progress.',
    criteria: 'Reach a 30-day study streak',
    icon: 'trophy',
  },
  {
    key: 'chapter_finisher',
    name: 'Chapter Finisher',
    description: 'Completed every exercise in a chapter.',
    criteria: 'Complete all published exercises in any chapter',
    icon: 'check-circle',
  },
  {
    key: 'subject_explorer',
    name: 'Subject Explorer',
    description: 'Practised exercises across three different subjects.',
    criteria: 'Complete an exercise in 3 different subjects',
    icon: 'compass',
  },
  {
    key: 'exercise_five',
    name: 'Steady Solver',
    description: 'Five NCERT exercises completed step by step.',
    criteria: 'Complete 5 published exercises',
    icon: 'award',
  },
  {
    key: 'quiz_starter',
    name: 'Quiz Starter',
    description: 'Tried your first chapter quick quiz.',
    criteria: 'Finish 1 chapter quick quiz',
    icon: 'sparkles',
  },
  {
    key: 'curious_mind',
    name: 'Curious Mind',
    description: 'Showed up for 10 Questions of the Day.',
    criteria: 'Answer 10 Questions of the Day',
    icon: 'lightbulb',
  },
  {
    key: 'sharp_mind',
    name: 'Sharp Mind',
    description: 'Answered 5 Questions of the Day correctly.',
    criteria: 'Get 5 Questions of the Day right',
    icon: 'brain',
  },
  {
    key: 'revision_keeper',
    name: 'Revision Keeper',
    description: 'Saved a question or exercise for quick revision.',
    criteria: 'Save your first bookmark',
    icon: 'bookmark',
  },
] as const;

export const BADGE_BY_KEY = new Map<string, BadgeDefinition>(
  BADGE_CATALOG.map((badge) => [badge.key, badge])
);

const istFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function getIstDateKey(date: Date = new Date()): string {
  const parts = istFormatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value || '1970';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  return `${year}-${month}-${day}`;
}

export function getPreviousIstDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  utcDate.setUTCDate(utcDate.getUTCDate() - 1);
  return utcDate.toISOString().slice(0, 10);
}

export function getLastNDaysIstKeys(days: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  let cursor = getIstDateKey(now);
  for (let i = 0; i < days; i++) {
    keys.unshift(cursor);
    cursor = getPreviousIstDateKey(cursor);
  }
  return keys;
}

export function getStartOfIstDay(date: Date = new Date()): Date {
  const key = getIstDateKey(date);
  return new Date(`${key}T00:00:00.000+05:30`);
}
