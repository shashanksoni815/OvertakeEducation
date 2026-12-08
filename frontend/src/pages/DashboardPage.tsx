import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  History,
  Lightbulb,
  Lock,
  Mail,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { SEO } from '@/components/SEO'
import { SkeletonBox } from '@/components/SkeletonLoader'
import { ExamCountdownSection } from '@/components/home/ExamCountdownSection'
import { PwaInstallButton } from '@/components/pwa/PwaInstallAndUpdate'
import { QuestionOfTheDayCard } from '@/components/quiz/QuestionOfTheDayCard'
import { BOARDS, ORDERED_CLASS_LEVELS } from '@/data/curriculum'
import { fetchApi } from '@/lib/api'
import { useFeedbackStore } from '@/store/feedbackStore'
import {
  useClearRecentViews,
  useDashboard,
  useToggleBookmark,
  useUpdateProfile,
} from '@/hooks/useUserData'
import { cn } from '@/lib/cn'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'

function BadgeIcon({ icon }: { icon: string }) {
  switch (icon) {
    case 'flame':
      return <Flame className="h-5 w-5" />
    case 'trophy':
      return <Trophy className="h-5 w-5" />
    case 'compass':
      return <Compass className="h-5 w-5" />
    case 'lightbulb':
    case 'brain':
      return <Lightbulb className="h-5 w-5" />
    case 'bookmark':
      return <Bookmark className="h-5 w-5" />
    case 'sparkles':
      return <Sparkles className="h-5 w-5" />
    default:
      return <Award className="h-5 w-5" />
  }
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { user, isAuthenticated, isLoading: authLoading, openAuthModal, logout } = useAuthStore()
  const pushToast = useFeedbackStore((s) => s.pushToast)
  const setSelectedBoard = useUiStore((s) => s.setSelectedBoard)
  const setSelectedClass = useUiStore((s) => s.setSelectedClass)

  const { data: dashboard, isLoading } = useDashboard()
  const toggleBookmark = useToggleBookmark()
  const clearHistory = useClearRecentViews()
  const updateProfile = useUpdateProfile()

  const [displayName, setDisplayName] = useState('')
  const [board, setBoard] = useState<'cbse' | 'mp-board'>('cbse')
  const [classLevel, setClassLevel] = useState<number>(10)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [exportingData, setExportingData] = useState(false)
  const [resendingVerify, setResendingVerify] = useState(false)

  useEffect(() => {
    if (dashboard?.profile) {
      setDisplayName(dashboard.profile.name)
      setBoard(dashboard.profile.preferredBoard)
      setClassLevel(dashboard.profile.preferredClass)
    } else if (user) {
      setDisplayName(user.name)
      if (user.preferredBoard) setBoard(user.preferredBoard)
      if (user.preferredClass) setClassLevel(user.preferredClass)
    }
  }, [dashboard?.profile, user])

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!displayName.trim()) return
    await updateProfile.mutateAsync({
      name: displayName.trim(),
      preferredBoard: board,
      preferredClass: classLevel,
    })
    setSelectedBoard(board)
    if (classLevel >= 6 && classLevel <= 12) {
      setSelectedClass(classLevel as 6 | 7 | 8 | 9 | 10 | 11 | 12)
    }
  }

  if (authLoading || (isAuthenticated && isLoading)) {
    return (
      <>
        <SEO
          title="My Study Dashboard"
          description="Private student study dashboard for Overtake Education."
          canonicalPath="/dashboard"
          noindex
        />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
          <SkeletonBox className="h-24 rounded-3xl" />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <SkeletonBox className="h-48 rounded-3xl" />
            <SkeletonBox className="h-48 rounded-3xl" />
            <SkeletonBox className="h-48 rounded-3xl" />
          </div>
        </div>
      </>
    )
  }

  if (!isAuthenticated) {
    return (
      <>
        <SEO
          title="My Study Dashboard"
          description="Sign in to view your study streak, progress, bookmarks, and badges."
          canonicalPath="/dashboard"
          noindex
        />
        <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
          <div className="card-surface rounded-3xl p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary">
              <BookOpen className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink">
              Sign in to open your study dashboard
            </h1>
            <p className="mt-2 text-sm text-muted">
              Track completed NCERT exercises, keep private study streaks, save bookmarks, and download free PDFs.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="min-h-[44px] rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-white hover:bg-primary-dark"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('register')}
                className="min-h-[44px] rounded-xl bg-[#FF8A00] px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#e67c00]"
              >
                Create Free Account
              </button>
            </div>
          </div>
        </div>
      </>
    )
  }

  if (!dashboard) return null

  const { profile, streak, stats, progressSummary, recommendedNext, recentViews, bookmarks, badges } =
    dashboard

  return (
    <>
      <SEO
        title="My Study Dashboard"
        description="Your private Overtake Education study progress, streak, bookmarks, and badges."
        canonicalPath="/dashboard"
        noindex
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Greeting + Quick Summary */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Private Student Workspace
            </p>
            <h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
              Welcome back, {profile.name}
            </h1>
            <p className="mt-1 text-sm text-muted">
              Class {profile.preferredClass} • {profile.preferredBoard === 'mp-board' ? 'MP Board' : 'CBSE'} •{' '}
              {stats.exercisesCompleted} exercises completed • {stats.badgesEarned}/{stats.totalBadges} badges
            </p>
          </div>
          <Link
            to={`/ncert-solutions/class-${profile.preferredClass}`}
            className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-primary-dark"
          >
            <span>Browse Class {profile.preferredClass}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </header>

        {/* Top Row: Streak Card + Recommended Next */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="card-surface rounded-3xl p-6 lg:col-span-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/15 text-[#FF8A00]">
                  <Flame className="h-6 w-6" />
                </span>
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-ink">
                    {streak.count > 0 ? `${streak.count}-Day Study Streak` : 'Start a new streak today'}
                  </h2>
                  <p className="text-xs text-muted">{streak.message}</p>
                </div>
              </div>
              <span className="rounded-xl bg-surface-alt px-3 py-1 text-xs font-bold text-ink">
                Best: {streak.longestStreak}d
              </span>
            </div>

            <div className="mt-5 grid grid-cols-7 gap-2" aria-label="Last 7 days activity">
              {streak.sevenDayStrip.map((day) => (
                <div
                  key={day.dateKey}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-xl border py-2 text-center',
                    day.active
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'border-line bg-surface-alt/50 text-muted',
                  )}
                >
                  <span className="text-[10px] font-bold uppercase">{day.label}</span>
                  <span className="mt-1">
                    {day.active ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <span className="inline-block h-2.5 w-2.5 rounded-full bg-border" />
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="card-surface flex flex-col justify-between rounded-3xl p-6 lg:col-span-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Recommended Next
              </p>
              {recommendedNext ? (
                <>
                  <h2 className="mt-1 font-heading text-xl font-extrabold text-ink">
                    {recommendedNext.title}
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    {recommendedNext.classSlug.replace('class-', 'Class ')} •{' '}
                    {recommendedNext.subjectName} • {recommendedNext.chapterTitle}
                  </p>
                  <p className="mt-3 inline-block rounded-lg bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary">
                    {recommendedNext.reason}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted">
                  Explore any chapter from NCERT Solutions to begin tracking your progress.
                </p>
              )}
            </div>

            {recommendedNext && (
              <Link
                to={recommendedNext.url}
                className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#FF8A00] px-5 py-2.5 text-sm font-bold text-slate-950 shadow-xs hover:bg-[#e67c00]"
              >
                <span>Open Exercise</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>

        {/* Question of the Day & Exam Countdown */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <QuestionOfTheDayCard classSlug={`class-${profile.preferredClass}`} compact />
          </div>
          <div className="lg:col-span-5">
            <ExamCountdownSection
              classLevel={profile.preferredClass}
              board={profile.preferredBoard}
              compact
            />
          </div>
        </div>

        {/* Progress by Subject */}
        <section className="card-surface rounded-3xl p-6">
          <h2 className="font-heading text-lg font-extrabold text-ink">
            Progress by Subject
          </h2>
          {progressSummary.subjects.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              Mark an exercise as completed to see your subject-by-subject progress bars.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {progressSummary.subjects.map((sub) => (
                <Link
                  key={sub.subjectId}
                  to={`/ncert-solutions/${sub.classSlug}/${sub.subjectSlug}`}
                  className="rounded-2xl border border-line bg-surface-alt/40 p-4 transition-colors hover:border-primary/40"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-ink">
                      {sub.classSlug.replace('class-', 'Class ')} • {sub.subjectName}
                    </span>
                    <span className="text-primary">{sub.percentage}%</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${sub.percentage}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted">
                    {sub.completedCount} of {sub.totalCount} published exercises completed
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Continue / Recently Viewed & Bookmarks */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="card-surface rounded-3xl p-6 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-primary" />
                <h2 className="font-heading text-lg font-extrabold text-ink">
                  Recently Viewed
                </h2>
              </div>
              {recentViews.length > 0 && (
                <button
                  type="button"
                  disabled={clearHistory.isPending}
                  onClick={() => clearHistory.mutate()}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-rose-600 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear history</span>
                </button>
              )}
            </div>

            {recentViews.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                No recent chapters or exercises yet. Open any exercise and it will appear here.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {recentViews.slice(0, 8).map((item, idx) => {
                  const href =
                    item.targetType === 'exercise' && item.exerciseSlug
                      ? `/ncert-solutions/${item.classSlug}/${item.subjectSlug}/${item.chapterSlug}/${item.exerciseSlug}`
                      : `/ncert-solutions/${item.classSlug}/${item.subjectSlug}/${item.chapterSlug}`
                  return (
                    <li key={item._id || idx}>
                      <Link
                        to={href}
                        className="flex min-h-[44px] items-center justify-between rounded-xl border border-line bg-surface-alt/30 px-3.5 py-2 text-sm hover:border-primary/40"
                      >
                        <span className="truncate font-semibold text-ink">{item.title}</span>
                        <span className="ml-2 shrink-0 text-[11px] text-muted">
                          {item.classSlug.replace('class-', 'Cl ')} • {item.subjectSlug}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="card-surface rounded-3xl p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-amber-500" />
              <h2 className="font-heading text-lg font-extrabold text-ink">Saved Bookmarks</h2>
            </div>

            {bookmarks.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                Save any tricky NCERT question with the Bookmark button while studying.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {bookmarks.map((bm) => {
                  const href = bm.exerciseSlug
                    ? `/ncert-solutions/${bm.classSlug}/${bm.subjectSlug}/${bm.chapterSlug}/${bm.exerciseSlug}`
                    : `/ncert-solutions/${bm.classSlug}/${bm.subjectSlug}/${bm.chapterSlug}`
                  return (
                    <li
                      key={bm._id}
                      className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-line bg-surface-alt/30 px-3.5 py-2"
                    >
                      <Link to={href} className="min-w-0 flex-1 truncate text-sm font-semibold text-ink hover:text-primary">
                        {bm.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          toggleBookmark.mutate({
                            bookmarkId: bm._id,
                            targetType: bm.targetType,
                            chapterId: bm.chapterId,
                            exerciseId: bm.exerciseId,
                            solutionId: bm.solutionId,
                            isBookmarked: true,
                          })
                        }
                        aria-label={`Remove bookmark ${bm.title}`}
                        className="min-h-[44px] shrink-0 rounded-lg px-2 text-xs font-bold text-rose-600 hover:bg-rose-500/10"
                      >
                        Remove
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Private Badges */}
        <section className="card-surface rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-ink">
                Your Milestones &amp; Badges
              </h2>
              <p className="text-xs text-muted">
                Private to your account — earned by completing exercises, quizzes, and Questions of the Day.
              </p>
            </div>
            <span className="rounded-xl bg-primary-light px-3 py-1 text-xs font-bold text-primary">
              {stats.badgesEarned} / {stats.totalBadges} unlocked
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {badges.map((badge) => (
              <div
                key={badge.key}
                className={cn(
                  'flex items-start gap-3 rounded-2xl border p-4',
                  badge.earned
                    ? 'border-primary/30 bg-primary-light/30'
                    : 'border-line bg-surface-alt/50',
                )}
              >
                <div
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                    badge.earned
                      ? 'bg-primary text-white'
                      : 'bg-surface text-muted border border-line',
                  )}
                >
                  {badge.earned ? <BadgeIcon icon={badge.icon} /> : <Lock className="h-4 w-4" />}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">{badge.name}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {badge.earned ? badge.description : `Goal: ${badge.criteria}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Profile Preferences */}
        <section className="card-surface rounded-3xl p-6">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-primary" />
            <h2 className="font-heading text-lg font-extrabold text-ink">
              Study Preferences
            </h2>
          </div>

          <form onSubmit={handleProfileSave} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="pref-name" className="block text-xs font-bold text-ink">
                Display Name
              </label>
              <input
                id="pref-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="pref-board" className="block text-xs font-bold text-ink">
                Board
              </label>
              <select
                id="pref-board"
                value={board}
                onChange={(e) => setBoard(e.target.value as 'cbse' | 'mp-board')}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
              >
                {BOARDS.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.shortName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pref-class" className="block text-xs font-bold text-ink">
                Class
              </label>
              <select
                id="pref-class"
                value={classLevel}
                onChange={(e) => setClassLevel(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
              >
                {ORDERED_CLASS_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    Class {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <button
                type="submit"
                disabled={updateProfile.isPending}
                className="min-h-[44px] rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-primary-dark disabled:opacity-50"
              >
                {updateProfile.isPending ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        </section>

        {/* Privacy, Data & Account Controls */}
        <section className="card-surface rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <h2 className="font-heading text-lg font-extrabold text-ink">
                Privacy, Data &amp; Account
              </h2>
            </div>
            <PwaInstallButton />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-line bg-surface-alt/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-ink">
                <Mail className="h-4 w-4 text-primary" />
                <span>
                  Email Status:{' '}
                  {user?.isEmailVerified ? (
                    <span className="text-emerald-800 dark:text-emerald-300">Verified</span>
                  ) : (
                    <span className="text-amber-800 dark:text-amber-300">Unverified</span>
                  )}
                </span>
              </div>
              {!user?.isEmailVerified && user?.email && (
                <button
                  type="button"
                  disabled={resendingVerify}
                  onClick={async () => {
                    setResendingVerify(true)
                    try {
                      await fetchApi('/api/auth/resend-verification', {
                        method: 'POST',
                        body: JSON.stringify({ email: user.email }),
                      })
                      pushToast({
                        kind: 'info',
                        title: 'Verification email sent',
                        subtitle: 'Check your inbox for the confirmation link.',
                      })
                    } finally {
                      setResendingVerify(false)
                    }
                  }}
                  className="min-h-[44px] rounded-xl border border-line bg-surface px-4 py-2 text-xs font-bold text-ink hover:border-primary/40"
                >
                  {resendingVerify ? 'Sending...' : 'Resend verification email'}
                </button>
              )}
              <p className="text-xs text-muted">
                You control your data. Download a machine-readable JSON export of your profile, consent log, progress, bookmarks, and badges anytime.
              </p>
              <button
                type="button"
                disabled={exportingData}
                onClick={async () => {
                  setExportingData(true)
                  try {
                    const res = await fetch('/api/me/export', { credentials: 'include' })
                    if (!res.ok) throw new Error('Unable to export data')
                    const blob = await res.blob()
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = 'overtake-my-data.json'
                    document.body.appendChild(a)
                    a.click()
                    a.remove()
                    URL.revokeObjectURL(url)
                  } finally {
                    setExportingData(false)
                  }
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-bold text-ink hover:border-primary/40"
              >
                <Download className="h-3.5 w-3.5 text-primary" />
                <span>{exportingData ? 'Preparing JSON...' : 'Download My Data'}</span>
              </button>
            </div>

            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 space-y-3">
              <p className="text-xs font-bold text-rose-700 dark:text-rose-400">
                Delete Account &amp; Personal Data
              </p>
              <p className="text-xs text-muted">
                Permanently deletes your account, progress, bookmarks, badges, recent history, and quiz attempts. You can still read NCERT solutions anytime without logging in.
              </p>
              {!deleteOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteOpen(true)
                    setDeleteError(null)
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-500/30 bg-surface px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete My Account</span>
                </button>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    setDeletingAccount(true)
                    setDeleteError(null)
                    try {
                      await fetchApi('/api/me/account', {
                        method: 'DELETE',
                        body: JSON.stringify({ password: deletePassword }),
                      })
                      await logout()
                      navigate('/')
                    } catch (err) {
                      setDeleteError(
                        err instanceof Error ? err.message : 'Unable to delete account.',
                      )
                    } finally {
                      setDeletingAccount(false)
                    }
                  }}
                  className="space-y-2.5"
                >
                  {deleteError && (
                    <p className="text-xs font-semibold text-rose-600">{deleteError}</p>
                  )}
                  <input
                    type="password"
                    required
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Re-enter your password to confirm"
                    className="min-h-[44px] w-full rounded-xl border border-rose-500/30 bg-surface px-3 text-xs text-ink"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={deletingAccount}
                      className="min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      {deletingAccount ? 'Deleting...' : 'Confirm Permanent Deletion'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteOpen(false)}
                      className="min-h-[44px] rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
export default DashboardPage
