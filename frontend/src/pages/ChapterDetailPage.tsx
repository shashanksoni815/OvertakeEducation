import { useParams, Link } from 'react-router-dom'
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  HelpCircle,
  CheckCircle2,
  ListOrdered,
  ChevronRight,
} from 'lucide-react'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { SkeletonBox } from '@/components/SkeletonLoader'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { useChapterDetail } from '@/hooks/useContent'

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

  if (error || !data) {
    return <NotFoundPage />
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

  const faqJsonLd =
    chapter.faqs && chapter.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: chapter.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer,
            },
          })),
        }
      : undefined

  return (
    <>
      <SEO
        title={`NCERT Solutions for Class ${classInfo.level} ${subject.name} Chapter ${chapter.chapterNumber}: ${chapter.title}`}
        description={`Free NCERT Solutions for Class ${classInfo.level} ${subject.name} Chapter ${chapter.chapterNumber} ${chapter.title}. Step-by-step answers for all exercises.`}
        canonical={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${chapter.slug}`}
        jsonLd={faqJsonLd}
      />

      <div className="border-b border-line bg-surface-alt/40 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'NCERT Solutions', href: '/ncert-solutions' },
              { label: classInfo.label, href: `/ncert-solutions/${classInfo.slug}` },
              {
                label: subject.name,
                href: `/ncert-solutions/${classInfo.slug}/${subject.slug}`,
              },
              { label: `Ch ${chapter.chapterNumber}: ${chapter.title}`, current: true },
            ]}
          />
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
