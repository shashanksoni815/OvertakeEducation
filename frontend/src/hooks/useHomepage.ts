import { useQuery } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api'
import { FAQS, WHY_OVERTAKE_FEATURES, type WhyFeature } from '@/data/homeContent'

/** Every homepage section the admin panel can order / toggle. */
export type HomepageSectionId =
  | 'hero'
  | 'continue'
  | 'qotd'
  | 'examCountdown'
  | 'classes'
  | 'subjects'
  | 'boardSpecial'
  | 'popular'
  | 'why'
  | 'stats'
  | 'testimonials'
  | 'faqs'
  | 'newsletter'

export interface HomepageSection {
  id: HomepageSectionId
  enabled: boolean
  order: number
  title: string
  subtitle: string
}

export interface HomepageHero {
  badge: string
  titleLine1: string
  titleLine2: string
  subtitle: string
  searchPlaceholder: string
  primaryCtaLabel: string
  secondaryCtaLabel: string
  secondaryCtaUrl: string
  trustPills: string[]
  showPreviewCard: boolean
}

export interface HomepageFeature {
  title: string
  description: string
  iconName: WhyFeature['iconName']
  color: string
}

export interface HomepageStats {
  studentsCount: number
  solutionsCount: number
  chaptersCount: number
  exercisesCount: number
  isManual: boolean
}

export interface HomepageTestimonial {
  name: string
  role: string
  quote: string
  avatarUrl?: string
  rating?: number
}

export interface HomepageFaq {
  question: string
  answer: string
}

export interface HomepageClassSummary {
  level: number
  slug: string
  label: string
  isBoardPriority: boolean
  streamNote: string
  subjectsCount: number
  chaptersCount: number
  exercisesCount: number
}

export interface HomepageData {
  sections: HomepageSection[]
  hero: HomepageHero
  features: HomepageFeature[]
  stats: HomepageStats | null
  faqs: HomepageFaq[]
  testimonials: HomepageTestimonial[]
  /** null = unknown (API unavailable): callers fall back to the static curriculum */
  classes: HomepageClassSummary[] | null
}

export interface PublicSiteConfig {
  sameAs?: string[]
  ogDefaultImage?: string
  homepage?: Partial<HomepageData>
}

const DEFAULT_SECTION_ORDER: HomepageSectionId[] = [
  'hero',
  'continue',
  'qotd',
  'examCountdown',
  'classes',
  'subjects',
  'boardSpecial',
  'popular',
  'why',
  'stats',
  'testimonials',
  'faqs',
  'newsletter',
]

/** Offline fallback only (API unreachable). The admin-managed copy lives in the backend. */
export const FALLBACK_HOMEPAGE: HomepageData = {
  sections: DEFAULT_SECTION_ORDER.map((id, i) => ({
    id,
    enabled: true,
    order: i + 1,
    title: '',
    subtitle: '',
  })),
  hero: {
    badge: '100% Free • CBSE & MP Board • Class 6 to 12',
    titleLine1: 'Master Every NCERT Chapter.',
    titleLine2: 'Overtake Your Exams.',
    subtitle:
      'Step-by-step NCERT solutions with clear maths formulas, labelled diagrams, and board-focused explanations — zero paywalls, built for Indian students.',
    searchPlaceholder: 'Search e.g. “Real Numbers”, “Class 10 Science”, “Physics Ch 1”...',
    primaryCtaLabel: 'Start Class {class} Free',
    secondaryCtaLabel: 'Class 10 & 12 Board Special',
    secondaryCtaUrl: '/ncert-solutions/class-10',
    trustPills: ['No Login Required to Read', 'CBSE & MP Board Aligned', 'Free Forever • Class 6 to 12'],
    showPreviewCard: true,
  },
  features: WHY_OVERTAKE_FEATURES.map(({ title, description, iconName, color }) => ({
    title,
    description,
    iconName,
    color,
  })),
  stats: null,
  faqs: FAQS.map(({ question, answer }) => ({ question, answer })),
  testimonials: [],
  classes: null,
}

export const PUBLIC_SITE_CONFIG_KEY = ['public-site-config'] as const

export function usePublicSiteConfig() {
  return useQuery({
    queryKey: PUBLIC_SITE_CONFIG_KEY,
    queryFn: async () => {
      const res = await fetchApi<{ data: PublicSiteConfig }>('/api/content/site')
      return res.data
    },
    staleTime: 60 * 1000,
  })
}

/** Homepage config from the admin panel, merged over the offline fallback. */
export function useHomepage(): HomepageData {
  const { data } = usePublicSiteConfig()
  const hp = data?.homepage
  if (!hp) return FALLBACK_HOMEPAGE
  return {
    sections: hp.sections?.length ? hp.sections : FALLBACK_HOMEPAGE.sections,
    hero: { ...FALLBACK_HOMEPAGE.hero, ...(hp.hero ?? {}) },
    features: hp.features ?? FALLBACK_HOMEPAGE.features,
    stats: hp.stats ?? null,
    faqs: hp.faqs ?? FALLBACK_HOMEPAGE.faqs,
    testimonials: hp.testimonials ?? [],
    classes: hp.classes ?? null,
  }
}

/** Section title/subtitle with `{class}` placeholder support and a component default. */
export function sectionCopy(
  section: HomepageSection | undefined,
  defaults: { title: string; subtitle?: string },
  vars: Record<string, string | number> = {},
) {
  const fill = (text: string) =>
    text.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match))
  return {
    title: fill(section?.title || defaults.title),
    subtitle: fill(section?.subtitle || defaults.subtitle || ''),
  }
}
