import { Link } from 'react-router-dom'
import { BookOpen, Sparkles, Flame, ArrowRight, CheckCircle2 } from 'lucide-react'
import { Breadcrumbs, type BreadcrumbItem } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { SEO_TEMPLATES, buildBreadcrumbListSchema, getSiteUrl } from '@/lib/seo'
import { BOARDS, ORDERED_CLASS_LEVELS, type BoardSlug } from '@/data/curriculum'
import { useUiStore } from '@/store/uiStore'
import { cn } from '@/lib/cn'

export function AllClassesPage() {
  const selectedBoard = useUiStore((s) => s.selectedBoard)
  const setSelectedBoard = useUiStore((s) => s.setSelectedBoard)
  const { title, description } = SEO_TEMPLATES.allClasses()
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Home', href: '/' },
    { label: 'NCERT Solutions' },
  ]

  return (
    <>
      <SEO
        title={title}
        description={description}
        canonicalPath="/ncert-solutions"
        jsonLd={buildBreadcrumbListSchema(breadcrumbItems, '/ncert-solutions', getSiteUrl())}
      />

      <div className="border-b border-line bg-surface-alt/40 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header Hero */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3.5 py-1 text-xs font-bold text-primary">
            <BookOpen className="h-3.5 w-3.5" />
            100% Free NCERT Learning
          </div>
          <h1 className="mt-3 text-3xl font-black text-ink sm:text-4xl tracking-tight">
            NCERT Solutions for Classes 6 to 12
          </h1>
          <p className="mt-2 text-sm sm:text-base text-muted">
            Select your class below to access detailed, step-by-step textbook solutions crafted for board exams.
          </p>

          {/* Board Selector Toggle */}
          <div className="mt-6 inline-flex items-center rounded-2xl border border-line bg-surface p-1.5 shadow-xs">
            <span className="mr-2 pl-2 text-xs font-bold uppercase tracking-wider text-muted">
              Board:
            </span>
            {BOARDS.map((board) => (
              <button
                key={board.slug}
                type="button"
                onClick={() => setSelectedBoard(board.slug as BoardSlug)}
                className={cn(
                  'rounded-xl px-4 py-1.5 text-xs font-bold transition-all',
                  selectedBoard === board.slug
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-muted hover:text-ink',
                )}
              >
                {board.name}
              </button>
            ))}
          </div>
        </div>

        {/* Classes Grid */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ORDERED_CLASS_LEVELS.map((level) => {
            const isPriority = level === 10 || level === 12
            return (
              <Link
                key={level}
                to={`/ncert-solutions/class-${level}`}
                className={cn(
                  'card-surface group relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl',
                  isPriority && 'border-primary/30 ring-1 ring-primary/20',
                )}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-black text-primary">
                      {level}
                    </span>
                    {isPriority ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold text-[#9A3412] dark:text-[#FDBA74]">
                        <Flame className="h-3.5 w-3.5" />
                        Board Special
                      </span>
                    ) : (
                      <span className="rounded-full bg-surface-alt px-2.5 py-1 text-xs font-semibold text-muted">
                        Class {level}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 text-xl font-black text-ink group-hover:text-primary transition-colors">
                    NCERT Class {level} Solutions
                  </h2>
                  <p className="mt-1.5 text-xs text-muted leading-relaxed">
                    {level >= 11
                      ? 'Comprehensive solutions for Physics, Chemistry, Maths, Biology and more.'
                      : level === 10
                      ? 'Board examination solutions for Maths, Science, Social Science and English.'
                      : 'Step-by-step textbook solutions with clear explanations for all chapters.'}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-xs font-bold text-primary">
                  <span>Explore Class {level}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            )
          })}
        </div>

        {/* Why Choose Overtake Education Section */}
        <div className="mt-16 rounded-3xl border border-line bg-surface p-8 sm:p-10 shadow-sm">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl font-black text-ink">
              Why practice NCERT solutions on Overtake?
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-muted">
              Built specifically to help CBSE and MP Board students score 100% in their examinations.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex gap-3.5 items-start">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-primary">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-ink">Verified Step-by-Step</h3>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  Every solution adheres strictly to official NCERT marking schemes and step guidelines.
                </p>
              </div>
            </div>

            <div className="flex gap-3.5 items-start">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-ink">Math Formulas &amp; Diagrams</h3>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  Rendered with KaTeX math notation and crisp SVG diagrams for complete clarity.
                </p>
              </div>
            </div>

            <div className="flex gap-3.5 items-start">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-ink">Always Free for Everyone</h3>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  No paywalls or premium tiers. High quality education belongs to every student.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
