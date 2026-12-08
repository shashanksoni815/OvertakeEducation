import { useQuery } from '@tanstack/react-query'
import { BookOpen, ChevronRight, Map } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Breadcrumbs, type BreadcrumbItem } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { fetchApi } from '@/lib/api'
import { buildBreadcrumbListSchema, getSiteUrl } from '@/lib/seo'

export interface SitemapTreeClass {
  _id: string
  level: number
  slug: string
  label: string
  subjects: Array<{
    _id: string
    name: string
    slug: string
    classSlug: string
    color: string
    chapters: Array<{
      _id: string
      title: string
      slug: string
      chapterNumber: number
      classSlug: string
      subjectSlug: string
    }>
  }>
}

export function HtmlSitemapPage() {
  const { data: tree = [], isLoading } = useQuery({
    queryKey: ['html-sitemap-tree'],
    queryFn: async () => {
      const res = await fetchApi<{ data: SitemapTreeClass[] }>('/api/seo/sitemap-tree')
      return res.data
    },
    staleTime: 5 * 60 * 1000,
  })

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Home', href: '/' },
    { label: 'HTML Sitemap' },
  ]

  return (
    <>
      <SEO
        title="HTML Sitemap — All NCERT Classes & Chapters | Overtake"
        description="Browse the complete directory of Overtake Education NCERT solutions from Class 6 to Class 12 across all subjects and chapters."
        canonicalPath="/sitemap"
        jsonLd={buildBreadcrumbListSchema(breadcrumbItems, '/sitemap', getSiteUrl())}
      />

      <div className="border-b border-line bg-surface-alt/40 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3.5 py-1 text-xs font-bold text-primary">
            <Map className="h-3.5 w-3.5" />
            Site Directory
          </div>
          <h1 className="mt-3 font-heading text-3xl font-black text-ink sm:text-4xl">
            NCERT Solutions Sitemap
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Direct links to every published Class, Subject, and Chapter across Overtake Education.
          </p>
        </div>

        <section className="mt-8 rounded-3xl border border-line bg-surface p-6">
          <h2 className="font-heading text-lg font-extrabold text-ink">General Pages</h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <li>
              <Link to="/" className="font-semibold text-primary hover:underline">
                Home
              </Link>
            </li>
            <li>
              <Link to="/ncert-solutions" className="font-semibold text-primary hover:underline">
                All NCERT Solutions
              </Link>
            </li>
            <li>
              <Link to="/about" className="font-semibold text-primary hover:underline">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="font-semibold text-primary hover:underline">
                Contact Us
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="font-semibold text-primary hover:underline">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="font-semibold text-primary hover:underline">
                Terms of Use
              </Link>
            </li>
            <li>
              <Link to="/disclaimer" className="font-semibold text-primary hover:underline">
                NCERT Disclaimer
              </Link>
            </li>
          </ul>
        </section>

        {isLoading ? (
          <p className="mt-8 text-sm text-muted">Loading curriculum directory...</p>
        ) : (
          <div className="mt-8 space-y-6">
            {tree.map((cls) => (
              <section key={cls.slug} className="card-surface rounded-3xl p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                  <h2 className="font-heading text-xl font-black text-ink">
                    <Link
                      to={`/ncert-solutions/${cls.slug}`}
                      className="hover:text-primary transition-colors"
                    >
                      {cls.label} NCERT Solutions
                    </Link>
                  </h2>
                  <Link
                    to={`/ncert-solutions/${cls.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                  >
                    Open {cls.label}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {cls.subjects.map((sub) => (
                    <div
                      key={`${cls.slug}-${sub.slug}`}
                      className="rounded-2xl border border-line bg-surface-alt/40 p-4"
                    >
                      <h3 className="font-heading text-base font-bold text-ink">
                        <Link
                          to={`/ncert-solutions/${cls.slug}/${sub.slug}`}
                          className="inline-flex items-center gap-2 hover:text-primary"
                        >
                          <BookOpen className="h-4 w-4 text-primary" />
                          <span>{sub.name}</span>
                        </Link>
                      </h3>

                      {sub.chapters.length > 0 ? (
                        <ul className="mt-3 space-y-1.5 text-xs">
                          {sub.chapters.map((ch) => (
                            <li key={ch.slug}>
                              <Link
                                to={`/ncert-solutions/${cls.slug}/${sub.slug}/${ch.slug}`}
                                className="text-muted transition-colors hover:text-primary hover:underline"
                              >
                                Ch {ch.chapterNumber}: {ch.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-muted">
                          <Link
                            to={`/ncert-solutions/${cls.slug}/${sub.slug}`}
                            className="hover:text-primary hover:underline"
                          >
                            View {sub.name} syllabus
                          </Link>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
export default HtmlSitemapPage
