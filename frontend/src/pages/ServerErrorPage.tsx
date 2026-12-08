import { ArrowLeft, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SEO } from '@/components/SEO'

export function ServerErrorPage() {
  return (
    <>
      <SEO
        title="500 — Temporary Server Error | Overtake"
        description="Something went wrong while loading this page. Please try again shortly."
        canonicalPath="/500"
        noindex
      />

      <section className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <p className="mt-5 font-heading text-4xl font-extrabold text-ink">500</p>
        <h1 className="mt-2 font-heading text-2xl font-extrabold text-ink">
          Something went wrong on our end
        </h1>
        <p className="mt-2 text-sm text-muted">
          We encountered a temporary error loading this page. Please refresh or return to the home page.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </section>
    </>
  )
}
export default ServerErrorPage
