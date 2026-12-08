import { useParams, Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Breadcrumbs, type BreadcrumbItem } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { SubjectIcon } from '@/components/SubjectIcon'
import { SkeletonBox } from '@/components/SkeletonLoader'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { useSubjectDetail, isNotFoundPayload } from '@/hooks/useContent'
import { SEO_TEMPLATES, buildBreadcrumbListSchema, getSiteUrl } from '@/lib/seo'

export function SubjectDetailPage() {
  const { classSlug, subjectSlug } = useParams<{ classSlug: string; subjectSlug: string }>()

  const { data, isLoading, error } = useSubjectDetail(
    classSlug || '',
    subjectSlug || '',
  )

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <SkeletonBox className="h-8 w-48 mb-6" />
        <SkeletonBox className="h-12 w-80 mb-4" />
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonBox key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !data || isNotFoundPayload(data)) {
    const isGone = isNotFoundPayload(data) && data.status === 410
    return <NotFoundPage gone={isGone} />
  }

  const { class: classInfo, subject, chapters } = data
  const canonicalPath = `/ncert-solutions/${classInfo.slug}/${subject.slug}`
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Home', href: '/' },
    { label: 'NCERT Solutions', href: '/ncert-solutions' },
    { label: classInfo.label, href: `/ncert-solutions/${classInfo.slug}` },
    { label: subject.name },
  ]
  const { title, description } = SEO_TEMPLATES.subjectHub(
    classInfo.level,
    subject.name,
    subject.seoTitle,
    subject.seoDescription,
  )

  return (
    <>
      <SEO
        title={title}
        description={description}
        canonicalPath={canonicalPath}
        canonicalOverride={subject.canonicalOverride}
        ogImage={subject.ogImage}
        noindex={Boolean(subject.noindex)}
        jsonLd={buildBreadcrumbListSchema(breadcrumbItems, canonicalPath, getSiteUrl())}
      />

      <div className="border-b border-line bg-surface-alt/40 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Subject Header Banner */}
        <div className="card-surface rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <SubjectIcon
                subject={subject.slug as any}
                color={subject.color}
                size="lg"
              />
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  {classInfo.label} • NCERT
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-ink">
                  {subject.name} Solutions
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-muted">
                  {chapters.length} Chapters • All exercises and questions solved
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-surface-alt px-4 py-2 text-right">
              <span className="text-xs font-semibold text-muted">Progress</span>
              <p className="text-sm font-bold text-ink">Free Access</p>
            </div>
          </div>
        </div>

        {/* Chapters List */}
        <div className="mt-8">
          <h2 className="text-lg font-black text-ink mb-4">
            Chapters in {subject.name}
          </h2>

          <div className="space-y-3.5">
            {chapters.map((ch) => (
              <Link
                key={ch.slug}
                to={`/ncert-solutions/${classInfo.slug}/${subject.slug}/${ch.slug}`}
                className="card-surface group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-5 transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:bg-surface-alt/30"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light font-black text-primary text-sm">
                    {ch.chapterNumber}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-muted">
                        Chapter {ch.chapterNumber}
                      </span>
                      {ch.badge && (
                        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-[#9A3412] dark:text-[#FDBA74]">
                          {ch.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-0.5 text-base sm:text-lg font-bold text-ink group-hover:text-primary transition-colors">
                      {ch.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted line-clamp-1">
                      {ch.summary || `Complete exercise solutions for Chapter ${ch.chapterNumber}.`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 border-line pt-3 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <span className="text-xs font-semibold text-ink">
                      {ch.exercisesCount ?? 0} {ch.exercisesCount === 1 ? 'Exercise' : 'Exercises'}
                    </span>
                    <p className="text-[11px] text-muted">
                      {ch.solutionsCount ?? 0} Solutions
                    </p>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface border border-line text-muted transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-white">
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
