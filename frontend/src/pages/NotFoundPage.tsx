import { ArrowLeft, Compass, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { useUiStore } from '@/store/uiStore'

interface NotFoundPageProps {
  gone?: boolean
}

export function NotFoundPage({ gone = false }: NotFoundPageProps) {
  const setSearchModalOpen = useUiStore((s) => s.setSearchModalOpen)
  const code = gone ? '410' : '404'
  const heading = gone
    ? 'This chapter or exercise has been archived.'
    : 'Oops! This chapter is off the syllabus.'
  const subtext = gone
    ? 'The requested NCERT page has been removed or superseded. Browse all active classes or use quick search below.'
    : 'The page you are looking for might have moved or does not exist yet. Head back to the home page or open quick search to find your NCERT chapter.'

  return (
    <>
      <SEO
        title={gone ? '410 — Content Removed | Overtake' : '404 — Page Not Found | Overtake'}
        description="The requested page could not be found on Overtake Education."
        canonicalPath={gone ? '/410' : '/404'}
        noindex
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: `${code} ${gone ? 'Removed' : 'Not Found'}` },
          ]}
        />
      </div>

      <section className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-light text-primary shadow-sm">
          <Compass className="h-10 w-10" />
        </div>
        <p className="mt-6 font-heading text-5xl font-extrabold text-primary sm:text-6xl">
          {code}
        </p>
        <h1 className="mt-3 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
          {heading}
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
          {subtext}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-primary-dark"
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
            Search Solutions
          </button>
        </div>
      </section>
    </>
  )
}
export default NotFoundPage
