import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Calendar } from 'lucide-react'
import { fetchApi } from '@/lib/api'
import type { ExamDateItem } from '@/types/content'

interface ExamCountdownSectionProps {
  classLevel?: number
  board?: 'cbse' | 'mp-board'
  compact?: boolean
}

function getIstDaysLeft(examIsoDate: string): number {
  const istFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const formatKey = (d: Date) => {
    const parts = istFormatter.formatToParts(d)
    const y = parts.find((p) => p.type === 'year')?.value || '1970'
    const m = parts.find((p) => p.type === 'month')?.value || '01'
    const day = parts.find((p) => p.type === 'day')?.value || '01'
    return `${y}-${m}-${day}`
  }

  const todayKey = formatKey(new Date())
  const targetKey = formatKey(new Date(examIsoDate))

  const todayMs = Date.parse(`${todayKey}T00:00:00Z`)
  const targetMs = Date.parse(`${targetKey}T00:00:00Z`)
  return Math.round((targetMs - todayMs) / (24 * 60 * 60 * 1000))
}

function formatStaticDate(iso: string): string {
  const dt = new Date(iso)
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt)
}

export function ExamCountdownSection({
  classLevel,
  board,
  compact = false,
}: ExamCountdownSectionProps) {
  // Strictly compute "days left" only after mount to preserve identical SSR HTML
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  const { data: examDates } = useQuery({
    queryKey: ['exam-dates', classLevel || 'all', board || 'all'],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (classLevel) params.set('classLevel', String(classLevel))
      if (board) params.set('board', board)
      const qs = params.toString()
      const res = await fetchApi<{ data: ExamDateItem[] }>(
        `/api/content/exam-dates${qs ? `?${qs}` : ''}`,
      )
      return res.data
    },
    staleTime: 60 * 1000,
  })

  if (!examDates || examDates.length === 0) {
    return null
  }

  // On client, filter out any date that passed in IST; on SSR render static dates consistently
  const visibleExams = mounted
    ? examDates.filter((ex) => getIstDaysLeft(ex.examDate) >= 0).slice(0, 3)
    : examDates.slice(0, 3)

  if (visibleExams.length === 0) return null

  return (
    <section
      aria-label="Upcoming exam milestones"
      className={compact ? '' : 'mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8'}
    >
      <div className="card-surface rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <h2 className="font-heading text-base font-extrabold text-ink sm:text-lg">
              Upcoming Exam Milestones
            </h2>
          </div>
          <span className="text-[11px] font-medium text-muted">
            Verify final schedules on official board circulars
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {visibleExams.map((exam) => {
            const daysLeft = mounted ? getIstDaysLeft(exam.examDate) : null
            return (
              <div
                key={exam._id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-alt/50 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink">{exam.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Class {exam.classLevel}
                    {exam.board ? ` • ${exam.board === 'mp-board' ? 'MP Board' : 'CBSE'}` : ''} •{' '}
                    {formatStaticDate(exam.examDate)}
                  </p>
                </div>
                {daysLeft !== null && (
                  <span className="shrink-0 rounded-xl bg-primary-light px-2.5 py-1 text-xs font-extrabold text-primary">
                    {daysLeft === 0 ? 'Today' : `${daysLeft}d left`}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
