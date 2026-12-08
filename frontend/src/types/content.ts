export interface User {
  _id?: string
  id?: string
  name: string
  email: string
  role: 'student' | 'editor' | 'admin' | 'superadmin'
  preferredBoard?: 'cbse' | 'mp-board'
  preferredClass?: number
  isEmailVerified?: boolean
  ageBand?: 'under_18' | '18_plus' | null
  accountStatus?: 'active' | 'pending_guardian_consent'
}

export type ContentBlock =
  | { id?: string; type: 'text'; markdown: string; content?: string }
  | { id?: string; type: 'math'; latex: string; displayMode?: boolean }
  | { id?: string; type: 'image'; src: string; alt: string; caption?: string; width: number; height: number }
  | { id?: string; type: 'table'; headers: string[]; rows: string[][] }
  | { id?: string; type: 'video'; youtubeId: string; title: string }
  | { id?: string; type: 'finalAnswer'; markdown: string; answer?: string }

export interface Board {
  _id: string
  name: string
  slug: string
  shortName: string
  description?: string
  status: 'published' | 'draft' | 'archived'
}

export interface ClassLevelItem {
  _id: string
  level: number
  label: string
  slug: string
  description?: string
  order: number
  noindex?: boolean
  canonicalOverride?: string
  seoTitle?: string
  seoDescription?: string
  ogImage?: string
  publishedAt?: string
  updatedAt?: string
}

export interface SubjectItem {
  _id: string
  name: string
  slug: string
  classSlug: string
  color: string
  description?: string
  order: number
  chaptersCount?: number
  noindex?: boolean
  canonicalOverride?: string
  seoTitle?: string
  seoDescription?: string
  ogImage?: string
  publishedAt?: string
  updatedAt?: string
}

export interface ChapterItem {
  _id: string
  title: string
  slug: string
  chapterNumber: number
  classSlug: string
  subjectSlug: string
  badge?: string
  order: number
  featured?: boolean
  summary?: string
  keyPoints?: string[]
  faqs?: Array<{ question: string; answer: string }>
  exercisesCount?: number
  solutionsCount?: number
  noindex?: boolean
  canonicalOverride?: string
  seoTitle?: string
  seoDescription?: string
  ogImage?: string
  publishedAt?: string
  updatedAt?: string
  contentUpdatedAt?: string
}

export interface ExerciseItem {
  _id: string
  title: string
  slug: string
  exerciseNumber: string
  classSlug: string
  subjectSlug: string
  chapterSlug: string
  description?: string
  order: number
  noindex?: boolean
  canonicalOverride?: string
  seoTitle?: string
  seoDescription?: string
  ogImage?: string
  publishedAt?: string
  updatedAt?: string
  contentUpdatedAt?: string
}

export interface SolutionItem {
  _id: string
  exerciseId: string
  questionNumber: number | string
  title?: string
  questionText?: string
  slug?: string
  questionHtml?: string
  questionBlocks?: ContentBlock[]
  blocks?: ContentBlock[]
  solutionBlocks?: ContentBlock[]
  hints?: string[]
  formulasUsed?: string[]
  commonMistakes?: string[]
  difficulty?: 'easy' | 'medium' | 'hard'
  marks?: number
  order: number
}

export interface ClassDetailResponse {
  class: ClassLevelItem
  subjects: SubjectItem[]
  popularChapters: Array<Pick<ChapterItem, 'title' | 'slug' | 'chapterNumber' | 'subjectSlug' | 'badge' | 'order'>>
}

export interface SubjectDetailResponse {
  class: Pick<ClassLevelItem, 'label' | 'slug' | 'level'>
  subject: SubjectItem
  chapters: ChapterItem[]
}

export interface ChapterDetailResponse {
  class: Pick<ClassLevelItem, 'label' | 'slug' | 'level'>
  subject: Pick<SubjectItem, 'name' | 'slug' | 'color'>
  chapter: ChapterItem
  exercises: ExerciseItem[]
  prevChapter: Pick<ChapterItem, 'title' | 'slug' | 'chapterNumber'> | null
  nextChapter: Pick<ChapterItem, 'title' | 'slug' | 'chapterNumber'> | null
  otherChapters: Array<Pick<ChapterItem, 'title' | 'slug' | 'chapterNumber'>>
}

export interface ExerciseDetailResponse {
  class: Pick<ClassLevelItem, 'label' | 'slug' | 'level'>
  subject: Pick<SubjectItem, 'name' | 'slug' | 'color'>
  chapter: Pick<ChapterItem, 'title' | 'slug' | 'chapterNumber' | 'summary' | 'keyPoints'>
  exercise: ExerciseItem
  chapterExercises: Array<Pick<ExerciseItem, 'title' | 'slug' | 'exerciseNumber' | 'order'>>
  solutions: SolutionItem[]
  prevExercise: Pick<ExerciseItem, 'title' | 'slug' | 'exerciseNumber' | 'order'> | null
  nextExercise: Pick<ExerciseItem, 'title' | 'slug' | 'exerciseNumber' | 'order'> | null
  relatedChapters: Array<Pick<ChapterItem, 'title' | 'slug' | 'chapterNumber'>>
}

export interface SearchResultsResponse {
  classes: Array<{ type: 'class'; title: string; slug: string; url: string }>
  subjects: Array<{ type: 'subject'; title: string; slug: string; classSlug: string; color: string; url: string }>
  chapters: Array<{ type: 'chapter'; title: string; slug: string; chapterNumber: number; classSlug: string; subjectSlug: string; url: string }>
  exercises: Array<{ type: 'exercise'; title: string; slug: string; exerciseNumber: string; classSlug: string; subjectSlug: string; chapterSlug: string; url: string }>
}

export interface StreakSummary {
  count: number
  longestStreak: number
  lastActiveDate?: string
  activeToday: boolean
  wasResetNotice: boolean
  message: string
  sevenDayStrip: Array<{ dateKey: string; label: string; active: boolean }>
}

export interface BadgeItem {
  key: string
  name: string
  description: string
  criteria: string
  icon: string
  earned: boolean
  earnedAt: string | null
}

export interface RecentViewItem {
  _id?: string
  targetType: 'chapter' | 'exercise'
  classSlug: string
  subjectSlug: string
  chapterSlug: string
  exerciseSlug?: string
  title: string
  viewedAt: string
}

export interface ExamDateItem {
  _id: string
  name: string
  examDate: string
  classLevel: number
  board?: 'cbse' | 'mp-board' | null
  enabled: boolean
  notes?: string
}

export interface QuizOptionPublic {
  id: string
  markdown: string
}

export interface QuizQuestionPublic {
  _id: string
  questionMarkdown: string
  options: QuizOptionPublic[]
  classSlug: string
  subjectSlug: string
  chapterSlug?: string | null
  difficulty: 'easy' | 'medium' | 'hard'
  isSample?: boolean
}

export interface DailyQuestionResponse {
  dateKey: string
  classSlug: string
  question: QuizQuestionPublic
  attempt: {
    selectedOptionId: string
    isCorrect: boolean
    correctOptionId: string
    explanationMarkdown: string
  } | null
}

export interface SubjectProgressItem {
  subjectId: string
  subjectName: string
  subjectSlug: string
  classSlug: string
  color: string
  completedCount: number
  totalCount: number
  percentage: number
}

export interface ChapterProgressItem {
  chapterId: string
  chapterTitle: string
  chapterSlug: string
  chapterNumber: number
  subjectSlug: string
  classSlug: string
  completedCount: number
  totalCount: number
  percentage: number
}

export interface RecommendedNextItem {
  type: 'exercise'
  reason: string
  classSlug: string
  subjectSlug: string
  chapterSlug: string
  exerciseSlug: string
  title: string
  chapterTitle: string
  subjectName: string
  url: string
}

export interface StudentDashboardData {
  profile: {
    id: string
    name: string
    email: string
    role: string
    preferredBoard: 'cbse' | 'mp-board'
    preferredClass: number
  }
  streak: StreakSummary
  stats: {
    dailyCorrectCount: number
    dailyAttemptCount: number
    quizzesCompleted: number
    exercisesCompleted: number
    badgesEarned: number
    totalBadges: number
  }
  progressSummary: {
    subjects: SubjectProgressItem[]
    chapters: ChapterProgressItem[]
    completedExerciseIds: string[]
  }
  recommendedNext: RecommendedNextItem | null
  recentViews: RecentViewItem[]
  bookmarks: Array<{
    _id: string
    targetType: 'chapter' | 'exercise' | 'solution'
    chapterId: string
    exerciseId?: string
    solutionId?: string
    classSlug: string
    subjectSlug: string
    chapterSlug: string
    exerciseSlug?: string
    title: string
    createdAt: string
  }>
  badges: BadgeItem[]
  dailyQuestionStatus: {
    classSlug: string
    dateKey: string
    available: boolean
    attempted: boolean
    isCorrect: boolean | null
  }
}
