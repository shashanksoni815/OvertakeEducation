/**
 * Canonical homepage layout + default copy.
 *
 * The admin panel edits a single HomepageConfig document. Anything the admin hasn't set
 * (or sections added in later releases) falls back to these defaults, so the public
 * homepage and the admin editor always agree on the same, complete structure.
 */

export const HOMEPAGE_SECTION_DEFS = [
  { id: 'hero', name: 'Hero & Search', title: '', subtitle: '' },
  { id: 'continue', name: 'Continue Learning (signed-in students)', title: '', subtitle: '' },
  { id: 'qotd', name: 'Question of the Day', title: '', subtitle: '' },
  { id: 'examCountdown', name: 'Exam Countdown', title: '', subtitle: '' },
  {
    id: 'classes',
    name: 'Choose Your Class',
    title: 'Choose Your Class',
    subtitle:
      'Pick your board and jump straight into chapter-wise NCERT solutions. Class 10 and Class 12 board preparation are prioritized first.',
  },
  {
    id: 'subjects',
    name: 'Subjects Grid',
    title: 'Subjects for Class {class}',
    subtitle: 'Color-coded NCERT textbooks, solved exercises, and concept summaries.',
  },
  {
    id: 'boardSpecial',
    name: 'Board Exam Special Strip',
    title: 'Class 10 & Class 12 Priority Track',
    subtitle:
      'Focused step-by-step NCERT solutions, key derivations, and important board questions for CBSE and MPBSE students.',
  },
  {
    id: 'popular',
    name: 'Popular Chapters',
    title: 'Popular Chapters',
    subtitle: 'Jump right into high-weightage Class 10 and Class 12 NCERT chapters.',
  },
  {
    id: 'why',
    name: 'Why Overtake (Features)',
    title: 'Built for Focused, Distraction-Free NCERT Prep',
    subtitle: '',
  },
  {
    id: 'stats',
    name: 'Platform Stats',
    title: 'Built to Democratize Free Quality Education',
    subtitle: '',
  },
  {
    id: 'testimonials',
    name: 'Testimonials',
    title: 'What Students Say',
    subtitle: 'Real feedback from learners using Overtake Education for NCERT revision.',
  },
  { id: 'faqs', name: 'FAQ Accordion', title: 'Frequently Asked Questions', subtitle: '' },
  {
    id: 'newsletter',
    name: 'Newsletter Signup',
    title: 'Get Free NCERT Revision Notes & Chapter Alerts',
    subtitle:
      'New Class 10 & Class 12 chapter releases, formula sheets, and exam prep guides delivered cleanly to your inbox.',
  },
] as const;

export type HomepageSectionId = (typeof HOMEPAGE_SECTION_DEFS)[number]['id'];
export const HOMEPAGE_SECTION_IDS = HOMEPAGE_SECTION_DEFS.map((s) => s.id) as HomepageSectionId[];

/** Older admin builds saved these ids; map them onto the canonical ones. */
const LEGACY_SECTION_IDS: Record<string, HomepageSectionId | null> = {
  features: 'why',
  boardToggle: null, // board switcher lives inside the hero & class selector now
};

export const FEATURE_ICON_NAMES = ['free', 'math', 'boards', 'diagrams', 'fast', 'verified'] as const;
export type FeatureIconName = (typeof FEATURE_ICON_NAMES)[number];

export const DEFAULT_HERO = {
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
};

export const DEFAULT_FEATURES: Array<{
  title: string;
  description: string;
  iconName: FeatureIconName;
  color: string;
  enabled: boolean;
}> = [
  {
    iconName: 'free',
    color: '#4F46E5',
    title: '100% Free Access',
    description:
      'Every NCERT chapter, exercise, and solution is open to read without paywalls or mandatory sign-ups.',
    enabled: true,
  },
  {
    iconName: 'math',
    color: '#10B981',
    title: 'Step-by-Step KaTeX Maths',
    description:
      'Cleanly formatted equations, theorems, and highlighted final answers structured for board exam marks.',
    enabled: true,
  },
  {
    iconName: 'boards',
    color: '#FF8A00',
    title: 'CBSE & MP Board Ready',
    description:
      'Organized for Classes 6–12 with Class 10 and Class 12 board exam priorities highlighted first.',
    enabled: true,
  },
  {
    iconName: 'diagrams',
    color: '#0EA5E9',
    title: 'Clear Diagrams & Figures',
    description:
      'Visual factor trees, ray diagrams, and circuit sketches alongside concise conceptual explanations.',
    enabled: true,
  },
  {
    iconName: 'fast',
    color: '#7C3AED',
    title: 'Fast Mobile-First Pages',
    description:
      'Lightweight pages built to load smoothly on mobile connections so students can revise anywhere.',
    enabled: true,
  },
  {
    iconName: 'verified',
    color: '#F43F5E',
    title: 'Original & Reviewed Wording',
    description:
      'Solutions are authored in original wording and reviewed before publishing for clarity and accuracy.',
    enabled: true,
  },
];

export const DEFAULT_FAQS = [
  {
    question: 'Are NCERT solutions on Overtake Education free to read?',
    answer:
      'Yes. All NCERT solutions on Overtake Education are completely free to read with no paywalls and no login required to view chapters or exercises.',
    enabled: true,
  },
  {
    question: 'Which classes and boards are supported?',
    answer:
      'Overtake Education covers Classes 6 to 12 for both CBSE and MP Board (MPBSE) in English, with Class 10 and Class 12 prioritized first for board exam preparation.',
    enabled: true,
  },
  {
    question: 'How are solutions structured on Overtake Education?',
    answer:
      'Each exercise presents the question, step-by-step working, mathematical formulas rendered clearly, supporting diagrams where relevant, and a highlighted final answer.',
    enabled: true,
  },
  {
    question: 'What extra features come with a student account?',
    answer:
      'A free account unlocks chapter progress tracking, bookmarks, daily study streaks, and a personalized continue-where-you-left-off dashboard.',
    enabled: true,
  },
];

export const DEFAULT_MANUAL_STATS = {
  studentsCount: 0,
  solutionsCount: 0,
  chaptersCount: 0,
  exercisesCount: 0,
  isManual: false,
};

export interface NormalizedSection {
  id: HomepageSectionId;
  name: string;
  enabled: boolean;
  order: number;
  title: string;
  subtitle: string;
}

export interface NormalizedHomepage {
  sections: NormalizedSection[];
  hero: typeof DEFAULT_HERO;
  features: typeof DEFAULT_FEATURES;
  faqs: typeof DEFAULT_FAQS;
  testimonials: Array<{
    name: string;
    role: string;
    quote: string;
    avatarUrl?: string;
    rating: number;
    enabled: boolean;
  }>;
  manualStats: typeof DEFAULT_MANUAL_STATS;
}

const str = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

/**
 * Merge a stored HomepageConfig (possibly partial, legacy, or missing) with the defaults.
 * - Saved section order/visibility wins; unknown ids are dropped; new sections are appended.
 * - Lists the admin has never saved (features/faqs) get seeded defaults so they are editable.
 */
export function normalizeHomepage(raw: any): NormalizedHomepage {
  const saved: any[] = Array.isArray(raw?.sections) ? [...raw.sections] : [];
  saved.sort((a, b) => Number(a?.order ?? 0) - Number(b?.order ?? 0));

  const seen = new Set<string>();
  const ordered: NormalizedSection[] = [];
  const defsById = new Map(HOMEPAGE_SECTION_DEFS.map((d) => [d.id as string, d]));

  for (const s of saved) {
    const rawId = String(s?.id ?? '');
    const id = (rawId in LEGACY_SECTION_IDS ? LEGACY_SECTION_IDS[rawId] : rawId) as HomepageSectionId | null;
    if (!id || seen.has(id) || !defsById.has(id)) continue;
    const def = defsById.get(id)!;
    seen.add(id);
    ordered.push({
      id,
      name: def.name,
      enabled: s?.enabled !== false,
      order: 0,
      title: str(s?.title, '').trim() || def.title,
      subtitle: typeof s?.subtitle === 'string' && s.subtitle.trim() ? s.subtitle : def.subtitle,
    });
  }

  // Append sections that weren't saved yet, placing each after its default predecessor.
  HOMEPAGE_SECTION_DEFS.forEach((def, defIndex) => {
    if (seen.has(def.id)) return;
    const prevId = HOMEPAGE_SECTION_DEFS[defIndex - 1]?.id;
    const prevPos = prevId ? ordered.findIndex((s) => s.id === prevId) : -1;
    const entry: NormalizedSection = {
      id: def.id,
      name: def.name,
      enabled: true,
      order: 0,
      title: def.title,
      subtitle: def.subtitle,
    };
    if (prevPos >= 0) ordered.splice(prevPos + 1, 0, entry);
    else ordered.splice(defIndex === 0 ? 0 : ordered.length, 0, entry);
    seen.add(def.id);
  });
  ordered.forEach((s, i) => (s.order = i + 1));

  const heroRaw = raw?.hero ?? {};
  const hero = {
    badge: str(heroRaw.badge, DEFAULT_HERO.badge),
    titleLine1: str(heroRaw.titleLine1, DEFAULT_HERO.titleLine1),
    titleLine2: str(heroRaw.titleLine2, DEFAULT_HERO.titleLine2),
    subtitle: str(heroRaw.subtitle, DEFAULT_HERO.subtitle),
    searchPlaceholder: str(heroRaw.searchPlaceholder, DEFAULT_HERO.searchPlaceholder),
    primaryCtaLabel: str(heroRaw.primaryCtaLabel, DEFAULT_HERO.primaryCtaLabel),
    secondaryCtaLabel: str(heroRaw.secondaryCtaLabel, DEFAULT_HERO.secondaryCtaLabel),
    secondaryCtaUrl: str(heroRaw.secondaryCtaUrl, DEFAULT_HERO.secondaryCtaUrl),
    trustPills: Array.isArray(heroRaw.trustPills)
      ? heroRaw.trustPills.filter((p: unknown) => typeof p === 'string' && p.trim())
      : DEFAULT_HERO.trustPills,
    showPreviewCard: typeof heroRaw.showPreviewCard === 'boolean' ? heroRaw.showPreviewCard : true,
  };

  const featuresSaved = Array.isArray(raw?.features) && raw.featuresCustomized;
  const features = featuresSaved
    ? raw.features.map((f: any) => ({
        title: str(f?.title, ''),
        description: str(f?.description, ''),
        iconName: (FEATURE_ICON_NAMES as readonly string[]).includes(f?.iconName) ? f.iconName : 'free',
        color: /^#[0-9a-f]{6}$/i.test(f?.color ?? '') ? f.color : '#4F46E5',
        enabled: f?.enabled !== false,
      }))
    : DEFAULT_FEATURES.map((f) => ({ ...f }));

  const faqsSaved = Array.isArray(raw?.faqs) && (raw.faqs.length > 0 || raw.faqsCustomized);
  const faqs = faqsSaved
    ? raw.faqs.map((f: any) => ({
        question: str(f?.question, ''),
        answer: str(f?.answer, ''),
        enabled: f?.enabled !== false,
      }))
    : DEFAULT_FAQS.map((f) => ({ ...f }));

  const testimonials = Array.isArray(raw?.testimonials)
    ? raw.testimonials.map((t: any) => ({
        name: str(t?.name, ''),
        role: str(t?.role, ''),
        quote: str(t?.quote, ''),
        avatarUrl: typeof t?.avatarUrl === 'string' && t.avatarUrl ? t.avatarUrl : undefined,
        rating: Math.min(5, Math.max(1, Number(t?.rating) || 5)),
        enabled: t?.enabled !== false,
      }))
    : [];

  const ms = raw?.manualStats ?? {};
  const manualStats = {
    studentsCount: Number(ms.studentsCount) || 0,
    solutionsCount: Number(ms.solutionsCount) || 0,
    chaptersCount: Number(ms.chaptersCount) || 0,
    exercisesCount: Number(ms.exercisesCount) || 0,
    isManual: ms.isManual === true,
  };

  return { sections: ordered, hero, features, faqs, testimonials, manualStats };
}
