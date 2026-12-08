import { lazy, Suspense, useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  HelpCircle,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Play,
} from 'lucide-react'
import { Breadcrumbs, type BreadcrumbItem } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { SkeletonBox } from '@/components/SkeletonLoader'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { useChapterDetail, isNotFoundPayload } from '@/hooks/useContent'
import { useRecordRecentView } from '@/hooks/useUserData'
import { recordLocalRecentView } from '@/lib/recentViewsLocal'
import { useAuthStore } from '@/store/authStore'

const ChapterQuizSection = lazy(() => import('@/components/quiz/ChapterQuizSection'))
import {
  SEO_TEMPLATES,
  buildArticleSchema,
  buildBreadcrumbListSchema,
  getSiteUrl,
  resolveCanonicalUrl,
} from '@/lib/seo'

export function ChapterDetailPage() {
  const { classSlug, subjectSlug, chapterSlug } = useParams<{
    classSlug: string
    subjectSlug: string
    chapterSlug: string
  }>()

  const { data, isLoading, error } = useChapterDetail(
    classSlug || '',
    subjectSlug || '',
    chapterSlug || '',
  )
  const [mounted, setMounted] = useState(false)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const recordRecentView = useRecordRecentView()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || !data || isNotFoundPayload(data)) return
    const item = {
      targetType: 'chapter' as const,
      classSlug: data.class.slug,
      subjectSlug: data.subject.slug,
      chapterSlug: data.chapter.slug,
      exerciseSlug: '',
      title: `Ch ${data.chapter.chapterNumber}: ${data.chapter.title}`,
    }
    if (isAuthenticated) {
      recordRecentView.mutate(item)
    } else {
      recordLocalRecentView(item)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, data && !isNotFoundPayload(data) ? data.chapter._id : null, isAuthenticated])

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <SkeletonBox className="h-8 w-60 mb-6" />
        <SkeletonBox className="h-12 w-96 mb-4" />
        <SkeletonBox className="h-32 rounded-2xl mb-8" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBox key={i} className="h-20 rounded-2xl" />
          ))}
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
    exercises,
    prevChapter,
    nextChapter,
    otherChapters,
  } = data

  const siteUrl = getSiteUrl()
  const canonicalPath = `/ncert-solutions/${classInfo.slug}/${subject.slug}/${chapter.slug}`
  const canonicalUrl = resolveCanonicalUrl(canonicalPath, chapter.canonicalOverride, siteUrl)
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Home', href: '/' },
    { label: 'NCERT Solutions', href: '/ncert-solutions' },
    { label: classInfo.label, href: `/ncert-solutions/${classInfo.slug}` },
    {
      label: subject.name,
      href: `/ncert-solutions/${classInfo.slug}/${subject.slug}`,
    },
    { label: `Ch ${chapter.chapterNumber}: ${chapter.title}` },
  ]
  const { title, description } = SEO_TEMPLATES.chapterPage(
    classInfo.level,
    subject.name,
    chapter.chapterNumber,
    chapter.title,
    chapter.summary,
    chapter.seoTitle,
    chapter.seoDescription,
  )
  const schemas = [
    buildBreadcrumbListSchema(breadcrumbItems, canonicalPath, siteUrl),
    buildArticleSchema({
      headline: chapter.title,
      description,
      image: chapter.ogImage,
      datePublished: chapter.publishedAt,
      dateModified: chapter.contentUpdatedAt || chapter.updatedAt || chapter.publishedAt,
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
        canonicalOverride={chapter.canonicalOverride}
        ogImage={chapter.ogImage}
        ogType="article"
        noindex={Boolean(chapter.noindex)}
        jsonLd={schemas}
      />

      <div className="border-b border-line bg-surface-alt/40 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Chapter Header */}
        <div className="card-surface rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <span>{classInfo.label}</span>
            <span>•</span>
            <span>{subject.name}</span>
            <span>•</span>
            <span>Chapter {chapter.chapterNumber}</span>
          </div>

          <h1 className="mt-2 text-2xl sm:text-3xl font-black text-ink">
            {chapter.title}
          </h1>

          {chapter.summary && (
            <p className="mt-3 text-sm text-muted leading-relaxed max-w-3xl">
              {chapter.summary}
            </p>
          )}

          {(chapter as any).lectureVideo?.youtubeId && (
            <div className="mt-6 rounded-2xl border border-line bg-surface-alt/40 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-2">
                  <Play className="h-4 w-4 text-rose-500 fill-rose-500" />
                  <span>{(chapter as any).lectureVideo.title || 'Chapter Video Lecture'}</span>
                </h2>
                <a
                  href={`https://www.youtube.com/watch?v=${(chapter as any).lectureVideo.youtubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  Watch on YouTube <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="aspect-video w-full max-w-2xl overflow-hidden rounded-xl bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${(chapter as any).lectureVideo.youtubeId}`}
                  title={(chapter as any).lectureVideo.title || chapter.title}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {chapter.keyPoints && chapter.keyPoints.length > 0 && (
            <div className="mt-6 rounded-2xl border border-line bg-surface-alt/40 p-4 sm:p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-ink mb-2">
                Key Concepts Covered in this Chapter:
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-ink/90">
                {chapter.keyPoints.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Exercises List */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-black text-ink">
              Exercises in this Chapter
            </h2>
            <span className="text-xs font-semibold text-muted">
              {exercises.length} {exercises.length === 1 ? 'Exercise' : 'Exercises'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {exercises.map((ex) => (
              <Link
                key={ex.slug}
                to={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${chapter.slug}/${ex.slug}`}
                className="card-surface group flex items-center justify-between rounded-2xl p-5 transition-all duration-200 hover:border-primary/50 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 items-center justify-center rounded-lg bg-primary-light px-2.5 text-xs font-black text-primary">
                      {ex.exerciseNumber}
                    </span>
                    <h3 className="text-base font-bold text-ink group-hover:text-primary transition-colors">
                      {ex.title}
                    </h3>
                  </div>
                  {ex.description && (
                    <p className="mt-2 text-xs text-muted line-clamp-1">
                      {ex.description}
                    </p>
                  )}
                </div>

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface border border-line text-muted transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-white">
                  <ChevronRight className="h-4 w-4" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Chapter Quick Quiz (Client-only, hidden if < 5 published questions) */}
        {mounted && (
          <Suspense fallback={null}>
            <ChapterQuizSection
              classSlug={classInfo.slug}
              subjectSlug={subject.slug}
              chapterSlug={chapter.slug}
            />
          </Suspense>
        )}

        {/* Chapter FAQs (if any) */}
        {chapter.faqs && chapter.faqs.length > 0 && (
          <div className="mt-14 card-surface rounded-3xl p-6 sm:p-8">
            <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider mb-2">
              <HelpCircle className="h-4 w-4" />
              <span>Frequently Asked Questions</span>
            </div>
            <h2 className="text-xl font-black text-ink mb-6">
              Frequently Asked Questions for {chapter.title}
            </h2>

            <div className="space-y-4">
              {chapter.faqs.map((faq, fIdx) => (
                <div
                  key={fIdx}
                  className="rounded-2xl border border-line bg-surface-alt/30 p-4.5"
                >
                  <h3 className="text-sm font-bold text-ink">
                    {faq.question}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Other Chapters in this Subject */}
        {otherChapters && otherChapters.length > 0 && (
          <div className="mt-12 card-surface rounded-3xl p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted mb-4">
              More Chapters in {subject.name}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {otherChapters.map((ch) => (
                <Link
                  key={ch.slug}
                  to={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${ch.slug}`}
                  className="flex items-center justify-between rounded-xl border border-line p-3 text-xs font-bold text-ink hover:border-primary/40 hover:bg-surface-alt transition-colors"
                >
                  <span className="truncate">
                    Ch {ch.chapterNumber}: {ch.title}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted shrink-0 ml-2" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Prev / Next Chapter Navigation */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          {prevChapter ? (
            <Link
              to={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${prevChapter.slug}`}
              className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-ink transition-colors hover:border-primary/50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous: Chapter {prevChapter.chapterNumber}</span>
            </Link>
          ) : <div />}

          {nextChapter ? (
            <Link
              to={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${nextChapter.slug}`}
              className="flex items-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
            >
              <span>Next: Chapter {nextChapter.chapterNumber}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : <div />}
        </div>
      </div>
    </>
  )
}
