export type BoardSlug = 'cbse' | 'mp-board'
export type ClassLevel = 6 | 7 | 8 | 9 | 10 | 11 | 12
export type SubjectSlug =
  | 'maths'
  | 'science'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'english'
  | 'hindi'
  | 'social-science'
  | 'sanskrit'
  | 'computer'

export interface BoardInfo {
  slug: BoardSlug
  name: string
  shortName: string
  tagline: string
}

export interface ClassInfo {
  level: ClassLevel
  slug: string
  label: string
  isBoardPriority: boolean
  streamNote: string
  chaptersCount: number
  exercisesCount: number
  subjects: SubjectSlug[]
}

export interface SubjectInfo {
  slug: SubjectSlug
  name: string
  color: string
  description: string
  classes: ClassLevel[]
}

export const BOARDS: readonly BoardInfo[] = [
  {
    slug: 'cbse',
    name: 'CBSE (NCERT)',
    shortName: 'CBSE',
    tagline: 'Latest NCERT rationalized syllabus',
  },
  {
    slug: 'mp-board',
    name: 'MP Board (MPBSE)',
    shortName: 'MP Board',
    tagline: 'MPBSE-aligned NCERT chapter solutions',
  },
] as const

export const SUBJECTS: readonly SubjectInfo[] = [
  {
    slug: 'maths',
    name: 'Mathematics',
    color: '#4F46E5',
    description: 'Step-by-step proofs, formulas, and solved theorems',
    classes: [6, 7, 8, 9, 10, 11, 12],
  },
  {
    slug: 'science',
    name: 'Science',
    color: '#10B981',
    description: 'Concept explanations, activities, and diagrams',
    classes: [6, 7, 8, 9, 10],
  },
  {
    slug: 'physics',
    name: 'Physics',
    color: '#0EA5E9',
    description: 'Derivations, numericals, and ray diagrams',
    classes: [11, 12],
  },
  {
    slug: 'chemistry',
    name: 'Chemistry',
    color: '#F59E0B',
    description: 'Balanced equations, mechanisms, and numericals',
    classes: [11, 12],
  },
  {
    slug: 'biology',
    name: 'Biology',
    color: '#22C55E',
    description: 'Labelled diagrams and NCERT line-by-line notes',
    classes: [11, 12],
  },
  {
    slug: 'english',
    name: 'English',
    color: '#EC4899',
    description: 'Prose, poetry summaries, and grammar practice',
    classes: [6, 7, 8, 9, 10, 11, 12],
  },
  {
    slug: 'hindi',
    name: 'Hindi',
    color: '#EF4444',
    description: 'Textbook chapter answers and grammar notes',
    classes: [6, 7, 8, 9, 10, 11, 12],
  },
  {
    slug: 'social-science',
    name: 'Social Science',
    color: '#8B5CF6',
    description: 'History, Geography, Civics, and Economics',
    classes: [6, 7, 8, 9, 10],
  },
  {
    slug: 'sanskrit',
    name: 'Sanskrit',
    color: '#F97316',
    description: 'Chapter translations, shloka meanings, and grammar',
    classes: [6, 7, 8, 9, 10],
  },
  {
    slug: 'computer',
    name: 'Computer Science',
    color: '#14B8A6',
    description: 'Python, SQL, networking, and coding exercises',
    classes: [6, 7, 8, 9, 10, 11, 12],
  },
] as const

export const CLASSES: readonly ClassInfo[] = [
  {
    level: 10,
    slug: 'class-10',
    label: 'Class 10',
    isBoardPriority: true,
    streamNote: 'Board Exam Priority • All Core Subjects',
    chaptersCount: 74,
    exercisesCount: 280,
    subjects: ['maths', 'science', 'social-science', 'english', 'hindi', 'sanskrit', 'computer'],
  },
  {
    level: 12,
    slug: 'class-12',
    label: 'Class 12',
    isBoardPriority: true,
    streamNote: 'Board Exam Priority • Science & Core',
    chaptersCount: 82,
    exercisesCount: 310,
    subjects: ['maths', 'physics', 'chemistry', 'biology', 'english', 'hindi', 'computer'],
  },
  {
    level: 9,
    slug: 'class-9',
    label: 'Class 9',
    isBoardPriority: false,
    streamNote: 'Foundation for Class 10 Boards',
    chaptersCount: 68,
    exercisesCount: 240,
    subjects: ['maths', 'science', 'social-science', 'english', 'hindi', 'sanskrit', 'computer'],
  },
  {
    level: 11,
    slug: 'class-11',
    label: 'Class 11',
    isBoardPriority: false,
    streamNote: 'Core Concepts • Senior Secondary Base',
    chaptersCount: 78,
    exercisesCount: 295,
    subjects: ['maths', 'physics', 'chemistry', 'biology', 'english', 'hindi', 'computer'],
  },
  {
    level: 8,
    slug: 'class-8',
    label: 'Class 8',
    isBoardPriority: false,
    streamNote: 'Middle School Mastery',
    chaptersCount: 60,
    exercisesCount: 190,
    subjects: ['maths', 'science', 'social-science', 'english', 'hindi', 'sanskrit', 'computer'],
  },
  {
    level: 7,
    slug: 'class-7',
    label: 'Class 7',
    isBoardPriority: false,
    streamNote: 'Concept Builders & Exercises',
    chaptersCount: 56,
    exercisesCount: 175,
    subjects: ['maths', 'science', 'social-science', 'english', 'hindi', 'sanskrit', 'computer'],
  },
  {
    level: 6,
    slug: 'class-6',
    label: 'Class 6',
    isBoardPriority: false,
    streamNote: 'Strong NCERT Start',
    chaptersCount: 52,
    exercisesCount: 160,
    subjects: ['maths', 'science', 'social-science', 'english', 'hindi', 'sanskrit', 'computer'],
  },
] as const

export const ORDERED_CLASS_LEVELS: readonly ClassLevel[] = [6, 7, 8, 9, 10, 11, 12] as const

export function getSubjectBySlug(slug: SubjectSlug): SubjectInfo | undefined {
  return SUBJECTS.find((subject) => subject.slug === slug)
}

export function getClassInfo(level: ClassLevel): ClassInfo | undefined {
  return CLASSES.find((item) => item.level === level)
}
