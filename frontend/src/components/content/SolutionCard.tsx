import { useState } from 'react'
import {
  Bookmark,
  ChevronDown,
  HelpCircle,
  AlertTriangle,
  Sigma,
  CheckCircle,
} from 'lucide-react'
import type { SolutionItem } from '@/types/content'
import { BlockRenderer, TextBlockRenderer } from './BlockRenderer'
import { useBookmarks, useToggleBookmark } from '@/hooks/useUserData'
import { cn } from '@/lib/cn'

interface SolutionCardProps {
  solution: SolutionItem
  exerciseId: string
  chapterId: string
  subjectId: string
  classSlug?: string
  subjectSlug?: string
  chapterSlug?: string
  exerciseSlug?: string
  exerciseTitle?: string
  index: number
}

export function SolutionCard({
  solution,
  exerciseId,
  chapterId,
  classSlug,
  subjectSlug,
  chapterSlug,
  exerciseSlug,
  exerciseTitle,
  index,
}: SolutionCardProps) {
  const { data: bookmarks } = useBookmarks()
  const toggleBookmark = useToggleBookmark()

  const [hintsOpen, setHintsOpen] = useState(false)
  const [mistakesOpen, setMistakesOpen] = useState(false)

  const isBookmarked = Boolean(
    bookmarks?.some((b) => b.solutionId === solution._id),
  )

  const handleBookmarkToggle = () => {
    toggleBookmark.mutate({
      targetType: 'solution',
      solutionId: solution._id,
      exerciseId,
      chapterId,
      classSlug,
      subjectSlug,
      chapterSlug,
      exerciseSlug,
      title: `${exerciseTitle || 'Exercise'} • Q${solution.questionNumber}`,
      isBookmarked,
    })
  }

  const difficulty = solution.difficulty ?? 'medium'
  const difficultyColors = {
    easy: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    medium: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
    hard: 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30',
  }

  return (
    <article
      id={`solution-${solution.slug || solution.questionNumber}`}
      className="card-surface group relative overflow-hidden rounded-3xl p-5 sm:p-7 transition-all duration-200 hover:border-primary/40 mb-6 print:border-none print:shadow-none print:p-0 print:mb-8"
    >
      {/* Top Question Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 items-center justify-center rounded-xl bg-primary px-3 text-xs font-black text-white shadow-xs">
            Question {solution.questionNumber}
          </span>
          <span
            className={cn(
              'rounded-lg border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider',
              difficultyColors[difficulty] || difficultyColors.medium,
            )}
          >
            {difficulty}
          </span>
          {Boolean(solution.marks) && (
            <span className="rounded-lg bg-surface-alt px-2.5 py-0.5 text-[11px] font-semibold text-muted">
              {solution.marks} {solution.marks === 1 ? 'Mark' : 'Marks'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleBookmarkToggle}
            disabled={toggleBookmark.isPending}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this question'}
            className={cn(
              'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all',
              isBookmarked
                ? 'border-amber-400 bg-amber-400/15 text-amber-600 dark:text-amber-400'
                : 'border-line bg-surface hover:bg-surface-alt text-muted hover:text-ink',
            )}
          >
            <Bookmark
              className={cn('h-3.5 w-3.5', isBookmarked && 'fill-current')}
            />
            <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
          </button>
        </div>
      </div>

      {/* Question Content */}
      <div className="mt-4 border-l-3 border-primary/50 pl-4 py-1">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          Question
        </p>
        {solution.questionBlocks && solution.questionBlocks.length > 0 ? (
          <div className="mt-2 space-y-3">
            {solution.questionBlocks.map((blk, idx) => (
              <BlockRenderer key={idx} block={blk} />
            ))}
          </div>
        ) : (
          <div className="mt-1">
            <TextBlockRenderer
              markdown={solution.title || `Solve Question ${solution.questionNumber}`}
            />
          </div>
        )}
      </div>

      {/* Solution Section Header */}
      <div className="mt-6 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
        <CheckCircle className="h-4 w-4 text-emerald-500" />
        <span>Step-by-Step Solution</span>
      </div>

      {/* Solution Blocks */}
      <div className="mt-3 space-y-4">
        {(solution.solutionBlocks || solution.blocks || []).map((block, bIdx) => (
          <BlockRenderer key={bIdx} block={block} priority={index === 0 && bIdx <= 1} />
        ))}
      </div>

      {/* Formulas Used Strip */}
      {solution.formulasUsed && solution.formulasUsed.length > 0 && (
        <div className="mt-5 rounded-2xl border border-line bg-surface-alt/50 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
            <Sigma className="h-3.5 w-3.5 text-primary" />
            <span>Formulas Used in this Question:</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {solution.formulasUsed.map((formula, fIdx) => (
              <span
                key={fIdx}
                className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-mono font-medium text-ink shadow-2xs"
              >
                {formula}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Accordions: Hints & Common Mistakes */}
      <div className="mt-4 space-y-2 print:hidden">
        {solution.hints && solution.hints.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <button
              type="button"
              onClick={() => setHintsOpen((prev) => !prev)}
              className="flex w-full items-center justify-between p-3.5 text-left text-xs font-bold text-ink transition-colors hover:bg-surface-alt/70"
            >
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <HelpCircle className="h-4 w-4" />
                <span>Need a hint? Click here</span>
              </div>
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-muted transition-transform duration-200',
                  hintsOpen && 'rotate-180',
                )}
              />
            </button>
            {hintsOpen && (
              <div className="border-t border-line bg-surface-alt/40 p-4 text-xs text-ink/90">
                <ul className="list-inside list-disc space-y-1.5">
                  {solution.hints.map((hint, hIdx) => (
                    <li key={hIdx}>{hint}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {solution.commonMistakes && solution.commonMistakes.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-rose-500/20 bg-rose-500/5">
            <button
              type="button"
              onClick={() => setMistakesOpen((prev) => !prev)}
              className="flex w-full items-center justify-between p-3.5 text-left text-xs font-bold text-rose-700 dark:text-rose-400 transition-colors hover:bg-rose-500/10"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>Common mistakes students make</span>
              </div>
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-rose-600/70 transition-transform duration-200',
                  mistakesOpen && 'rotate-180',
                )}
              />
            </button>
            {mistakesOpen && (
              <div className="border-t border-rose-500/20 bg-surface/50 p-4 text-xs text-ink">
                <ul className="list-inside list-disc space-y-1.5">
                  {solution.commonMistakes.map((mistake, mIdx) => (
                    <li key={mIdx}>{mistake}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
