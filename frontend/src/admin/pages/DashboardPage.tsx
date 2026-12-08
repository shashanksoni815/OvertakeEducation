import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import {
  Users,
  FileCheck2,
  FolderTree,
  Mail,
  UserCheck,
  Eye,
  Plus,
  ArrowRight,
  Clock,
  CheckCircle2,
  Sparkles,
} from 'lucide-react'

interface DashboardData {
  totalUsers: number
  totalSolutions: number
  totalChapters: number
  totalExercises: number
  totalViews: number
  totalSubscribers: number
  unreadMessages: number
  inReviewItems: Array<{
    _id: string
    type: string
    title: string
    classSlug?: string
    subjectSlug?: string
    chapterSlug?: string
    updatedAt: string
  }>
  recentActivity: Array<{
    _id: string
    action: string
    targetType: string
    summary: string
    actor?: { name?: string; email?: string }
    timestamp: string
  }>
  analytics?: {
    topPages7d: Array<{ path: string; views: number; contentType: string }>
    topPages30d: Array<{ path: string; views: number; contentType: string }>
    topSubjects: Array<{ subjectSlug: string; views: number }>
    topClasses: Array<{ classSlug: string; views: number }>
    webVitals: Array<{
      pageType: string
      metric: string
      count: number
      avg: number
      goodPct: number
    }>
  }
}

export const DashboardPage: React.FC = () => {
  const { user } = useAuthStore()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchApi<{ data: DashboardData }>('/api/admin/dashboard')
      .then((res) => {
        setData(res.data)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
        <h3 className="font-bold">Failed to load dashboard metrics</h3>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    )
  }

  const statCards = [
    {
      label: 'Published Solutions',
      val: data.totalSolutions,
      icon: FileCheck2,
      color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      label: 'Syllabus Chapters',
      val: data.totalChapters,
      icon: FolderTree,
      color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60 dark:text-purple-400',
    },
    {
      label: 'Registered Students & Users',
      val: data.totalUsers,
      icon: Users,
      color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      label: 'Total Platform Views',
      val: data.totalViews.toLocaleString(),
      icon: Eye,
      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Newsletter Subscribers',
      val: data.totalSubscribers,
      icon: UserCheck,
      color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      label: 'Pending Messages',
      val: data.unreadMessages,
      icon: Mail,
      color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800 p-6 md:p-8 text-white shadow-lg">
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
                Role: {user?.role}
              </span>
              <span className="flex items-center gap-1 text-xs text-indigo-100">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Platform Active
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">
              Welcome back, {user?.name || 'Team Member'}!
            </h1>
            <p className="mt-1 text-sm text-indigo-100 max-w-xl">
              Manage NCERT curriculum content, review submissions, and orchestrate platform settings
              for India's fastest growing free learning hub.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/editor"
              className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 shadow-md hover:bg-indigo-50"
            >
              <Plus className="h-4 w-4" />
              <span>Create Solution</span>
            </Link>
            <Link
              to="/admin/content"
              className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-white/20"
            >
              <FolderTree className="h-4 w-4" />
              <span>Browse Syllabus</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card, i) => {
          const Icon = card.icon
          return (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
                {card.val}
              </p>
            </div>
          )
        })}
      </div>

      {/* First-Party Anonymous Analytics & Web Vitals */}
      {data.analytics && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-bold text-slate-900 dark:text-white">
              Top Pages (Last 7 Days)
            </h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Anonymous aggregated view counts (zero cookies/PII)
            </p>
            <div className="mt-4 space-y-2">
              {data.analytics.topPages7d.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-400 py-4">No page views logged yet.</p>
              ) : (
                data.analytics.topPages7d.map((p) => (
                  <div key={p.path} className="flex items-center justify-between text-xs gap-2">
                    <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                      {p.path}
                    </span>
                    <span className="shrink-0 rounded-md bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {p.views}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-bold text-slate-900 dark:text-white">
              Top Classes &amp; Subjects (30d)
            </h2>
            <div className="mt-4 space-y-3">
              {data.analytics.topClasses.length === 0 && data.analytics.topSubjects.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-400 py-4">No subject trends yet.</p>
              ) : (
                <>
                  {data.analytics.topClasses.map((c) => (
                    <div key={c.classSlug} className="flex items-center justify-between text-xs">
                      <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">
                        {c.classSlug.replace('-', ' ')}
                      </span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">{c.views} views</span>
                    </div>
                  ))}
                  {data.analytics.topSubjects.map((s) => (
                    <div key={s.subjectSlug} className="flex items-center justify-between text-xs">
                      <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">
                        Subject: {s.subjectSlug.replace(/-/g, ' ')}
                      </span>
                      <span className="font-bold text-indigo-600">{s.views} views</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-bold text-slate-900 dark:text-white">
              Core Web Vitals (7-Day Avg)
            </h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Anonymous LCP, INP, and CLS by page type
            </p>
            <div className="mt-4 space-y-2.5">
              {data.analytics.webVitals.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-400 py-4">Collecting anonymous vitals...</p>
              ) : (
                data.analytics.webVitals.slice(0, 8).map((v) => (
                  <div
                    key={`${v.pageType}-${v.metric}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                  >
                    <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">
                      {v.pageType} • {v.metric}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {v.metric === 'CLS' ? v.avg : `${Math.round(v.avg)}ms`} ({v.goodPct}% good)
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Two Column Layout: In-Review Workflow & Recent Activity */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Waiting For Review */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              <h2 className="font-bold text-slate-900 dark:text-white">
                Waiting for Editorial Review
              </h2>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {data.inReviewItems?.length || 0} Pending
            </span>
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {(!data.inReviewItems || data.inReviewItems.length === 0) ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Queue is clear!
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  No draft items currently awaiting review or publication.
                </p>
              </div>
            ) : (
              data.inReviewItems.map((item) => (
                <div key={item._id} className="flex items-center justify-between py-3">
                  <div>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-400 mr-2">
                      {item.type}
                    </span>
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {item.title}
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Submitted on {new Date(item.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Link
                    to={`/admin/editor?solutionId=${item._id}`}
                    className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                  >
                    Review <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Audit Activities */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-bold text-slate-900 dark:text-white">Recent Admin Activities</h2>
            {user?.role === 'superadmin' && (
              <Link
                to="/admin/audit-logs"
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                View Full Audit Log
              </Link>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {(!data.recentActivity || data.recentActivity.length === 0) ? (
              <p className="py-8 text-center text-xs text-slate-600 dark:text-slate-400">
                No recent activity recorded.
              </p>
            ) : (
              data.recentActivity.slice(0, 6).map((act) => (
                <div
                  key={act._id}
                  className="flex items-start justify-between rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{act.summary}</p>
                    <p className="text-[11px] text-slate-500">
                      By {act.actor?.name || act.actor?.email || 'System'} • Action: {act.action}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-600 dark:text-slate-400 shrink-0">
                    {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
