import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

function resolvePageType(
  pathname: string,
): 'home' | 'class' | 'subject' | 'chapter' | 'exercise' | 'dashboard' | 'other' {
  const parts = pathname.toLowerCase().split('/').filter(Boolean)
  if (parts.length === 0) return 'home'
  if (parts[0] === 'dashboard') return 'dashboard'
  if (parts[0] === 'ncert-solutions') {
    if (parts.length === 2) return 'class'
    if (parts.length === 3) return 'subject'
    if (parts.length === 4) return 'chapter'
    if (parts.length === 5) return 'exercise'
  }
  return 'other'
}

export function useAnalyticsBeacon(): void {
  const location = useLocation()

  // Anonymous aggregated PageView beacon on content pages (deduped per session)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const path = location.pathname.toLowerCase()
    if (!path.startsWith('/ncert-solutions/')) return

    const parts = path.split('/').filter(Boolean)
    if (parts.length < 2 || parts.length > 5) return

    const contentType =
      parts.length === 2
        ? 'class'
        : parts.length === 3
          ? 'subject'
          : parts.length === 4
            ? 'chapter'
            : 'exercise'

    const sessionKey = `overtake_pv_${path}`
    try {
      if (sessionStorage.getItem(sessionKey) === '1') return
      sessionStorage.setItem(sessionKey, '1')
    } catch {
      // proceed if sessionStorage unavailable
    }

    const payload = JSON.stringify({
      path,
      contentType,
      classSlug: parts[1],
      subjectSlug: parts[2],
    })

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' })
      navigator.sendBeacon('/api/analytics/pageview', blob)
    } else {
      void fetch('/api/analytics/pageview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {})
    }
  }, [location.pathname])

  // Anonymous Core Web Vitals reporting (LCP, INP, CLS)
  useEffect(() => {
    if (typeof window === 'undefined') return
    let registered = true

    import('web-vitals')
      .then(({ onCLS, onINP, onLCP }) => {
        if (!registered) return
        const sendVital = (metricName: 'LCP' | 'INP' | 'CLS') => (metric: {
          value: number
          rating: 'good' | 'needs-improvement' | 'poor'
        }) => {
          const pageType = resolvePageType(window.location.pathname)
          const body = JSON.stringify({
            pageType,
            metric: metricName,
            value: metric.value,
            rating: metric.rating,
          })
          if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
            navigator.sendBeacon(
              '/api/analytics/vitals',
              new Blob([body], { type: 'text/plain;charset=UTF-8' }),
            )
          }
        }
        onLCP(sendVital('LCP'))
        onINP(sendVital('INP'))
        onCLS(sendVital('CLS'))
      })
      .catch(() => {})

    return () => {
      registered = false
    }
  }, [])
}
