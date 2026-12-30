import { ArrowRight, CheckCircle2, Flame, Search, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BOARDS, ORDERED_CLASS_LEVELS } from '@/data/curriculum'
import { cn } from '@/lib/cn'
import { useUiStore } from '@/store/uiStore'
import { FALLBACK_HOMEPAGE, type HomepageHero } from '@/hooks/useHomepage'

const isExternal = (url: string) => /^https?:\/\//i.test(url)

export function HeroSection({ hero = FALLBACK_HOMEPAGE.hero }: { hero?: HomepageHero }) {
  const selectedBoard = useUiStore((s) => s.selectedBoard)
  const setSelectedBoard = useUiStore((s) => s.setSelectedBoard)
  const selectedClass = useUiStore((s) => s.selectedClass)
  const setSelectedClass = useUiStore((s) => s.setSelectedClass)
  const setSearchModalOpen = useUiStore((s) => s.setSearchModalOpen)

  return (
    <section className="hero-gradient relative overflow-hidden text-white">
      {/* Subtle decorative background shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-white/10 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-amber-300/20 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-bold tracking-wide backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            {hero.badge}
          </span>

          <h1 className="mt-5 font-heading text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.35rem]">
            {hero.titleLine1}
            {hero.titleLine2 && (
              <span className="mt-1 block text-amber-200">{hero.titleLine2}</span>
            )}
          </h1>

          {hero.subtitle && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-indigo-50/95 sm:text-lg">
              {hero.subtitle}
            </p>
          )}

          {/* Board toggle and Class selector chips */}
          <div className="mt-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Select Board">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                Board:
              </span>
              {BOARDS.map((board) => (
                <button
                  key={board.slug}
                  type="button"
                  onClick={() => setSelectedBoard(board.slug)}
                  aria-pressed={selectedBoard === board.slug}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-xs font-bold transition-all',
                    selectedBoard === board.slug
                      ? 'bg-white text-[#3730A3] shadow-md'
                      : 'border border-white/30 bg-white/10 text-white hover:bg-white/20',
                  )}
                >
                  {board.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Select Class">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                Class:
              </span>
              {ORDERED_CLASS_LEVELS.map((level) => {
                const isPriority = level === 10 || level === 12
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSelectedClass(level)}
                    aria-pressed={selectedClass === level}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition-all',
                      selectedClass === level
                        ? 'bg-[#FF8A00] text-slate-950 shadow-md ring-2 ring-white/80'
                        : 'border border-white/30 bg-white/10 text-white hover:bg-white/20',
                    )}
                  >
                    Class {level}
                    {isPriority && (
                      <Flame
                        className={cn(
                          'h-3 w-3',
                          selectedClass === level ? 'text-slate-950' : 'text-amber-200',
                        )}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Large search bar opening the command palette */}
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            aria-label="Open NCERT search palette"
            className="mt-6 flex w-full items-center justify-between gap-3 rounded-2xl bg-white p-2 pl-4 text-left shadow-xl transition-transform hover:-translate-y-0.5"
          >
            <span className="flex min-w-0 items-center gap-2.5 text-sm font-medium text-slate-500">
              <Search className="h-5 w-5 shrink-0 text-[#4F46E5]" aria-hidden="true" />
              <span className="truncate">{hero.searchPlaceholder}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#FF8A00] px-4 py-2.5 text-xs font-bold text-slate-950 sm:px-5 sm:text-sm">
              Search
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>

          {/* CTAs + Trust pills */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/ncert-solutions/class-${selectedClass}`}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#3730A3] shadow-lg transition-transform hover:-translate-y-0.5"
            >
              {hero.primaryCtaLabel.replace(/\{class\}/g, String(selectedClass))}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {hero.secondaryCtaLabel && hero.secondaryCtaUrl &&
              (isExternal(hero.secondaryCtaUrl) ? (
                <a
                  href={hero.secondaryCtaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  {hero.secondaryCtaLabel}
                </a>
              ) : (
                <Link
                  to={hero.secondaryCtaUrl}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  {hero.secondaryCtaLabel}
                </Link>
              ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-indigo-100">
            {hero.trustPills.map((pill) => (
              <span key={pill} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                {pill}
              </span>
            ))}
          </div>
        </div>

        {/* Solution Preview Card Illustration */}
        {hero.showPreviewCard && (
        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-md">
            <div className="rounded-3xl border border-white/25 bg-slate-950/35 p-5 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <div>
                  <span className="inline-block rounded-full bg-[#FF8A00] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-950">
                    {selectedBoard === 'cbse' ? 'CBSE' : 'MP Board'} • Class {selectedClass}
                  </span>
                  <p className="mt-1.5 font-heading text-base font-bold text-white">
                    Ch 1: Real Numbers — Ex 1.1
                  </p>
                </div>
                <span className="rounded-xl bg-emerald-400/20 px-2.5 py-1 text-xs font-bold text-emerald-200">
                  Sample Preview
                </span>
              </div>

              <div className="mt-4 space-y-3 text-xs sm:text-sm">
                <div className="rounded-2xl bg-white/10 p-3.5">
                  <p className="font-semibold text-amber-200">
                    Q1. Express 140 as a product of its prime factors.
                  </p>
                  <p className="mt-2 font-mono text-xs text-indigo-100">
                    140 = 2 × 70 = 2 × 2 × 35 = 2² × 5 × 7
                  </p>
                </div>

                <div className="rounded-2xl bg-white/10 p-3.5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
                    Prime Factor Tree Diagram
                  </p>
                  <svg
                    viewBox="0 0 260 95"
                    className="h-24 w-full"
                    role="img"
                    aria-label="Prime factor tree diagram for 140"
                  >
                    <line x1="130" y1="22" x2="75" y2="48" stroke="#A5B4FC" strokeWidth="2" />
                    <line x1="130" y1="22" x2="185" y2="48" stroke="#A5B4FC" strokeWidth="2" />
                    <line x1="185" y1="54" x2="145" y2="78" stroke="#A5B4FC" strokeWidth="2" />
                    <line x1="185" y1="54" x2="225" y2="78" stroke="#A5B4FC" strokeWidth="2" />
                    <rect x="106" y="4" width="48" height="22" rx="8" fill="#4F46E5" stroke="#C7D2FE" />
                    <text x="130" y="19" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                      140
                    </text>
                    <circle cx="75" cy="52" r="13" fill="#10B981" />
                    <text x="75" y="56" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                      2
                    </text>
                    <rect x="163" y="40" width="44" height="22" rx="8" fill="#7C3AED" />
                    <text x="185" y="55" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                      70
                    </text>
                    <circle cx="145" cy="80" r="12" fill="#10B981" />
                    <text x="145" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                      2
                    </text>
                    <rect x="205" y="69" width="40" height="22" rx="8" fill="#FF8A00" />
                    <text x="225" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                      5×7
                    </text>
                  </svg>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-emerald-500/20 px-3.5 py-2.5 text-xs font-bold text-emerald-100">
                  <span>Final Answer: 2² × 5 × 7</span>
                  <Link
                    to="/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1"
                    className="underline hover:text-white"
                  >
                    Explore →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </section>
  )
}
