import type { BoardSlug, ClassLevel, SubjectSlug } from '@/data/curriculum'

export interface PopularChapter {
  id: string
  board: BoardSlug
  classLevel: ClassLevel
  subject: SubjectSlug
  chapterNumber: number
  title: string
  exercisesCount: number
  questionsCount: number
  badge: string
  href: string
}

export interface WhyFeature {
  id: string
  title: string
  description: string
  color: string
  iconName: 'free' | 'math' | 'boards' | 'diagrams' | 'fast' | 'verified'
}

export interface PlaceholderStat {
  id: string
  target: number
  suffix: string
  label: string
  isPlaceholder: true
}

export interface PlaceholderTestimonial {
  id: string
  label: string
  boardTag: string
  quote: string
  isPlaceholder: true
}

export interface FaqItem {
  id: string
  question: string
  answer: string
}

export const POPULAR_CHAPTERS: readonly PopularChapter[] = [
  {
    id: 'c10-maths-ch1',
    board: 'cbse',
    classLevel: 10,
    subject: 'maths',
    chapterNumber: 1,
    title: 'Real Numbers',
    exercisesCount: 2,
    questionsCount: 12,
    badge: 'Board Priority',
    href: '/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1',
  },
  {
    id: 'c10-science-ch1',
    board: 'cbse',
    classLevel: 10,
    subject: 'science',
    chapterNumber: 1,
    title: 'Chemical Reactions and Equations',
    exercisesCount: 3,
    questionsCount: 20,
    badge: 'High Weightage',
    href: '/ncert-solutions/class-10/science/chapter-1-chemical-reactions-and-equations',
  },
  {
    id: 'c12-physics-ch1',
    board: 'cbse',
    classLevel: 12,
    subject: 'physics',
    chapterNumber: 1,
    title: 'Electric Charges and Fields',
    exercisesCount: 2,
    questionsCount: 34,
    badge: 'Derivations + Numericals',
    href: '/ncert-solutions/class-12/physics/chapter-1-electric-charges-and-fields',
  },
  {
    id: 'c10-maths-ch8',
    board: 'mp-board',
    classLevel: 10,
    subject: 'maths',
    chapterNumber: 8,
    title: 'Introduction to Trigonometry',
    exercisesCount: 4,
    questionsCount: 28,
    badge: 'Exam Core',
    href: '/ncert-solutions/class-10/maths',
  },
  {
    id: 'c12-maths-ch7',
    board: 'cbse',
    classLevel: 12,
    subject: 'maths',
    chapterNumber: 7,
    title: 'Integrals',
    exercisesCount: 11,
    questionsCount: 84,
    badge: 'Calculus Essential',
    href: '/ncert-solutions/class-12/maths',
  },
  {
    id: 'c12-chemistry-ch2',
    board: 'mp-board',
    classLevel: 12,
    subject: 'chemistry',
    chapterNumber: 2,
    title: 'Electrochemistry',
    exercisesCount: 2,
    questionsCount: 18,
    badge: 'Formula Focus',
    href: '/ncert-solutions/class-12/chemistry',
  },
] as const

export const WHY_OVERTAKE_FEATURES: readonly WhyFeature[] = [
  {
    id: 'free',
    iconName: 'free',
    color: '#4F46E5',
    title: '100% Free Access',
    description:
      'Every NCERT chapter, exercise, and solution is open to read without paywalls or mandatory sign-ups.',
  },
  {
    id: 'math',
    iconName: 'math',
    color: '#10B981',
    title: 'Step-by-Step KaTeX Maths',
    description:
      'Cleanly formatted equations, theorems, and highlighted final answers structured for board exam marks.',
  },
  {
    id: 'boards',
    iconName: 'boards',
    color: '#FF8A00',
    title: 'CBSE & MP Board Ready',
    description:
      'Organized for Classes 6–12 with Class 10 and Class 12 board exam priorities highlighted first.',
  },
  {
    id: 'diagrams',
    iconName: 'diagrams',
    color: '#0EA5E9',
    title: 'Clear Diagrams & Figures',
    description:
      'Visual factor trees, ray diagrams, and circuit sketches alongside concise conceptual explanations.',
  },
  {
    id: 'fast',
    iconName: 'fast',
    color: '#7C3AED',
    title: 'Fast Mobile-First Pages',
    description:
      'Lightweight pages built to load smoothly on mobile connections so students can revise anywhere.',
  },
  {
    id: 'verified',
    iconName: 'verified',
    color: '#F43F5E',
    title: 'Original & Reviewed Wording',
    description:
      'Solutions are authored in original wording and reviewed before publishing for clarity and accuracy.',
  },
] as const

// TODO(Phase 2/6): Replace placeholder metrics with live database counts from /api/stats
export const PLACEHOLDER_STATS: readonly PlaceholderStat[] = [
  {
    id: 'stat-classes',
    target: 7,
    suffix: '',
    label: 'Classes Covered (6–12) • Target Catalog',
    isPlaceholder: true,
  },
  {
    id: 'stat-boards',
    target: 2,
    suffix: '',
    label: 'Boards Supported (CBSE & MP Board)',
    isPlaceholder: true,
  },
  {
    id: 'stat-subjects',
    target: 10,
    suffix: '',
    label: 'Core NCERT Subjects Planned',
    isPlaceholder: true,
  },
  {
    id: 'stat-free',
    target: 100,
    suffix: '%',
    label: 'Free to Read Without Paywalls',
    isPlaceholder: true,
  },
] as const

// TODO(Phase 6): Replace placeholder student feedback cards with verified student submissions
export const PLACEHOLDER_TESTIMONIALS: readonly PlaceholderTestimonial[] = [
  {
    id: 'pt-1',
    label: 'Sample Feedback • Class 10 Learner',
    boardTag: 'Class 6–12 • CBSE & MP Board',
    quote:
      'Step-by-step maths solutions with clear intermediate lines make last-minute board exam revision much easier to follow.',
    isPlaceholder: true,
  },
  {
    id: 'pt-2',
    label: 'Sample Feedback • Class 12 Learner',
    boardTag: 'Class 6–12 • CBSE & MP Board',
    quote:
      'Having derivations, final answers, and clean diagrams on one distraction-free page saves time while practicing NCERT exercises.',
    isPlaceholder: true,
  },
  {
    id: 'pt-3',
    label: 'Sample Feedback • Board Exam Prep',
    boardTag: 'Class 6–12 • CBSE & MP Board',
    quote:
      'Being able to read every solution without forced login walls lets students jump directly to the exercise they are stuck on.',
    isPlaceholder: true,
  },
] as const

export const FAQS: readonly FaqItem[] = [
  {
    id: 'faq-1',
    question: 'Are NCERT solutions on Overtake Education free to read?',
    answer:
      'Yes. All NCERT solutions on Overtake Education are completely free to read with no paywalls and no login required to view chapters or exercises.',
  },
  {
    id: 'faq-2',
    question: 'Which classes and boards are supported?',
    answer:
      'Overtake Education covers Classes 6 to 12 for both CBSE and MP Board (MPBSE) in English, with Class 10 and Class 12 prioritized first for board exam preparation.',
  },
  {
    id: 'faq-3',
    question: 'How are solutions structured on Overtake Education?',
    answer:
      'Each exercise presents the question, step-by-step working, mathematical formulas rendered clearly, supporting diagrams where relevant, and a highlighted final answer.',
  },
  {
    id: 'faq-4',
    question: 'What extra features come with a student account?',
    answer:
      'Signing up for a free account will unlock chapter progress tracking, bookmarks, daily study streaks, and a personalized continue-where-you-left-off dashboard.',
  },
] as const
