import { useEffect, useState } from 'react'
import { CheckCircle2, HelpCircle, Loader2, Sparkles, XCircle } from 'lucide-react'
import { TextBlockRenderer } from '@/components/content/BlockRenderer'
import { fetchApi } from '@/lib/api'
import { cn } from '@/lib/cn'
import { useAuthStore } from '@/store/authStore'
import { useFeedbackStore } from '@/store/feedbackStore'
import { useUiStore } from '@/store/uiStore'
import type { BadgeItem, DailyQuestionResponse, StreakSummary } from '@/types/content'

interface QuestionOfTheDayCardProps {
  classSlug?: string
  compact?: boolean
}

export function QuestionOfTheDayCard({
  classSlug: classSlugProp,
  compact = false,
}: QuestionOfTheDayCardProps) {
  const [mounted, setMounted] = useState(false)
  const selectedClass = useUiStore((s) => s.selectedClass)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const pushActivityFeedback = useFeedbackStore((s) => s.pushActivityFeedback)

  const targetClassSlug = classSlugProp || `class-${selectedClass || 10}`

  const [loading, setLoading] = useState(true)
  const [daily, setDaily] = useState<DailyQuestionResponse | null>(null)
  const [selectedOption, setSelectedOption] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{
    selectedOptionId: string
    isCorrect: boolean
    correctOptionId: string
    explanationMarkdown: string
  } | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    let active = true
    setLoading(true)
    setError(null)
    fetchApi<{ data: DailyQuestionResponse | null }>(
      `/api/quiz/daily?classSlug=${encodeURIComponent(targetClassSlug)}`,
    )
      .then((res) => {
        if (!active) return
        setDaily(res.data)
        if (res.data?.attempt) {
          setSelectedOption(res.data.attempt.selectedOptionId)
          setResult(res.data.attempt)
        } else {
          setSelectedOption('')
          setResult(null)
        }
      })
      .catch(() => {
        if (active) setDaily(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [mounted, targetClassSlug, isAuthenticated])

  if (!mounted || loading) return null
  if (!daily || !daily.question) return null

  const { question } = daily

  const handleCheck = async () => {
    if (!selectedOption || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetchApi<{
        data: {
          selectedOptionId: string
          isCorrect: boolean
          correctOptionId: string
          explanationMarkdown: string
          alreadyAnswered?: boolean
          streak?: StreakSummary | null
          newBadges?: BadgeItem[]
        }
      }>('/api/quiz/check', {
        method: 'POST',
        body: JSON.stringify({
          questionId: question._id,
          selectedOptionId: selectedOption,
          mode: 'daily',
          classSlug: targetClassSlug,
        }),
      })
      setResult({
        selectedOptionId: res.data.selectedOptionId,
        isCorrect: res.data.isCorrect,
        correctOptionId: res.data.correctOptionId,
        explanationMarkdown: res.data.explanationMarkdown,
      })
      if (!res.data.alreadyAnswered && (res.data.streak || res.data.newBadges?.length)) {
        pushActivityFeedback(res.data.streak ?? null, res.data.newBadges ?? [])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check answer right now.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      aria-label="Question of the Day"
      className={cn(
        'card-surface rounded-3xl p-5 sm:p-6',
        !compact && 'mx-auto max-w-7xl',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3.5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-light text-primary">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-heading text-base font-extrabold text-ink sm:text-lg">
              Question of the Day
            </h2>
            <p className="text-[11px] font-medium text-muted">
              {targetClassSlug.replace('class-', 'Class ')} •{' '}
              <span className="capitalize">{question.subjectSlug.replace(/-/g, ' ')}</span>
              {question.isSample ? ' • Sample Question' : ''}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-surface-alt px-2.5 py-1 text-[11px] font-bold uppercase text-muted">
          {question.difficulty}
        </span>
      </div>

      <div className="mt-4">
        <div className="text-sm leading-relaxed text-ink">
          <TextBlockRenderer markdown={question.questionMarkdown} />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {question.options.map((opt) => {
            const isSelected = selectedOption === opt.id
            const isCorrectOpt = result?.correctOptionId === opt.id
            const isWrongChosen =
              Boolean(result) && isSelected && result?.correctOptionId !== opt.id

            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(result) || submitting}
                onClick={() => setSelectedOption(opt.id)}
                className={cn(
                  'flex min-h-[44px] w-full items-start gap-2.5 rounded-2xl border p-3 text-left text-sm transition-all',
                  isCorrectOpt
                    ? 'border-emerald-500 bg-emerald-500/10 text-ink'
                    : isWrongChosen
                      ? 'border-rose-500 bg-rose-500/10 text-ink'
                      : isSelected
                        ? 'border-primary bg-primary-light/60 text-ink ring-1 ring-primary'
                        : 'border-line bg-surface hover:border-primary/40 text-ink',
                )}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-alt text-xs font-bold uppercase text-muted">
                  {opt.id}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <TextBlockRenderer markdown={opt.markdown} />
                </span>
                {isCorrectOpt && (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                )}
                {isWrongChosen && (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                )}
              </button>
            )
          })}
        </div>

        {error && (
          <p className="mt-3 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        {!result ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <HelpCircle className="h-3.5 w-3.5" />
              <span>
                {isAuthenticated
                  ? 'Any answer counts toward your daily study streak.'
                  : 'Try it right away — sign in anytime to save your streak.'}
              </span>
            </p>
            <button
              type="button"
              disabled={!selectedOption || submitting}
              onClick={handleCheck}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-primary-dark disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Check Answer</span>
            </button>
          </div>
        ) : (
          <div
            className={cn(
              'mt-4 rounded-2xl border p-4',
              result.isCorrect
                ? 'border-emerald-500/30 bg-emerald-500/10'
                : 'border-amber-500/30 bg-amber-500/10',
            )}
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-ink">
              {result.isCorrect
                ? 'Nice work! That is correct.'
                : 'Good try — review the explanation below.'}
            </p>
            <div className="mt-2 text-sm text-ink">
              <TextBlockRenderer markdown={result.explanationMarkdown} />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
export default QuestionOfTheDayCard
