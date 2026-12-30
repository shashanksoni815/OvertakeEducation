import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  Layers,
  Mail,
  Shapes,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SubjectIcon } from '@/components/SubjectIcon'
import { BOARDS, CLASSES, SUBJECTS, getClassInfo, getSubjectBySlug, type SubjectSlug } from '@/data/curriculum'
import type { WhyFeature } from '@/data/homeContent'
import { useAuthStore } from '@/store/authStore'
import { useClassDetail, usePopularChapters } from '@/hooks/useContent'
import { cn } from '@/lib/cn'
import { fetchApi } from '@/lib/api'
import { useUiStore } from '@/store/uiStore'
import {
  sectionCopy,
  type HomepageClassSummary,
  type HomepageFaq,
  type HomepageFeature,
  type HomepageSection,
  type HomepageStats,
  type HomepageTestimonial,
} from '@/hooks/useHomepage'

interface SectionProps {
  section?: HomepageSection
}

const WHY_ICON_MAP: Record<WhyFeature['iconName'], typeof Sparkles> = {
  free: Sparkles,
  math: Calculator,
  boards: Layers,
  diagrams: Shapes,
  fast: Zap,
  verified: ShieldCheck,
}

export function ClassSelectorSection({
  section,
  classes,
}: SectionProps & { classes?: HomepageClassSummary[] | null }) {
  const [mounted, setMounted] = useState(false)
  const selectedBoard = useUiStore((s) => s.selectedBoard)
  const setSelectedBoard = useUiStore((s) => s.setSelectedBoard)
  const selectedClass = useUiStore((s) => s.selectedClass)
  const setSelectedClass = useUiStore((s) => s.setSelectedClass)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const preferredClass = useAuthStore((s) => s.user?.preferredClass)

  useEffect(() => {
    setMounted(true)
  }, [])

  const copy = sectionCopy(section, {
    title: 'Choose Your Class',
    subtitle:
      'Pick your board and jump straight into chapter-wise NCERT solutions. Class 10 and Class 12 board preparation are prioritized first.',
  })

  // Published classes from the admin panel (live counts); static curriculum only if the API is down
  const baseClasses = classes
    ? classes.map((c) => {
        const info = CLASSES.find((x) => x.slug === c.slug)
        return {
          level: c.level,
          slug: c.slug,
          label: c.label || info?.label || `Class ${c.level}`,
          isBoardPriority: c.isBoardPriority,
          streamNote: c.streamNote || info?.streamNote || '',
          chaptersCount: c.chaptersCount,
          exercisesCount: c.exercisesCount,
        }
      })
    : CLASSES.map((c) => ({ ...c, chaptersCount: null as number | null, exercisesCount: null as number | null }))

  // Personalize sort order only AFTER mount so SSR HTML stays identical for every visitor
  const orderedClasses =
    mounted && isAuthenticated && preferredClass
      ? [...baseClasses].sort((a, b) => {
          if (a.level === preferredClass) return -1
          if (b.level === preferredClass) return 1
          return 0
        })
      : baseClasses

  if (orderedClasses.length === 0) return null

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Structured by Board &amp; Class
          </p>
          <h2 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
            {copy.title}
          </h2>
          {copy.subtitle && (
            <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">{copy.subtitle}</p>
          )}
        </div>

        <div
          role="group"
          aria-label="Choose education board"
          className="inline-flex rounded-2xl border border-line bg-surface p-1 shadow-sm"
        >
          {BOARDS.map((board) => (
            <button
              key={board.slug}
              type="button"
              onClick={() => setSelectedBoard(board.slug)}
              aria-pressed={selectedBoard === board.slug}
              className={cn(
                'rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm',
                selectedBoard === board.slug
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted hover:text-ink',
              )}
            >
              {board.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {orderedClasses.map((item) => {
          const isSelected = selectedClass === item.level
          const isUserClass = mounted && isAuthenticated && preferredClass === item.level
          return (
            <div
              key={item.level}
              className={cn(
                'card-surface group relative flex flex-col justify-between rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1',
                item.isBoardPriority && 'border-primary/35 ring-1 ring-primary/15',
                isSelected && 'ring-2 ring-[#FF8A00]',
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light font-heading text-base font-extrabold text-primary">
                    {item.level}
                  </span>
                  {isUserClass ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 text-[11px] font-bold text-primary">
                      Your Class
                    </span>
                  ) : item.isBoardPriority ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-[11px] font-bold text-[#9A3412] dark:text-[#FDBA74]">
                      <Flame className="h-3 w-3" />
                      Board Priority
                    </span>
                  ) : (
                    <span className="rounded-full bg-surface-alt px-2.5 py-1 text-[11px] font-semibold text-muted">
                      {selectedBoard === 'cbse' ? 'CBSE' : 'MPBSE'}
                    </span>
                  )}
                </div>

                <h3 className="mt-4 font-heading text-lg font-extrabold text-ink">
                  {item.label}
                </h3>
                {item.streamNote && (
                  <p className="mt-1 text-xs font-medium text-muted">{item.streamNote}</p>
                )}

                {item.chaptersCount !== null && (
                  <div className="mt-4 flex items-center gap-3 text-xs font-semibold text-muted">
                    {item.chaptersCount > 0 ? (
                      <>
                        <span>
                          {item.chaptersCount} {item.chaptersCount === 1 ? 'Chapter' : 'Chapters'}
                        </span>
                        <span aria-hidden="true">•</span>
                        <span>
                          {item.exercisesCount} {item.exercisesCount === 1 ? 'Exercise' : 'Exercises'}
                        </span>
                      </>
                    ) : (
                      <span>Chapters coming soon</span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedClass(item.level as typeof selectedClass)}
                  className="text-xs font-semibold text-muted hover:text-ink"
                >
                  {isSelected ? '✓ Active Class' : 'Set as my class'}
                </button>
                <Link
                  to={`/ncert-solutions/${item.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:underline"
                >
                  Open Class {item.level}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function SubjectsGridSection({ section }: SectionProps) {
  const selectedClass = useUiStore((s) => s.selectedClass)
  const selectedBoard = useUiStore((s) => s.selectedBoard)
  const { data: classDetail } = useClassDetail(`class-${selectedClass}`)
  const liveSlugs = new Set(
    classDetail && 'subjects' in classDetail ? classDetail.subjects.map((s) => s.slug) : [],
  )

  const copy = sectionCopy(
    section,
    {
      title: 'Subjects for Class {class}',
      subtitle: 'Color-coded NCERT textbooks, solved exercises, and concept summaries.',
    },
    { class: selectedClass },
  )
  const classInfo = getClassInfo(selectedClass)
  const subjects = SUBJECTS.filter((sub) =>
    classInfo ? classInfo.subjects.includes(sub.slug) : true,
  )

  return (
    <section className="border-y border-line bg-surface-alt/50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              All Major Subjects
            </p>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
              {copy.title}
            </h2>
            {copy.subtitle && <p className="mt-2 text-sm text-muted sm:text-base">{copy.subtitle}</p>}
          </div>
          <Link
            to={`/ncert-solutions/class-${selectedClass}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
          >
            View Class {selectedClass} overview <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {subjects.map((subject) => {
            const isAvailable = liveSlugs.has(subject.slug)
            const cardInner = (
              <>
                <SubjectIcon subject={subject.slug} color={subject.color} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-heading text-base font-bold text-ink">
                      {subject.name}
                    </h3>
                    {isAvailable ? (
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
                    ) : (
                      <span className="shrink-0 rounded-md bg-surface-alt px-1.5 py-0.5 text-[10px] font-bold text-muted">
                        Soon
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {subject.description}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-surface-alt px-2.5 py-0.5 text-[11px] font-bold text-ink">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: subject.color }}
                      aria-hidden="true"
                    />
                    {selectedBoard === 'cbse' ? 'CBSE' : 'MP Board'} • Class {selectedClass}
                  </span>
                </div>
              </>
            )

            return (
              <div
                key={subject.slug}
                className={
                  isAvailable
                    ? 'transition-transform duration-200 hover:-translate-y-1'
                    : 'opacity-85'
                }
              >
                {isAvailable ? (
                  <Link
                    to={`/ncert-solutions/class-${selectedClass}/${subject.slug}`}
                    className="card-surface flex h-full items-start gap-4 rounded-2xl p-5 transition-shadow hover:shadow-lg"
                  >
                    {cardInner}
                  </Link>
                ) : (
                  <div className="card-surface flex h-full items-start gap-4 rounded-2xl p-5">
                    {cardInner}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function BoardSpecialStripSection({ section }: SectionProps) {
  const copy = sectionCopy(section, {
    title: 'Class 10 & Class 12 Priority Track',
    subtitle:
      'Focused step-by-step NCERT solutions, key derivations, and important board questions for CBSE and MPBSE students.',
  })
  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
      <div className="hero-gradient relative overflow-hidden rounded-3xl p-6 text-white shadow-xl sm:p-10">
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              <GraduationCap className="h-4 w-4 text-amber-200" />
              Board Exam Special
            </span>
            <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">{copy.title}</h2>
            {copy.subtitle && (
              <p className="mt-2 text-sm leading-relaxed text-indigo-50 sm:text-base">
                {copy.subtitle}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/ncert-solutions/class-10"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A00] px-5 py-3 text-sm font-bold text-slate-950 shadow-lg transition-transform hover:-translate-y-0.5"
            >
              Class 10 Solutions
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/ncert-solutions/class-12"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#3730A3] shadow-lg transition-transform hover:-translate-y-0.5"
            >
              Class 12 Solutions
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export function PopularChaptersSection({ section }: SectionProps) {
  const { data: apiChapters, isLoading } = usePopularChapters()
  const copy = sectionCopy(section, {
    title: 'Popular Chapters',
    subtitle: 'Jump right into high-weightage Class 10 and Class 12 NCERT chapters.',
  })

  // Only real, published chapters (featured first, then most viewed) — never placeholder links
  if (!isLoading && (!apiChapters || apiChapters.length === 0)) return null
  const chaptersList = apiChapters ?? []

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">
          Curated Starting Points
        </p>
        <h2 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
          {copy.title}
        </h2>
        {copy.subtitle && <p className="mt-2 text-sm text-muted sm:text-base">{copy.subtitle}</p>}

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {chaptersList.map((chapter) => {
            const subject = getSubjectBySlug(chapter.subjectSlug as SubjectSlug)
            const href = `/ncert-solutions/${chapter.classSlug}/${chapter.subjectSlug}/${chapter.slug}`
            return (
              <Link
                key={`${chapter.classSlug}/${chapter.subjectSlug}/${chapter.slug}`}
                to={href}
                className="card-surface group flex flex-col justify-between rounded-2xl p-5 transition-all hover:-translate-y-1 hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-alt px-2.5 py-1 text-[11px] font-bold text-ink">
                      {chapter.classSlug.replace('-', ' ').toUpperCase()}
                    </span>
                    {chapter.badge && (
                      <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                        {chapter.badge}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-start gap-3">
                    {subject && (
                      <SubjectIcon subject={subject.slug} color={subject.color} size="md" />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-muted">
                        Chapter {chapter.chapterNumber} • {subject?.name ?? chapter.subjectSlug}
                      </p>
                      <h3 className="mt-0.5 font-heading text-base font-bold text-ink group-hover:text-primary">
                        {chapter.title}
                      </h3>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-xs font-semibold text-muted">
                  <span>Explore NCERT Solutions</span>
                  <span className="inline-flex items-center gap-1 text-primary">
                    Explore <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function WhyOvertakeSection({
  section,
  features,
}: SectionProps & { features: HomepageFeature[] }) {
  const copy = sectionCopy(section, { title: 'Built for Focused, Distraction-Free NCERT Prep' })
  if (features.length === 0) return null
  return (
    <section className="border-t border-line bg-surface-alt/50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Why Overtake Education
          </p>
          <h2 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
            {copy.title}
          </h2>
          {copy.subtitle && (
            <p className="mx-auto mt-2 max-w-2xl text-sm text-muted sm:text-base">{copy.subtitle}</p>
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feat, idx) => {
            const Icon = WHY_ICON_MAP[feat.iconName] ?? Sparkles
            return (
              <div key={`${idx}-${feat.title}`} className="card-surface rounded-2xl p-6">
                <span
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${feat.color}1A`,
                    color: feat.color,
                  }}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-heading text-lg font-bold text-ink">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{feat.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

interface StatCounterProps {
  target: number
  suffix: string
  label: string
}

function StatCounter({ target, suffix, label }: StatCounterProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  // Start at the real value so SSR / no-JS output shows true numbers; animate once in view
  const [count, setCount] = useState(target)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true)
          obs.disconnect()
        }
      },
      { threshold: 0.1 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (!inView) return
    const durationMs = 950
    const start = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.round(target * eased))
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [inView, target])

  return (
    <div ref={ref} className="card-surface rounded-2xl p-6 text-center">
      <p className="font-heading text-3xl font-extrabold text-primary sm:text-4xl">
        {count.toLocaleString('en-IN')}
        <span className="text-[#FF8A00]">{suffix}</span>
      </p>
      <p className="mt-1.5 text-sm font-medium text-muted">{label}</p>
    </div>
  )
}

export function StatsCountersSection({
  section,
  stats,
}: SectionProps & { stats: HomepageStats | null }) {
  const copy = sectionCopy(section, { title: 'Built to Democratize Free Quality Education' })
  if (!stats) return null

  const tiles = [
    { id: 'students', target: stats.studentsCount, label: 'Registered Students' },
    { id: 'chapters', target: stats.chaptersCount, label: 'NCERT Chapters Published' },
    { id: 'exercises', target: stats.exercisesCount, label: 'Exercises Solved' },
    { id: 'solutions', target: stats.solutionsCount, label: 'Step-by-Step Solutions' },
  ].filter((t) => t.target > 0)

  if (tiles.length === 0) return null

  return (
    <section className="border-b border-line bg-surface-alt/50 pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Platform Scope
            </p>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
              {copy.title}
            </h2>
            {copy.subtitle && <p className="mt-2 text-sm text-muted sm:text-base">{copy.subtitle}</p>}
          </div>
        </div>

        <div
          className={cn(
            'mt-8 grid grid-cols-2 gap-4',
            tiles.length >= 4 ? 'lg:grid-cols-4' : tiles.length === 3 ? 'lg:grid-cols-3' : '',
          )}
        >
          {tiles.map((stat) => (
            <StatCounter key={stat.id} target={stat.target} suffix="" label={stat.label} />
          ))}
        </div>
      </div>
    </section>
  )
}

export function TestimonialsCarouselSection({
  section,
  testimonials,
}: SectionProps & { testimonials: HomepageTestimonial[] }) {
  const [activeSlide, setActiveSlide] = useState(0)
  const copy = sectionCopy(section, {
    title: 'What Students Say',
    subtitle: 'Real feedback from learners using Overtake Education for NCERT revision.',
  })
  // No admin-approved testimonials yet: hide the section instead of showing fake quotes
  if (testimonials.length === 0) return null
  const count = testimonials.length
  const current = testimonials[Math.min(activeSlide, count - 1)]

  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Learner Experience
          </p>
          <h2 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
            {copy.title}
          </h2>
          {copy.subtitle && <p className="mt-3 text-sm leading-relaxed text-muted">{copy.subtitle}</p>}

          {count > 1 && (
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                aria-label="Previous testimonial"
                onClick={() => setActiveSlide((prev) => (prev - 1 + count) % count)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:bg-surface-alt"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next testimonial"
                onClick={() => setActiveSlide((prev) => (prev + 1) % count)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:bg-surface-alt"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="ml-2 flex items-center gap-1.5">
                {testimonials.map((item, idx) => (
                  <button
                    key={`${idx}-${item.name}`}
                    type="button"
                    aria-label={`View testimonial ${idx + 1}`}
                    aria-current={idx === activeSlide}
                    onClick={() => setActiveSlide(idx)}
                    className={cn(
                      'h-2 rounded-full transition-all',
                      idx === activeSlide ? 'w-6 bg-primary' : 'w-2 bg-line',
                    )}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          {current && (
            <figure className="card-surface rounded-3xl p-6 transition-opacity duration-200 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <figcaption className="flex items-center gap-3">
                  {current.avatarUrl ? (
                    <img
                      src={current.avatarUrl}
                      alt=""
                      className="h-11 w-11 rounded-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary-light font-heading text-base font-extrabold text-primary">
                      {current.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span>
                    <span className="block font-heading text-lg font-bold text-ink">{current.name}</span>
                    <span className="block text-xs text-muted">{current.role}</span>
                  </span>
                </figcaption>
                {current.rating ? (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300"
                    aria-label={`Rated ${current.rating} out of 5`}
                  >
                    <Award className="h-3.5 w-3.5" />
                    {current.rating}/5
                  </span>
                ) : null}
              </div>
              <blockquote className="mt-5 text-base leading-relaxed text-ink">
                &ldquo;{current.quote}&rdquo;
              </blockquote>
            </figure>
          )}
        </div>
      </div>
    </section>
  )
}

export function FaqAccordionSection({ section, faqs }: SectionProps & { faqs: HomepageFaq[] }) {
  const copy = sectionCopy(section, { title: 'Frequently Asked Questions' })
  if (faqs.length === 0) return null
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Got Questions?</p>
        <h2 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
          {copy.title}
        </h2>
        {copy.subtitle && <p className="mt-2 text-sm text-muted sm:text-base">{copy.subtitle}</p>}
      </div>

      <div className="mx-auto mt-8 max-w-3xl space-y-3">
        {faqs.map((faq, idx) => (
          <details
            key={`${idx}-${faq.question}`}
            open={idx === 0}
            className="card-surface group overflow-hidden rounded-2xl"
          >
            <summary className="flex w-full cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-heading text-sm font-bold text-ink sm:text-base">
              <span>{faq.question}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="px-5 pb-4 text-sm leading-relaxed text-muted">
              {faq.answer}
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}

export function NewsletterCtaSection({ section }: SectionProps) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const copy = sectionCopy(section, {
    title: 'Get Free NCERT Revision Notes & Chapter Alerts',
    subtitle:
      'New Class 10 & Class 12 chapter releases, formula sheets, and exam prep guides delivered cleanly to your inbox.',
  })

  const handleNewsletter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setStatus('error')
      setMessage('Please enter a valid email address.')
      return
    }
    try {
      setStatus('loading')
      const res = await fetchApi<{ message?: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: value, source: 'homepage' }),
      })
      setStatus('success')
      setMessage(res?.message || 'Check your inbox to confirm your subscription.')
      setEmail('')
    } catch (err) {
      setStatus('error')
      setMessage(err instanceof Error ? err.message : 'Could not subscribe right now. Please try again.')
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-primary/20 bg-primary-light/70 p-6 sm:p-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            <Clock className="h-3.5 w-3.5" />
            Board Exam Updates
          </span>
          <h2 className="mt-3 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
            {copy.title}
          </h2>
          {copy.subtitle && <p className="mt-2 text-sm text-muted sm:text-base">{copy.subtitle}</p>}

          <form
            onSubmit={handleNewsletter}
            noValidate
            className="mt-6 flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <label htmlFor="newsletter-email" className="sr-only">
                Enter your email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (status === 'error' || status === 'success') setStatus('idle')
                }}
                placeholder="Enter your email address"
                className="w-full rounded-xl border border-line bg-surface py-3 pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={status === 'loading'}
              className="rounded-xl bg-[#FF8A00] px-6 py-3 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-[#e67c00] disabled:opacity-60"
            >
              {status === 'loading' ? 'Subscribing…' : 'Subscribe Free'}
            </button>
          </form>

          <div aria-live="polite">
            {status === 'success' && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {message}
              </p>
            )}
            {status === 'error' && (
              <p className="mt-3 text-xs font-semibold text-rose-600 dark:text-rose-400">{message}</p>
            )}
          </div>
          <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted">
            <BookOpenCheck className="h-3.5 w-3.5 text-primary" />
            Zero spam. Unsubscribe anytime.
          </p>
        </div>
      </div>
    </section>
  )
}
