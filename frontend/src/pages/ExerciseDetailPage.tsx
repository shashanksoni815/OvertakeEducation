import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Printer,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Download,
  ExternalLink,
  List,
  Loader2,
  Play,
} from 'lucide-react'
import { Breadcrumbs, type BreadcrumbItem } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { SolutionCard } from '@/components/content/SolutionCard'
import { SkeletonBox } from '@/components/SkeletonLoader'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { useExerciseDetail, isNotFoundPayload } from '@/hooks/useContent'
import { useProgress, useRecordRecentView, useToggleProgress } from '@/hooks/useUserData'
import { recordLocalRecentView } from '@/lib/recentViewsLocal'
import { useAuthStore } from '@/store/authStore'
import { useFeedbackStore } from '@/store/feedbackStore'
import { cn } from '@/lib/cn'
import {
  SEO_TEMPLATES,
  buildArticleSchema,
  buildBreadcrumbListSchema,
  getSiteUrl,
  resolveCanonicalUrl,
} from '@/lib/seo'

export function ExerciseDetailPage() {
  const { classSlug, subjectSlug, chapterSlug, exerciseSlug } = useParams<{
    classSlug: string
    subjectSlug: string
    chapterSlug: string
    exerciseSlug: string
  }>()

  const { data, isLoading, error } = useExerciseDetail(
    classSlug || '',
    subjectSlug || '',
    chapterSlug || '',
    exerciseSlug || '',
  )

  const { data: progressRecords } = useProgress()
  const toggleProgress = useToggleProgress()
  const recordRecentView = useRecordRecentView()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const openAuthModal = useAuthStore((s) => s.openAuthModal)
  const pushToast = useFeedbackStore((s) => s.pushToast)
  const [mounted, setMounted] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || !data || isNotFoundPayload(data)) return
    const item = {
      targetType: 'exercise' as const,
      classSlug: data.class.slug,
      subjectSlug: data.subject.slug,
      chapterSlug: data.chapter.slug,
      exerciseSlug: data.exercise.slug,
      title: `${data.exercise.title} — ${data.chapter.title}`,
    }
    if (isAuthenticated) {
      recordRecentView.mutate(item)
    } else {
      recordLocalRecentView(item)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, data && !isNotFoundPayload(data) ? data.exercise._id : null, isAuthenticated])

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <SkeletonBox className="h-8 w-60 mb-6" />
        <SkeletonBox className="h-12 w-96 mb-4" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-4">
            <SkeletonBox className="h-64 rounded-3xl" />
          </div>
          <div className="lg:col-span-8 space-y-6">
            <SkeletonBox className="h-96 rounded-3xl" />
            <SkeletonBox className="h-96 rounded-3xl" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !data || isNotFoundPayload(data)) {
    const isGone = isNotFoundPayload(data) && data.status === 410
    return <NotFoundPage gone={isGone} />
  }

  const {
    class: classInfo,
    subject,
    chapter,
    exercise,
    chapterExercises,
    solutions,
    prevExercise,
    nextExercise,
    relatedChapters,
  } = data

  const isCompleted = Boolean(
    progressRecords?.some(
      (p) => p.exerciseId === exercise._id && p.completed,
    ),
  )

  const handleToggleComplete = () => {
    toggleProgress.mutate({
      exerciseId: exercise._id,
      subjectId: subject.slug,
      status: isCompleted ? 'unmark' : 'completed',
    })
  }

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print()
    }
  }

  const handleDownloadPdf = async () => {
    if (!isAuthenticated) {
      openAuthModal('register')
      return
    }
    if (downloadingPdf) return
    setDownloadingPdf(true)
    try {
      const response = await fetch(`/api/me/exercises/${exercise._id}/pdf`, {
        method: 'GET',
        credentials: 'include',
      })
      const contentType = response.headers.get('content-type') || ''
      if (response.ok && contentType.includes('application/pdf')) {
        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${classInfo.slug}-${subject.slug}-${exercise.slug}.pdf`
        document.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(url)
        return
      }
      // Fallback to browser print stylesheet when PDF_ENGINE=print or Chromium unavailable
      handlePrint()
    } catch (err) {
      pushToast({
        kind: 'info',
        title: 'Opening browser print view',
        subtitle: err instanceof Error ? err.message : 'Save as PDF using your browser print dialog.',
      })
      handlePrint()
    } finally {
      setDownloadingPdf(false)
    }
  }

  const siteUrl = getSiteUrl()
  const canonicalPath = `/ncert-solutions/${classInfo.slug}/${subject.slug}/${chapter.slug}/${exercise.slug}`
  const canonicalUrl = resolveCanonicalUrl(canonicalPath, exercise.canonicalOverride, siteUrl)
  const h1Headline = `${exercise.title}: ${chapter.title} Solutions`
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Home', href: '/' },
    { label: 'NCERT Solutions', href: '/ncert-solutions' },
    { label: classInfo.label, href: `/ncert-solutions/${classInfo.slug}` },
    {
      label: subject.name,
      href: `/ncert-solutions/${classInfo.slug}/${subject.slug}`,
    },
    {
      label: `Ch ${chapter.chapterNumber}`,
      href: `/ncert-solutions/${classInfo.slug}/${subject.slug}/${chapter.slug}`,
    },
    { label: exercise.title },
  ]
  const { title, description } = SEO_TEMPLATES.exercisePage(
    classInfo.level,
    subject.name,
    chapter.chapterNumber,
    chapter.title,
    exercise.title,
    exercise.seoTitle,
    exercise.seoDescription,
  )
  const schemas = [
    buildBreadcrumbListSchema(breadcrumbItems, canonicalPath, siteUrl),
    buildArticleSchema({
      headline: h1Headline,
      description,
      image: exercise.ogImage,
      datePublished: exercise.publishedAt,
      dateModified: exercise.contentUpdatedAt || exercise.updatedAt || exercise.publishedAt,
      url: canonicalUrl,
      siteUrl,
    }),
  ]

  return (
    <>
      <SEO
        title={title}
        description={description}
        canonicalPath={canonicalPath}
        canonicalOverride={exercise.canonicalOverride}
        ogImage={exercise.ogImage}
        ogType="article"
        noindex={Boolean(exercise.noindex)}
        jsonLd={schemas}
      />

      {/* Breadcrumb Bar */}
      <div className="border-b border-line bg-surface-alt/40 py-3 print:hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      {/* Print-only Header */}
      <div className="hidden print:block p-4 border-b border-gray-400 mb-6">
        <div className="flex justify-between items-center">
          <p className="text-xl font-bold">Overtake Education - Free Learning</p>
          <span className="text-sm">www.overtakeeducation.com</span>
        </div>
        <p className="text-xs text-gray-600 mt-1">
          {classInfo.label} • {subject.name} • Chapter {chapter.chapterNumber}: {chapter.title} • {exercise.title}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Sidebar (Desktop Table of Contents & Exercises) */}
          <aside className="lg:col-span-4 space-y-6 print:hidden">
            {/* Exercise Switcher Box */}
            <div className="card-surface rounded-3xl p-5 sticky top-20">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  Chapter Exercises
                </span>
                <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  Ch {chapter.chapterNumber}
                </span>
              </div>

              <div className="mt-3 space-y-1.5">
                {chapterExercises.map((ex) => (
                  <Link
                    key={ex.slug}
                    to={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${chapter.slug}/${ex.slug}`}
                    className={cn(
                      'flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-colors',
                      ex.slug === exercise.slug
                        ? 'bg-primary text-white shadow-xs'
                        : 'text-ink hover:bg-surface-alt',
                    )}
                  >
                    <span>{ex.title}</span>
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 text-[10px]',
                        ex.slug === exercise.slug
                          ? 'bg-slate-950/35 text-white'
                          : 'bg-surface-alt text-muted',
                      )}
                    >
                      {ex.exerciseNumber}
                    </span>
                  </Link>
                ))}
              </div>

              {/* Questions Index */}
              {solutions.length > 0 && (
                <div className="mt-5 border-t border-line pt-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted mb-2.5">
                    <List className="h-3.5 w-3.5" />
                    <span>Questions in this Exercise</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {solutions.map((sol) => (
                      <a
                        key={sol._id}
                        href={`#solution-${sol.slug || sol.questionNumber}`}
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface text-xs font-bold text-ink transition-colors hover:border-primary hover:bg-primary-light hover:text-primary"
                      >
                        Q{sol.questionNumber}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-6 border-t border-line pt-4 space-y-2">
                <button
                  type="button"
                  onClick={handleToggleComplete}
                  disabled={toggleProgress.isPending}
                  className={cn(
                    'flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all shadow-xs',
                    isCompleted
                      ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'border border-line bg-surface hover:bg-surface-alt text-ink',
                  )}
                >
                  <CheckCircle className={cn('h-4 w-4', isCompleted && 'text-emerald-500')} />
                  <span>{isCompleted ? 'Marked Completed' : 'Mark as Completed'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-primary-dark disabled:opacity-60"
                >
                  {downloadingPdf ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>{isAuthenticated ? 'Download Free PDF' : 'Free PDF (Sign In)'}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-alt/70 py-2.5 text-xs font-bold text-ink hover:bg-surface-alt transition-colors"
                >
                  <Printer className="h-4 w-4 text-muted" />
                  <span>Print Solutions</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Main Solutions Content Column */}
          <main className="lg:col-span-8">
            {/* Header info */}
            <div className="card-surface rounded-3xl p-6 sm:p-7 mb-6 print:border-none print:shadow-none print:p-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-bold text-primary">
                    {classInfo.label} • {subject.name}
                  </span>
                  <span className="text-xs font-semibold text-muted">
                    Chapter {chapter.chapterNumber}
                  </span>
                </div>

                <div className="flex items-center gap-2 print:hidden">
                  <span className="text-xs font-semibold text-muted">
                    {solutions.length} {solutions.length === 1 ? 'Solution' : 'Solutions'}
                  </span>
                </div>
              </div>

              <h1 className="mt-4 text-2xl sm:text-3xl font-black text-ink">
                {exercise.title}: {chapter.title} Solutions
              </h1>
              {exercise.description && (
                <p className="mt-2 text-xs sm:text-sm text-muted">
                  {exercise.description}
                </p>
              )}

              {(exercise as any).lectureVideo?.youtubeId && (
                <div className="mt-6 rounded-2xl border border-line bg-surface-alt/40 p-4 sm:p-5 print:hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-2">
                      <Play className="h-4 w-4 text-rose-500 fill-rose-500" />
                      <span>{(exercise as any).lectureVideo.title || `${exercise.title} Video Walkthrough`}</span>
                    </h2>
                    <a
                      href={`https://www.youtube.com/watch?v=${(exercise as any).lectureVideo.youtubeId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      Watch on YouTube <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="aspect-video w-full max-w-2xl overflow-hidden rounded-xl bg-black">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${(exercise as any).lectureVideo.youtubeId}`}
                      title={(exercise as any).lectureVideo.title || exercise.title}
                      className="h-full w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Solutions List */}
            {solutions.length === 0 ? (
              <div className="card-surface rounded-3xl p-10 text-center">
                <BookOpen className="mx-auto h-10 w-10 text-muted/40" />
                <h3 className="mt-3 text-base font-bold text-ink">
                  No solutions found for this exercise yet.
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Our teachers are actively authoring these step-by-step solutions. Check back shortly!
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {solutions.map((sol, index) => (
                  <SolutionCard
                    key={sol._id}
                    solution={sol}
                    exerciseId={exercise._id}
                    chapterId={(chapter as { _id?: string })._id || chapter.slug}
                    subjectId={subject.slug}
                    classSlug={classInfo.slug}
                    subjectSlug={subject.slug}
                    chapterSlug={chapter.slug}
                    exerciseSlug={exercise.slug}
                    exerciseTitle={exercise.title}
                    index={index}
                  />
                ))}
              </div>
            )}

            {/* Prev / Next Exercise Navigation */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 print:hidden">
              {prevExercise ? (
                <Link
                  to={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${chapter.slug}/${prevExercise.slug}`}
                  className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-ink transition-colors hover:border-primary/50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Previous: {prevExercise.title}</span>
                </Link>
              ) : <div />}

              {nextExercise ? (
                <Link
                  to={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${chapter.slug}/${nextExercise.slug}`}
                  className="flex items-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
                >
                  <span>Next: {nextExercise.title}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : <div />}
            </div>

            {/* Related Chapters in Subject */}
            {relatedChapters && relatedChapters.length > 0 && (
              <div className="mt-12 card-surface rounded-3xl p-6 print:hidden">
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted mb-4">
                  More Chapters in {subject.name}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {relatedChapters.map((rel) => (
                    <Link
                      key={rel.slug}
                      to={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${rel.slug}`}
                      className="flex items-center justify-between rounded-xl border border-line p-3 text-xs font-bold text-ink hover:border-primary/40 hover:bg-surface-alt transition-colors"
                    >
                      <span className="truncate">
                        Ch {rel.chapterNumber}: {rel.title}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted shrink-0 ml-2" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  )
}
