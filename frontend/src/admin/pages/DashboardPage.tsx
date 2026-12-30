import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { MiniBarChart, type MiniBarDatum } from '@/admin/components/MiniBarChart'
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
  RefreshCw,
  FileEdit,
  HelpCircle,
  Image as ImageIcon,
  UploadCloud,
  Settings,
  Megaphone,
  Sliders,
  ScrollText,
  TrendingUp,
  TrendingDown,
  Minus,
  TriangleAlert,
  Database,
  Server,
  HardDrive,
  MailCheck,
  Timer,
  Eraser,
  Globe,
  Download,
  CalendarClock,
  Activity,
  ShieldCheck,
  Layers,
  Loader2,
} from 'lucide-react'

type Role = 'editor' | 'admin' | 'superadmin'
type StatusMap = Partial<Record<'draft' | 'in_review' | 'scheduled' | 'published' | 'archived', number>>

interface DashboardData {
  totalUsers: number
  totalSolutions: number
  totalChapters: number
  totalExercises: number
  totalQuizQuestions?: number
  totalViews: number
  totalSubscribers: number
  pendingSubscribers?: number
  unreadMessages: number
  mediaCount?: number
  activeBanners?: number
  upcomingExamDates?: number
  signupsDaily?: MiniBarDatum[]
  viewsDaily?: MiniBarDatum[]
  views7d?: number
  viewsPrev7d?: number
  users?: {
    byRole: Partial<Record<'student' | Role, number>>
    inactive: number
    unverified: number
    new7d: number
  }
  contentCounts?: {
    solutions: StatusMap
    chapters: StatusMap
    exercises: StatusMap
    quizQuestions?: StatusMap
  }
  inReviewItems: Array<{
    _id: string
    type: string
    title: string
    context?: string
    updatedAt: string
  }>
  upcomingScheduled?: Array<{
    _id: string
    type: string
    title: string
    context?: string
    publishedAt: string
  }>
  recentActivity: Array<{
    _id: string
    action: string
    targetType: string
    summary: string
    actor?: { name?: string; email?: string; role?: string }
    timestamp: string
  }>
  analytics?: {
    topPages7d: Array<{ path: string; views: number; contentType: string }>
    topPages30d: Array<{ path: string; views: number; contentType: string }>
    topSubjects: Array<{ subjectSlug: string; views: number }>
    topClasses: Array<{ classSlug: string; views: number }>
    webVitals: Array<{ pageType: string; metric: string; count: number; avg: number; goodPct: number }>
  }
  system?: {
    database: 'connected' | 'disconnected'
    environment: string
    runtime: 'vercel' | 'node'
    nodeVersion: string
    uptimeSeconds: number
    storage: 'cloudinary' | 'local'
    email: 'smtp' | 'console'
    scheduler: 'running' | 'on-demand' | 'disabled'
    cacheVersion: number
    serverTime: string
  }
}

const card =
  'rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900'

const fmt = (n: number | undefined) => (n ?? 0).toLocaleString('en-IN')

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.round(hrs / 24)}d ago`
}

function formatUptime(sec: number): string {
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

const sumStatus = (m?: StatusMap) => Object.values(m || {}).reduce((a, b) => a + (b || 0), 0)

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

const StatTile: React.FC<{
  label: string
  value: string
  icon: React.ElementType
  hint?: React.ReactNode
  to?: string
}> = ({ label, value, icon: Icon, hint, to }) => {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-black tabular-nums text-slate-900 dark:text-white">{value}</p>
      {hint && <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">{hint}</div>}
    </>
  )
  const cls =
    'block rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900'
  return to ? (
    <Link to={to} className={`${cls} transition-shadow hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

const Trend: React.FC<{ current: number; previous: number }> = ({ current, previous }) => {
  if (previous === 0 && current === 0) {
    return (
      <span className="inline-flex items-center gap-1">
        <Minus className="h-3 w-3" /> No change vs previous 7 days
      </span>
    )
  }
  if (previous === 0) {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
        <TrendingUp className="h-3 w-3" /> New activity vs previous 7 days
      </span>
    )
  }
  const pct = Math.round(((current - previous) / previous) * 100)
  const up = pct >= 0
  const Icon = pct === 0 ? Minus : up ? TrendingUp : TrendingDown
  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold ${
        pct === 0 ? '' : up ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
      }`}
    >
      <Icon className="h-3 w-3" /> {up ? '+' : ''}
      {pct}% vs previous 7 days
    </span>
  )
}

const HealthRow: React.FC<{
  icon: React.ElementType
  label: string
  value: string
  ok: boolean
  note?: string
}> = ({ icon: Icon, label, value, ok, note }) => (
  <div className="flex items-center justify-between gap-3 py-2.5">
    <div className="flex items-center gap-2.5">
      <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400" />
      <div>
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{label}</p>
        {note && <p className="text-[11px] text-slate-600 dark:text-slate-400">{note}</p>}
      </div>
    </div>
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
        ok
          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
          : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
      }`}
    >
      {ok ? <CheckCircle2 className="h-3 w-3" /> : <TriangleAlert className="h-3 w-3" />}
      {value}
    </span>
  </div>
)

const STATUS_COLUMNS: Array<{ key: keyof StatusMap; label: string }> = [
  { key: 'draft', label: 'Draft' },
  { key: 'in_review', label: 'In review' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'published', label: 'Published' },
  { key: 'archived', label: 'Archived' },
]

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export const DashboardPage: React.FC = () => {
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const role = (user?.role || 'editor') as Role
  const isAdmin = role === 'admin' || role === 'superadmin'

  const [topRange, setTopRange] = useState<'7d' | '30d'>('7d')
  const [actionBusy, setActionBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const { data, isLoading, isFetching, error, dataUpdatedAt, refetch } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () => (await fetchApi<{ data: DashboardData }>('/api/admin/dashboard')).data,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    staleTime: 15_000,
  })

  const runAction = async (key: string, fn: () => Promise<string>) => {
    setActionBusy(key)
    setNotice(null)
    try {
      const msg = await fn()
      setNotice({ kind: 'ok', text: msg })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Action failed' })
    } finally {
      setActionBusy(null)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading dashboard">
        <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
        <h3 className="font-bold">Failed to load dashboard metrics</h3>
        <p className="mt-1 text-sm">{error instanceof Error ? error.message : 'Unknown error'}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-3 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
        >
          Try again
        </button>
      </div>
    )
  }

  const counts = data.contentCounts
  const inReviewCount =
    (counts?.solutions.in_review || 0) +
    (counts?.chapters.in_review || 0) +
    (counts?.exercises.in_review || 0) +
    (counts?.quizQuestions?.in_review || 0)
  const sys = data.system
  const isProdEnv = sys?.environment === 'production'

  // ---- Needs attention -----------------------------------------------------
  const alerts: Array<{ text: string; to?: string; severity: 'warning' | 'critical' }> = []
  if (sys && sys.database !== 'connected')
    alerts.push({ text: 'Database is disconnected. Public pages may fail to load.', severity: 'critical' })
  if (inReviewCount > 0)
    alerts.push({ text: `${inReviewCount} item(s) waiting for editorial review`, to: '#review-queue', severity: 'warning' })
  if (isAdmin && data.unreadMessages > 0)
    alerts.push({ text: `${data.unreadMessages} new contact message(s)`, to: '/admin/messages', severity: 'warning' })
  if (isAdmin && sys?.scheduler === 'disabled')
    alerts.push({
      text: 'Scheduled publishing is not running on this deployment. Use “Publish due items now” below.',
      severity: 'warning',
    })
  if (isAdmin && isProdEnv && sys?.storage === 'local')
    alerts.push({ text: 'Media uploads use local disk in production. Configure Cloudinary.', to: '/admin/media', severity: 'warning' })
  if (isAdmin && isProdEnv && sys?.email === 'console')
    alerts.push({ text: 'SMTP is not configured. Verification and reset emails are not being sent.', severity: 'critical' })

  // ---- Control center modules ------------------------------------------------
  const modules: Array<{
    label: string
    to: string
    icon: React.ElementType
    desc: string
    stat?: string
    roles?: Role[]
  }> = [
    {
      label: 'Content Tree',
      to: '/admin/content',
      icon: FolderTree,
      desc: 'Classes, subjects, chapters & exercises',
      stat: `${fmt(sumStatus(counts?.chapters))} chapters · ${fmt(sumStatus(counts?.exercises))} exercises`,
    },
    {
      label: 'Solution Editor',
      to: '/admin/editor',
      icon: FileEdit,
      desc: 'Write, review & publish solutions',
      stat: `${fmt(sumStatus(counts?.solutions))} solutions · ${fmt(counts?.solutions.in_review)} in review`,
    },
    {
      label: 'Question Bank',
      to: '/admin/questions',
      icon: HelpCircle,
      desc: 'Chapter quizzes & question of the day',
      stat: `${fmt(sumStatus(counts?.quizQuestions))} questions`,
    },
    {
      label: 'Media Library',
      to: '/admin/media',
      icon: ImageIcon,
      desc: 'Images, diagrams & alt text',
      stat: `${fmt(data.mediaCount)} files`,
    },
    {
      label: 'Bulk Import',
      to: '/admin/import',
      icon: UploadCloud,
      desc: 'Import content from CSV / JSON',
      roles: ['admin', 'superadmin'],
    },
    {
      label: 'Users & Roles',
      to: '/admin/users',
      icon: Users,
      desc: 'Roles, deactivation & session revocation',
      stat: `${fmt(data.totalUsers)} active users`,
      roles: ['admin', 'superadmin'],
    },
    {
      label: 'Site Settings',
      to: '/admin/settings',
      icon: Settings,
      desc: 'Signup popup, SEO & sitemaps',
      roles: ['admin', 'superadmin'],
    },
    {
      label: 'Banners',
      to: '/admin/banners',
      icon: Megaphone,
      desc: 'Site-wide announcement banners',
      stat: `${fmt(data.activeBanners)} live now`,
      roles: ['admin', 'superadmin'],
    },
    {
      label: 'Homepage & Exams',
      to: '/admin/homepage',
      icon: Sliders,
      desc: 'Homepage sections & exam countdowns',
      stat: `${fmt(data.upcomingExamDates)} upcoming exams`,
      roles: ['admin', 'superadmin'],
    },
    {
      label: 'Contact Messages',
      to: '/admin/messages',
      icon: Mail,
      desc: 'Inbox from the contact form',
      stat: `${fmt(data.unreadMessages)} new`,
      roles: ['admin', 'superadmin'],
    },
    {
      label: 'Subscribers',
      to: '/admin/subscribers',
      icon: UserCheck,
      desc: 'Newsletter list & CSV export',
      stat: `${fmt(data.totalSubscribers)} confirmed · ${fmt(data.pendingSubscribers)} pending`,
      roles: ['admin', 'superadmin'],
    },
    {
      label: 'Audit Logs',
      to: '/admin/audit-logs',
      icon: ScrollText,
      desc: 'Every admin action, who & when',
      roles: ['superadmin'],
    },
  ]
  const visibleModules = modules.filter((m) => !m.roles || m.roles.includes(role))

  const pipelineRows: Array<{ label: string; to: string; counts?: StatusMap }> = [
    { label: 'Solutions', to: '/admin/editor', counts: counts?.solutions },
    { label: 'Exercises', to: '/admin/content', counts: counts?.exercises },
    { label: 'Chapters', to: '/admin/content', counts: counts?.chapters },
    { label: 'Quiz questions', to: '/admin/questions', counts: counts?.quizQuestions },
  ]

  const topPages = (topRange === '7d' ? data.analytics?.topPages7d : data.analytics?.topPages30d) || []
  const topPagesMax = Math.max(1, ...topPages.map((p) => p.views))
  const byRole = data.users?.byRole || {}

  return (
    <div className="space-y-8">
      {/* ------------------------------------------------------------------ Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800 p-6 text-white shadow-lg md:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
                Role: {role}
              </span>
              <span className="text-xs text-indigo-100">
                Updated {dataUpdatedAt ? timeAgo(new Date(dataUpdatedAt).toISOString()) : '—'} · auto-refreshes every minute
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">
              Welcome back, {user?.name || 'Team Member'}!
            </h1>
            <p className="mt-1 max-w-xl text-sm text-indigo-100">
              Your control center for content, learners, site configuration and platform health.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/editor"
              className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 shadow-md hover:bg-indigo-50"
            >
              <Plus className="h-4 w-4" /> New Solution
            </Link>
            <Link
              to="/admin/questions"
              className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-white/20"
            >
              <HelpCircle className="h-4 w-4" /> Add Quiz Question
            </Link>
            <Link
              to="/admin/media"
              className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-white/20"
            >
              <ImageIcon className="h-4 w-4" /> Upload Media
            </Link>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------- Needs attention */}
      <section aria-label="Needs attention" className={card}>
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-slate-500" />
          <h2 className="font-bold text-slate-900 dark:text-white">Needs attention</h2>
        </div>
        {alerts.length === 0 ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> All clear. Nothing needs action right now.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {alerts.map((a) => {
              const content = (
                <>
                  <TriangleAlert
                    className={`h-4 w-4 shrink-0 ${a.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'}`}
                  />
                  <span className="sr-only">{a.severity === 'critical' ? 'Critical:' : 'Warning:'}</span>
                  <span className="flex-1">{a.text}</span>
                  {a.to && <ArrowRight className="h-3.5 w-3.5 shrink-0" />}
                </>
              )
              const cls = `flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm ${
                a.severity === 'critical'
                  ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
                  : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
              }`
              return (
                <li key={a.text}>
                  {a.to?.startsWith('#') ? (
                    <a href={a.to} className={`${cls} hover:underline`}>
                      {content}
                    </a>
                  ) : a.to ? (
                    <Link to={a.to} className={`${cls} hover:underline`}>
                      {content}
                    </Link>
                  ) : (
                    <div className={cls}>{content}</div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* ------------------------------------------------------------------- KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatTile
          label="Page views (7 days)"
          value={fmt(data.views7d)}
          icon={Eye}
          hint={<Trend current={data.views7d || 0} previous={data.viewsPrev7d || 0} />}
        />
        <StatTile
          label="Active users"
          value={fmt(data.totalUsers)}
          icon={Users}
          hint={`+${fmt(data.users?.new7d)} joined this week`}
          to={isAdmin ? '/admin/users' : undefined}
        />
        <StatTile
          label="Published solutions"
          value={fmt(data.totalSolutions)}
          icon={FileCheck2}
          hint={`${fmt(data.totalExercises)} exercises live`}
          to="/admin/editor"
        />
        <StatTile
          label="Published chapters"
          value={fmt(data.totalChapters)}
          icon={Layers}
          hint={`${fmt(data.totalQuizQuestions)} quiz questions live`}
          to="/admin/content"
        />
        <StatTile
          label="Subscribers"
          value={fmt(data.totalSubscribers)}
          icon={UserCheck}
          hint={`${fmt(data.pendingSubscribers)} awaiting confirmation`}
          to={isAdmin ? '/admin/subscribers' : undefined}
        />
        <StatTile
          label="All-time page views"
          value={fmt(data.totalViews)}
          icon={Globe}
          hint="Anonymous, cookie-free counts"
        />
      </div>

      {/* ----------------------------------------------------------------- Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MiniBarChart
          title="Page views"
          subtitle="Daily, last 14 days (IST)"
          data={data.viewsDaily || []}
          unit="views"
        />
        <MiniBarChart
          title="New sign-ups"
          subtitle="Daily, last 30 days (IST)"
          data={data.signupsDaily || []}
          unit="sign-ups"
        />
      </div>

      {/* ------------------------------------------------------ Control center */}
      <section aria-labelledby="control-center-heading">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 id="control-center-heading" className="text-lg font-bold text-slate-900 dark:text-white">
              Control center
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Every admin module in one place, with live counts.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleModules.map((m) => {
            const Icon = m.icon
            return (
              <Link
                key={m.to}
                to={m.to}
                className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{m.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                  </span>
                  <span className="block text-xs text-slate-600 dark:text-slate-400">{m.desc}</span>
                  {m.stat && (
                    <span className="mt-1.5 block text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                      {m.stat}
                    </span>
                  )}
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* ------------------------------------------------------ Content pipeline */}
      {counts && (
        <section className={card} aria-labelledby="pipeline-heading">
          <h2 id="pipeline-heading" className="font-bold text-slate-900 dark:text-white">
            Content pipeline
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Items in each publishing state (deleted items excluded).
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Type</th>
                  {STATUS_COLUMNS.map((c) => (
                    <th key={c.key} className="px-3 py-2 text-right font-semibold">
                      {c.label}
                    </th>
                  ))}
                  <th className="py-2 pl-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pipelineRows.map((row) => (
                  <tr key={row.label}>
                    <td className="py-2.5 pr-3">
                      <Link
                        to={row.to}
                        className="font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
                      >
                        {row.label}
                      </Link>
                    </td>
                    {STATUS_COLUMNS.map((c) => {
                      const v = row.counts?.[c.key] || 0
                      return (
                        <td
                          key={c.key}
                          className={`px-3 py-2.5 text-right tabular-nums ${
                            v === 0
                              ? 'text-slate-400 dark:text-slate-600'
                              : c.key === 'in_review'
                                ? 'font-bold text-amber-700 dark:text-amber-300'
                                : 'font-semibold text-slate-900 dark:text-white'
                          }`}
                        >
                          {fmt(v)}
                        </td>
                      )
                    })}
                    <td className="py-2.5 pl-3 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                      {fmt(sumStatus(row.counts))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ----------------------------------------- Review queue & scheduled */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section id="review-queue" className={card} aria-labelledby="review-heading">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-600" />
              <h2 id="review-heading" className="font-bold text-slate-900 dark:text-white">
                Waiting for review
              </h2>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {data.inReviewItems.length} pending
            </span>
          </div>
          {data.inReviewItems.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">Queue is clear!</p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                No solutions are awaiting review.
              </p>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {data.inReviewItems.map((item) => (
                <li key={item._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="truncate text-xs capitalize text-slate-600 dark:text-slate-400">
                      {item.context ? `${item.context.replace(/-/g, ' ')} · ` : ''}updated {timeAgo(item.updatedAt)}
                    </p>
                  </div>
                  <Link
                    to={`/admin/editor?solutionId=${item._id}`}
                    className="flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
                  >
                    Review <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={card} aria-labelledby="scheduled-heading">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <CalendarClock className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 id="scheduled-heading" className="font-bold text-slate-900 dark:text-white">
              Scheduled to publish
            </h2>
          </div>
          {!data.upcomingScheduled || data.upcomingScheduled.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-600 dark:text-slate-400">
              Nothing is scheduled. Set a future publish date in the editor to queue content.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {data.upcomingScheduled.map((item) => (
                <li key={`${item.type}-${item._id}`} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      <span className="mr-2 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {item.type}
                      </span>
                      {item.title}
                    </p>
                    {item.context && (
                      <p className="truncate text-xs capitalize text-slate-600 dark:text-slate-400">
                        {item.context.replace(/-/g, ' ')}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-right text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {new Date(item.publishedAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* ---------------------------------------------- Audience & system */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className={card} aria-labelledby="audience-heading">
          <h2 id="audience-heading" className="font-bold text-slate-900 dark:text-white">
            People
          </h2>
          <dl className="mt-3 divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {(
              [
                ['Students', byRole.student],
                ['Editors', byRole.editor],
                ['Admins', byRole.admin],
                ['Superadmins', byRole.superadmin],
                ['Unverified email', data.users?.unverified],
                ['Deactivated', data.users?.inactive],
              ] as Array<[string, number | undefined]>
            ).map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2">
                <dt className="text-slate-700 dark:text-slate-300">{label}</dt>
                <dd className="font-bold tabular-nums text-slate-900 dark:text-white">{fmt(value)}</dd>
              </div>
            ))}
          </dl>
          {isAdmin && (
            <Link
              to="/admin/users"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
            >
              Manage users & roles <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </section>

        <section className={`${card} lg:col-span-2`} aria-labelledby="system-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-slate-500" />
              <h2 id="system-heading" className="font-bold text-slate-900 dark:text-white">
                System health & controls
              </h2>
            </div>
            {sys && (
              <span className="text-[11px] text-slate-600 dark:text-slate-400">
                {sys.environment} · {sys.runtime} · Node {sys.nodeVersion} · up {formatUptime(sys.uptimeSeconds)}
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-x-8 md:grid-cols-2">
            {sys ? (
              <>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  <HealthRow
                    icon={Database}
                    label="Database"
                    value={sys.database === 'connected' ? 'Connected' : 'Offline'}
                    ok={sys.database === 'connected'}
                  />
                  <HealthRow
                    icon={Timer}
                    label="Scheduled publishing"
                    value={
                      sys.scheduler === 'running' ? 'Running' : sys.scheduler === 'on-demand' ? 'On demand' : 'Not running'
                    }
                    ok={sys.scheduler !== 'disabled'}
                    note={
                      sys.scheduler === 'running'
                        ? 'Checks every minute'
                        : sys.scheduler === 'on-demand'
                          ? 'Publishes on site traffic, plus a daily cron'
                          : 'No scheduler on this runtime'
                    }
                  />
                  <HealthRow
                    icon={HardDrive}
                    label="Media storage"
                    value={sys.storage === 'cloudinary' ? 'Cloudinary' : 'Local disk'}
                    ok={sys.storage === 'cloudinary' || !isProdEnv}
                  />
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  <HealthRow
                    icon={MailCheck}
                    label="Transactional email"
                    value={sys.email === 'smtp' ? 'SMTP' : 'Console only'}
                    ok={sys.email === 'smtp' || !isProdEnv}
                    note={sys.email === 'smtp' ? undefined : 'Emails are logged, not sent'}
                  />
                  <HealthRow
                    icon={Server}
                    label="API cache version"
                    value={`v${sys.cacheVersion}`}
                    ok
                    note="Bumps whenever content changes"
                  />
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-400">System details unavailable.</p>
            )}
          </div>

          {isAdmin && (
            <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">Quick controls</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={actionBusy !== null}
                  onClick={() =>
                    void runAction('cache', async () => {
                      const res = await fetchApi<{ message: string }>('/api/admin/cache/clear', { method: 'POST' })
                      return res.message || 'Cache cleared'
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {actionBusy === 'cache' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eraser className="h-4 w-4" />}
                  Clear page & API cache
                </button>
                <button
                  type="button"
                  disabled={actionBusy !== null}
                  onClick={() =>
                    void runAction('sitemap', async () => {
                      const res = await fetchApi<{ message: string }>('/api/admin/sitemap/regenerate', {
                        method: 'POST',
                      })
                      return res.message || 'Sitemaps regenerated'
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {actionBusy === 'sitemap' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
                  Regenerate sitemaps
                </button>
                <button
                  type="button"
                  disabled={actionBusy !== null}
                  onClick={() =>
                    void runAction('scheduler', async () => {
                      const res = await fetchApi<{ message: string }>('/api/admin/scheduler/run', { method: 'POST' })
                      return res.message || 'Scheduled publishing ran'
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {actionBusy === 'scheduler' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Timer className="h-4 w-4" />}
                  Publish due items now
                </button>
                <a
                  href="/api/admin/subscribers/export"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-4 w-4" /> Export subscribers (CSV)
                </a>
                <a
                  href="/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Eye className="h-4 w-4" /> View live site
                </a>
              </div>
              {notice && (
                <p
                  role="status"
                  className={`mt-3 flex items-center gap-2 text-xs font-semibold ${
                    notice.kind === 'ok' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {notice.kind === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <TriangleAlert className="h-4 w-4" />}
                  {notice.text}
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* ------------------------------------------------------------ Analytics */}
      {data.analytics && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className={`${card} lg:col-span-2`} aria-labelledby="top-pages-heading">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="top-pages-heading" className="font-bold text-slate-900 dark:text-white">
                  Top pages
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">Anonymous view counts</p>
              </div>
              <div role="group" aria-label="Time range" className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700">
                {(['7d', '30d'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={topRange === r}
                    onClick={() => setTopRange(r)}
                    className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                      topRange === r
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {r === '7d' ? '7 days' : '30 days'}
                  </button>
                ))}
              </div>
            </div>
            {topPages.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-600 dark:text-slate-400">No page views logged yet.</p>
            ) : (
              <ol className="mt-4 space-y-2.5">
                {topPages.map((p) => (
                  <li key={p.path} className="text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <a
                        href={p.path}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate font-medium text-slate-800 hover:underline dark:text-slate-200"
                      >
                        {p.path}
                      </a>
                      <span className="shrink-0 font-bold tabular-nums text-slate-900 dark:text-white">
                        {fmt(p.views)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                      <div
                        className="h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400"
                        style={{ width: `${(p.views / topPagesMax) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className={card} aria-labelledby="top-classes-heading">
            <h2 id="top-classes-heading" className="font-bold text-slate-900 dark:text-white">
              Top classes & subjects (30d)
            </h2>
            {data.analytics.topClasses.length === 0 && data.analytics.topSubjects.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-600 dark:text-slate-400">No trends yet.</p>
            ) : (
              <dl className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {data.analytics.topClasses.map((c) => (
                  <div key={`c-${c.classSlug}`} className="flex justify-between py-2">
                    <dt className="font-semibold capitalize text-slate-700 dark:text-slate-300">
                      {c.classSlug.replace(/-/g, ' ')}
                    </dt>
                    <dd className="font-bold tabular-nums text-slate-900 dark:text-white">{fmt(c.views)}</dd>
                  </div>
                ))}
                {data.analytics.topSubjects.map((s) => (
                  <div key={`s-${s.subjectSlug}`} className="flex justify-between py-2">
                    <dt className="capitalize text-slate-700 dark:text-slate-300">
                      Subject: {s.subjectSlug.replace(/-/g, ' ')}
                    </dt>
                    <dd className="font-bold tabular-nums text-slate-900 dark:text-white">{fmt(s.views)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className={`${card} lg:col-span-3`} aria-labelledby="vitals-heading">
            <h2 id="vitals-heading" className="font-bold text-slate-900 dark:text-white">
              Core Web Vitals (7-day average)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Share of real visits rated “good” per metric and page type.
            </p>
            {data.analytics.webVitals.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-600 dark:text-slate-400">Collecting anonymous vitals…</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {data.analytics.webVitals.map((v) => {
                  const ok = v.goodPct >= 75
                  return (
                    <div
                      key={`${v.pageType}-${v.metric}`}
                      className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">
                        {v.pageType} · {v.metric}
                      </span>
                      <span className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                        {v.metric === 'CLS' ? v.avg : `${Math.round(v.avg)}ms`}
                        <span
                          className={`inline-flex items-center gap-0.5 rounded px-1 text-[10px] ${
                            ok
                              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                          }`}
                        >
                          {ok ? <CheckCircle2 className="h-2.5 w-2.5" /> : <TriangleAlert className="h-2.5 w-2.5" />}
                          {v.goodPct}% good
                        </span>
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ------------------------------------------------------- Recent activity */}
      <section className={card} aria-labelledby="activity-heading">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <h2 id="activity-heading" className="font-bold text-slate-900 dark:text-white">
            Recent admin activity
          </h2>
          {role === 'superadmin' && (
            <Link
              to="/admin/audit-logs"
              className="text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
            >
              Full audit log
            </Link>
          )}
        </div>
        {data.recentActivity.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-600 dark:text-slate-400">No recent activity recorded.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {data.recentActivity.map((act) => (
              <li key={act._id} className="flex items-start justify-between gap-3 py-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white">{act.summary}</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {act.actor?.name || act.actor?.email || 'System'}
                    {act.actor?.role ? ` (${act.actor.role})` : ''} · {act.action}
                  </p>
                </div>
                <time
                  dateTime={act.timestamp}
                  title={new Date(act.timestamp).toLocaleString('en-IN')}
                  className="shrink-0 text-[11px] text-slate-600 dark:text-slate-400"
                >
                  {timeAgo(act.timestamp)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
