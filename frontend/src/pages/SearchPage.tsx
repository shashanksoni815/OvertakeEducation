import { useState, type FormEvent } from 'react'
import { ArrowRight, BookOpen, Search } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { useSearchContent } from '@/hooks/useContent'

export function SearchPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const initialQuery = searchParams.get('q') || ''
  const [input, setInput] = useState(initialQuery)

  const { data: results, isLoading } = useSearchContent(initialQuery)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search')
  }

  return (
    <>
      <SEO
        title={initialQuery ? `Search: ${initialQuery} | Overtake` : 'Search NCERT Solutions | Overtake'}
        description="Search NCERT chapters, subjects, exercises, and classes across CBSE and MP Board."
        canonicalPath="/search"
        noindex
      />

      <div className="border-b border-line bg-surface-alt/40 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Search' },
            ]}
          />
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="font-heading text-3xl font-black text-ink sm:text-4xl">
          Search NCERT Solutions
        </h1>
        <p className="mt-2 text-sm text-muted">
          Find any CBSE or MP Board chapter, exercise, or subject from Class 6 to Class 12.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search e.g. Real Numbers, Electric Charges, Class 10..."
              className="w-full rounded-xl border border-line bg-surface py-3 pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary-dark"
          >
            Search
          </button>
        </form>

        {initialQuery.trim().length >= 2 && (
          <div className="mt-8 space-y-6">
            {isLoading ? (
              <p className="text-sm text-muted">Searching NCERT curriculum...</p>
            ) : results ? (
              <>
                {results.chapters.length === 0 &&
                results.exercises.length === 0 &&
                results.subjects.length === 0 &&
                results.classes.length === 0 ? (
                  <div className="card-surface rounded-2xl p-8 text-center">
                    <BookOpen className="mx-auto h-8 w-8 text-muted" />
                    <h2 className="mt-3 text-base font-bold text-ink">
                      No matching results found for &ldquo;{initialQuery}&rdquo;
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      Try another keyword or browse our{' '}
                      <Link to="/ncert-solutions" className="text-primary underline">
                        complete NCERT directory
                      </Link>
                      .
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {results.chapters.map((ch) => (
                      <Link
                        key={`ch-${ch.slug}-${ch.classSlug}`}
                        to={`/ncert-solutions/${ch.classSlug}/${ch.subjectSlug}/${ch.slug}`}
                        className="card-surface flex items-center justify-between rounded-2xl p-4 hover:border-primary/50"
                      >
                        <div>
                          <p className="text-xs font-bold uppercase text-primary">
                            {ch.classSlug.replace('-', ' ')} • {ch.subjectSlug} • Chapter{' '}
                            {ch.chapterNumber}
                          </p>
                          <p className="mt-1 text-base font-bold text-ink">{ch.title}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-primary" />
                      </Link>
                    ))}
                    {results.exercises.map((ex) => (
                      <Link
                        key={`ex-${ex.slug}-${ex.chapterSlug}`}
                        to={`/ncert-solutions/${ex.classSlug}/${ex.subjectSlug}/${ex.chapterSlug}/${ex.slug}`}
                        className="card-surface flex items-center justify-between rounded-2xl p-4 hover:border-primary/50"
                      >
                        <div>
                          <p className="text-xs font-bold uppercase text-primary">
                            {ex.classSlug.replace('-', ' ')} • {ex.subjectSlug} • Exercise{' '}
                            {ex.exerciseNumber}
                          </p>
                          <p className="mt-1 text-base font-bold text-ink">{ex.title}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-primary" />
                      </Link>
                    ))}
                  </div>
                )}
              </>
            ) : null}
          </div>
        )}
      </div>
    </>
  )
}
export default SearchPage
