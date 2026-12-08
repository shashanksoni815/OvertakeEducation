import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchApi } from '@/lib/api'
import { Megaphone, X, ArrowRight } from 'lucide-react'

interface Banner {
  _id: string
  text: string
  link?: string
  type: 'info' | 'warning' | 'success'
}

export const AnnouncementBanner: React.FC = () => {
  const [banners, setBanners] = useState<Banner[]>([])
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    fetchApi<{ data: { banners: Banner[] } }>('/api/content/site')
      .then((res) => {
        if (res.data?.banners && res.data.banners.length > 0) {
          setBanners(res.data.banners)
        }
      })
      .catch(() => {
        // Silently skip if offline
      })
  }, [])

  if (dismissed || banners.length === 0) return null

  const activeBanner = banners[0]

  const styleClasses = {
    info: 'bg-indigo-600 text-white',
    warning: 'bg-amber-500 text-slate-950',
    success: 'bg-emerald-600 text-white',
  }[activeBanner.type] || 'bg-indigo-600 text-white'

  return (
    <div
      role="region"
      aria-label="Platform Announcement"
      className={`relative z-40 flex items-center justify-between px-4 py-2 text-xs font-semibold ${styleClasses}`}
    >
      <div className="mx-auto flex flex-wrap items-center justify-center gap-2 text-center">
        <Megaphone className="h-3.5 w-3.5 shrink-0" />
        <span>{activeBanner.text}</span>
        {activeBanner.link && (
          <Link
            to={activeBanner.link}
            className="inline-flex items-center gap-1 underline underline-offset-2 hover:opacity-80"
          >
            <span>Learn more</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>

      <button
        onClick={() => setDismissed(true)}
        className="rounded-md p-1 hover:bg-black/10 transition-colors"
        aria-label="Dismiss banner"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
