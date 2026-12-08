import { useEffect, useState } from 'react'
import { CheckCircle2, ClipboardCheck, Loader2, RotateCcw, XCircle } from 'lucide-react'
import { TextBlockRenderer } from '@/components/content/BlockRenderer'
import { fetchApi } from '@/lib/api'
import { cn } from '@/lib/cn'
import { useAuthStore } from '@/store/authStore'
import { useFeedbackStore } from '@/store/feedbackStore'
import type { BadgeItem, QuizQuestionPublic, StreakSummary } from '@/types/content'

interface ChapterQuizSectionProps {
  classSlug: string
  subjectSlug: string
  chapterSlug: string
}

interface QuizResultItem {
  questionId: string
  selectedOptionId: string
  correctOptionId: string
  isCorrect: boolean
  explanationMarkdown: string
}

export function ChapterQuizSection({
  classSlug,
  subjectSlug,
  chapterSlug,
}: ChapterQuizSectionProps) {
  const [mounted, setMounted] = useState(false)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const pushActivityFeedback = useFeedbackStore((s) => s.pushActivityFeedback)

  const [questions, setQuestions] = useState<QuizQuestionPublic[]>([])
  const [loaded, setLoaded] = useState(false)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState<{
    score: number
    total: number
    results: QuizResultItem[]
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || !classSlug || !subjectSlug || !chapterSlug) return
    let active = true
    setLoaded(false)
    setSubmitted(null)
    setAnswers({})
    fetchApi<{
      data: {
        available: boolean
        totalAvailable: number
        questions: QuizQuestionPublic[]
      }
    }>(`/api/quiz/chapter/${classSlug}/${subjectSlug}/${chapterSlug}`)
      .then((res) => {
        if (!active) return
        if (res.data?.available && res.data.questions.length >= 5) {
          setQuestions(res.data.questions)
        } else {
          setQuestions([])
        }
      })
      .catch(() => {
        if (active) setQuestions([])
      })
      .finally(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [mounted, classSlug, subjectSlug, chapterSlug])

  if (!mounted || !loaded || questions.length < 5) {
    return null
  }

  const allAnswered = questions.every((q) => Boolean(answers[q._id]))
  const resultMap = new Map((submitted?.results ?? []).map((r) => [r.questionId, r]))

  const handleSubmit = async () => {
    if (!allAnswered || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      const payload = {
        answers: questions.map((q) => ({
          questionId: q._id,
          selectedOptionId: answers[q._id],
        })),
      }
      const res = await fetchApi<{
        data: {
          score: number
          total: number
          results: QuizResultItem[]
          streak?: StreakSummary | null
          newBadges?: BadgeItem[]
        }
      }>(`/api/quiz/chapter/${classSlug}/${subjectSlug}/${chapterSlug}/submit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setSubmitted({
        score: res.data.score,
        total: res.data.total,
        results: res.data.results,
      })
      if (isAuthenticated && (res.data.streak || res.data.newBadges?.length)) {
        pushActivityFeedback(res.data.streak ?? null, res.data.newBadges ?? [])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit quiz right now.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRetry = () => {
    setAnswers({})
    setSubmitted(null)
    setError(null)
  }

  return (
    <section aria-label="Chapter quick quiz" className="mt-10 card-surface rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-light text-primary">
            <ClipboardCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-heading text-xl font-extrabold text-ink">
              Test Yourself — Quick Chapter Check
            </h2>
            <p className="text-xs text-muted">
              5 practice questions at your own pace. No timers, no rankings.
            </p>
          </div>
        </div>
        {submitted && (
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              Score: {submitted.score} / {submitted.total}
            </span>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink hover:bg-surface-alt"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Practice Again</span>
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 space-y-6">
        {questions.map((q, idx) => {
          const resItem = resultMap.get(q._id)
          return (
            <div key={q._id} className="rounded-2xl border border-line bg-surface-alt/40 p-4 sm:p-5">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1 text-sm font-medium text-ink">
                  <TextBlockRenderer markdown={q.questionMarkdown} />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const chosen = answers[q._id] === opt.id
                  const isCorrectOpt = resItem?.correctOptionId === opt.id
                  const isWrongChosen = Boolean(resItem) && chosen && !isCorrectOpt

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(submitted) || submitting}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q._id]: opt.id }))}
                      className={cn(
                        'flex min-h-[44px] items-start gap-2 rounded-xl border p-2.5 text-left text-sm transition-colors',
                        isCorrectOpt
                          ? 'border-emerald-500 bg-emerald-500/10 text-ink'
                          : isWrongChosen
                            ? 'border-rose-500 bg-rose-500/10 text-ink'
                            : chosen
                              ? 'border-primary bg-primary-light/60 text-ink ring-1 ring-primary'
                              : 'border-line bg-surface hover:border-primary/40 text-ink',
                      )}
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-surface-alt text-[11px] font-bold uppercase text-muted">
                        {opt.id}
                      </span>
                      <span className="min-w-0 flex-1 text-xs sm:text-sm">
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

              {resItem && (
                <div className="mt-3 rounded-xl border border-line bg-surface p-3 text-xs text-ink">
                  <p className="font-bold text-primary">Explanation</p>
                  <div className="mt-1">
                    <TextBlockRenderer markdown={resItem.explanationMarkdown} />
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {error && (
        <p className="mt-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {!submitted && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            {Object.keys(answers).length} of {questions.length} answered
          </p>
          <button
            type="button"
            disabled={!allAnswered || submitting}
            onClick={handleSubmit}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-primary-dark disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Submit Quiz</span>
          </button>
        </div>
      )}
    </section>
  )
}
export default ChapterQuizSection
