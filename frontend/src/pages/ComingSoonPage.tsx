import { ArrowLeft, BookOpen, Search } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Breadcrumbs, type BreadcrumbItem } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { buildBreadcrumbListSchema, getSiteUrl } from '@/lib/seo'
import { useUiStore } from '@/store/uiStore'

interface SectionPlaceholderProps {
  title: string
  description: string
  phaseNote: string
}

function formatSlug(slug: string): string {
  return slug
    .split('-')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ')
}

export function SectionPlaceholderPage({
  title,
  description,
  phaseNote,
}: SectionPlaceholderProps) {
  const location = useLocation()
  const params = useParams<{
    classSlug?: string
    subjectSlug?: string
    chapterSlug?: string
    exerciseSlug?: string
  }>()
  const setSearchModalOpen = useUiStore((s) => s.setSearchModalOpen)

  const breadcrumbItems: BreadcrumbItem[] = []
  if (location.pathname.startsWith('/ncert-solutions')) {
    breadcrumbItems.push({ label: 'NCERT Solutions', href: '/ncert-solutions' })
    if (params.classSlug) {
      breadcrumbItems.push({
        label: formatSlug(params.classSlug),
        href: `/ncert-solutions/${params.classSlug}`,
      })
    }
    if (params.classSlug && params.subjectSlug) {
      breadcrumbItems.push({
        label: formatSlug(params.subjectSlug),
        href: `/ncert-solutions/${params.classSlug}/${params.subjectSlug}`,
      })
    }
    if (params.classSlug && params.subjectSlug && params.chapterSlug) {
      breadcrumbItems.push({
        label: formatSlug(params.chapterSlug),
        href: `/ncert-solutions/${params.classSlug}/${params.subjectSlug}/${params.chapterSlug}`,
      })
    }
    if (params.exerciseSlug) {
      breadcrumbItems.push({ label: formatSlug(params.exerciseSlug) })
    }
  } else {
    breadcrumbItems.push({ label: title })
  }

  const dynamicHeading =
    params.exerciseSlug
      ? `${formatSlug(params.exerciseSlug)} — ${formatSlug(params.chapterSlug ?? '')}`
      : params.chapterSlug
        ? formatSlug(params.chapterSlug)
        : params.subjectSlug
          ? `${formatSlug(params.classSlug ?? '')} ${formatSlug(params.subjectSlug)}`
          : params.classSlug
            ? `${formatSlug(params.classSlug)} NCERT Solutions`
            : title

  return (
    <>
      <SEO
        title={dynamicHeading}
        description={description}
        canonicalPath={location.pathname}
        jsonLd={buildBreadcrumbListSchema(breadcrumbItems, location.pathname, getSiteUrl())}
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <Breadcrumbs items={breadcrumbItems} />
      </div>

      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3.5 py-1.5 text-xs font-bold text-primary">
          <BookOpen className="h-3.5 w-3.5" />
          {phaseNote}
        </span>

        <h1 className="mt-5 font-heading text-3xl font-extrabold text-ink sm:text-4xl">
          {dynamicHeading}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{description}</p>
        <p className="mt-2 font-mono text-xs text-muted">Path: {location.pathname}</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-dark"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-3 text-sm font-bold text-ink hover:bg-surface-alt"
          >
            <Search className="h-4 w-4 text-primary" />
            Quick Search
          </button>
        </div>
      </section>
    </>
  )
}
