export interface User {
  _id: string
  name: string
  email: string
  role: 'student' | 'editor' | 'admin'
}

export type ContentBlock =
  | { type: 'text'; markdown: string }
  | { type: 'math'; latex: string }
  | { type: 'image'; src: string; alt: string; caption?: string; width: number; height: number }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'video'; youtubeId: string; title: string }
  | { type: 'finalAnswer'; markdown: string }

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
