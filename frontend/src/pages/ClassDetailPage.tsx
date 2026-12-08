import { useParams, Link } from 'react-router-dom'
import { Flame, ArrowRight, ChevronRight } from 'lucide-react'
import { Breadcrumbs, type BreadcrumbItem } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { SubjectIcon } from '@/components/SubjectIcon'
import { SkeletonBox } from '@/components/SkeletonLoader'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { useClassDetail, isNotFoundPayload } from '@/hooks/useContent'
import { SEO_TEMPLATES, buildBreadcrumbListSchema, getSiteUrl } from '@/lib/seo'
import { useUiStore } from '@/store/uiStore'

export function ClassDetailPage() {
  const { classSlug } = useParams<{ classSlug: string }>()
  const selectedBoard = useUiStore((s) => s.selectedBoard)

  const { data, isLoading, error } = useClassDetail(classSlug || '')

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <SkeletonBox className="h-8 w-48 mb-6" />
        <SkeletonBox className="h-12 w-96 mb-4" />
        <SkeletonBox className="h-6 w-full max-w-xl mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonBox key={i} className="h-40 rounded-3xl" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !data || isNotFoundPayload(data)) {
    const isGone = isNotFoundPayload(data) && data.status === 410
    return <NotFoundPage gone={isGone} />
  }

  const { class: classInfo, subjects, popularChapters } = data
  const boardName = selectedBoard === 'cbse' ? 'CBSE' : 'MP Board'
  const canonicalPath = `/ncert-solutions/${classInfo.slug}`
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Home', href: '/' },
    { label: 'NCERT Solutions', href: '/ncert-solutions' },
    { label: classInfo.label },
  ]
  const { title, description } = SEO_TEMPLATES.classHub(
    classInfo.level,
    classInfo.seoTitle,
    classInfo.seoDescription,
  )

  return (
    <>
      <SEO
        title={title}
        description={description}
        canonicalPath={canonicalPath}
        canonicalOverride={classInfo.canonicalOverride}
        ogImage={classInfo.ogImage}
        noindex={Boolean(classInfo.noindex)}
        jsonLd={buildBreadcrumbListSchema(breadcrumbItems, canonicalPath, getSiteUrl())}
      />

      <div className="border-b border-line bg-surface-alt/40 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Class Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-[#4F46E5]/10 via-[#7C3AED]/5 to-transparent border border-line p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-bold text-primary">
                  {boardName} &amp; NCERT
                </span>
                {(classInfo.level === 10 || classInfo.level === 12) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold text-[#9A3412] dark:text-[#FDBA74]">
                    <Flame className="h-3.5 w-3.5" />
                    Board Exam Year
                  </span>
                )}
              </div>
              <h1 className="mt-3 text-3xl font-black text-ink sm:text-4xl">
                NCERT Solutions for {classInfo.label}
              </h1>
              <p className="mt-1.5 text-sm text-muted max-w-2xl">
                Select a subject below to explore chapter-wise questions, step-by-step mathematical proofs, and scientific diagrams.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-2xl border border-line bg-surface px-4 py-3 text-center">
                <span className="text-2xl font-black text-primary">{subjects.length}</span>
                <p className="text-[11px] font-semibold text-muted">Subjects</p>
              </div>
            </div>
          </div>
        </div>

        {/* Subjects Grid */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-black text-ink">
              Choose a Subject
            </h2>
            <span className="text-xs font-semibold text-muted">
              {subjects.length} subjects available
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {subjects.map((subject) => (
              <Link
                key={subject.slug}
                to={`/ncert-solutions/${classInfo.slug}/${subject.slug}`}
                className="card-surface group relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <SubjectIcon
                      subject={subject.slug as any}
                      color={subject.color}
                      size="lg"
                    />
                    {subject.chaptersCount !== undefined && (
                      <span className="rounded-full bg-surface-alt px-2.5 py-1 text-xs font-semibold text-muted">
                        {subject.chaptersCount} {subject.chaptersCount === 1 ? 'Chapter' : 'Chapters'}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 text-xl font-black text-ink group-hover:text-primary transition-colors">
                    {subject.name}
                  </h3>
                  <p className="mt-1 text-xs text-muted leading-relaxed">
                    {subject.description || `Complete NCERT textbook solutions for ${classInfo.label} ${subject.name}.`}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-xs font-bold text-primary">
                  <span>View Chapters</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Popular Chapters for this Class */}
        {popularChapters && popularChapters.length > 0 && (
          <div className="mt-14">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-black text-ink">
                Popular Chapters in {classInfo.label}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {popularChapters.map((ch) => (
                <Link
                  key={ch.slug}
                  to={`/ncert-solutions/${classInfo.slug}/${ch.subjectSlug}/${ch.slug}`}
                  className="card-surface group rounded-2xl p-4 transition-all duration-200 hover:border-primary/50 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-primary">
                      Chapter {ch.chapterNumber}
                    </span>
                    {ch.badge && (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-[#9A3412] dark:text-[#FDBA74]">
                        {ch.badge}
                      </span>
                    )}
                  </div>
                  <h4 className="mt-2 text-sm font-bold text-ink group-hover:text-primary transition-colors line-clamp-1">
                    {ch.title}
                  </h4>
                  <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-muted">
                    <span className="capitalize">{ch.subjectSlug}</span>
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
