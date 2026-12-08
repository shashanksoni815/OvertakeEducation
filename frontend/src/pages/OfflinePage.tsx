import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, WifiOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SEO } from '@/components/SEO'

export function OfflinePage() {
  const [cachedUrls, setCachedUrls] = useState<string[]>([])

  useEffect(() => {
    if (typeof window === 'undefined' || !('caches' in window)) return
    window.caches
      .open('pages-cache')
      .then(async (cache) => {
        const keys = await cache.keys()
        const paths = keys
          .map((req) => {
            try {
              return new URL(req.url).pathname
            } catch {
              return ''
            }
          })
          .filter((p) => p && p !== '/offline' && !p.startsWith('/admin'))
        setCachedUrls(Array.from(new Set(paths)))
      })
      .catch(() => {})
  }, [])

  return (
    <>
      <SEO
        title="Offline Study Library"
        description="Read previously visited NCERT chapters and exercises offline."
        canonicalPath="/offline"
        noindex
      />

      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="card-surface rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
              <WifiOff className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-heading text-2xl font-extrabold text-ink">
                You appear to be offline
              </h1>
              <p className="text-xs text-muted">
                Any NCERT chapters and exercises you opened earlier stay readable below without internet access.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
              Available Offline ({cachedUrls.length})
            </h2>
            {cachedUrls.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-line bg-surface-alt/40 p-5 text-sm text-muted">
                <BookOpen className="mb-2 h-5 w-5 text-primary" />
                Visit chapters while online and they will automatically cache for offline study.
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {cachedUrls.map((url) => (
                  <li key={url}>
                    <Link
                      to={url}
                      className="flex min-h-[44px] items-center justify-between rounded-xl border border-line bg-surface-alt/40 px-4 py-2 text-xs font-bold text-ink hover:border-primary/40"
                    >
                      <span className="truncate">{url}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
export default OfflinePage
