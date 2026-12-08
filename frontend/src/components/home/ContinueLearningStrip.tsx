import { useEffect, useState } from 'react'
import { ArrowRight, History } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDashboard } from '@/hooks/useUserData'
import { getLocalRecentViews } from '@/lib/recentViewsLocal'
import { useAuthStore } from '@/store/authStore'
import type { RecentViewItem } from '@/types/content'

export function ContinueLearningStrip() {
  const [mounted, setMounted] = useState(false)
  const [localViews, setLocalViews] = useState<RecentViewItem[]>([])
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { data: dashboard } = useDashboard()

  useEffect(() => {
    setMounted(true)
    setLocalViews(getLocalRecentViews())
  }, [])

  if (!mounted) return null

  const views = isAuthenticated ? (dashboard?.recentViews ?? []) : localViews
  if (!views || views.length === 0) return null

  const items = views.slice(0, 3)

  return (
    <section aria-label="Continue where you left off" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          <h2 className="font-heading text-lg font-extrabold text-ink">
            Continue Where You Left Off
          </h2>
        </div>
        {isAuthenticated && (
          <Link to="/dashboard" className="text-xs font-bold text-primary hover:underline">
            View full dashboard →
          </Link>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {items.map((item) => {
          const href =
            item.targetType === 'exercise' && item.exerciseSlug
              ? `/ncert-solutions/${item.classSlug}/${item.subjectSlug}/${item.chapterSlug}/${item.exerciseSlug}`
              : `/ncert-solutions/${item.classSlug}/${item.subjectSlug}/${item.chapterSlug}`
          return (
            <Link
              key={`${item.classSlug}-${item.subjectSlug}-${item.chapterSlug}-${item.exerciseSlug || ''}`}
              to={href}
              className="card-surface flex min-h-[44px] items-center justify-between gap-3 rounded-2xl p-4 transition-all hover:border-primary/40 hover:shadow-md"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  {item.classSlug.replace('class-', 'Class ')} •{' '}
                  {item.subjectSlug.replace(/-/g, ' ')}
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-ink">{item.title}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
            </Link>
          )
        })}
      </div>
    </section>
  )
}
