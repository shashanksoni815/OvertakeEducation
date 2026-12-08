import { useEffect, useRef, useState } from 'react'
import { Download, RefreshCw, Share2, X } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { usePwaStore, type BeforeInstallPromptEvent } from '@/store/pwaStore'
import { useUiStore } from '@/store/uiStore'

export function PwaManager() {
  const swRef = useRef<{ messageSkipWaiting: () => void } | null>(null)
  const { needRefresh, setDeferredPrompt, setNeedRefresh, setPlatformFlags } = usePwaStore()

  useEffect(() => {
    if (typeof window === 'undefined') return

    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent || '')
    setPlatformFlags({ isStandalone, isIos })

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)

    if (import.meta.env.PROD && 'serviceWorker' in window.navigator) {
      import('workbox-window')
        .then(({ Workbox }) => {
          const wb = new Workbox('/sw.js')
          swRef.current = wb
          wb.addEventListener('waiting', () => {
            setNeedRefresh(true)
          })
          wb.addEventListener('controlling', () => {
            window.location.reload()
          })
          void wb.register()
        })
        .catch(() => {})
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
    }
  }, [setDeferredPrompt, setNeedRefresh, setPlatformFlags])

  if (!needRefresh) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-primary/30 bg-surface p-3.5 shadow-xl print:hidden"
    >
      <RefreshCw className="h-4 w-4 shrink-0 text-primary" />
      <p className="text-xs font-semibold text-ink">
        App update available — refresh for the latest version.
      </p>
      <button
        type="button"
        onClick={() => {
          swRef.current?.messageSkipWaiting()
          setNeedRefresh(false)
        }}
        className="min-h-[36px] shrink-0 rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-white hover:bg-primary-dark"
      >
        Refresh
      </button>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        aria-label="Dismiss update prompt"
        className="rounded-lg p-1 text-muted hover:text-ink"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function PwaInstallButton() {
  const { isStandalone, isIos, canInstallPrompt, triggerInstall } = usePwaStore()
  const authModalOpen = useAuthStore((s) => s.authModalOpen)
  const searchModalOpen = useUiStore((s) => s.searchModalOpen)
  const [eligibleVisit, setEligibleVisit] = useState(false)
  const [showIosHelp, setShowIosHelp] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    // Never show install CTA on first landing; mark eligible after returning/navigating
    try {
      const seen = sessionStorage.getItem('overtake_pwa_visit_ready')
      if (seen === '1') {
        setEligibleVisit(true)
      } else {
        sessionStorage.setItem('overtake_pwa_visit_ready', '1')
      }
    } catch {
      // ignore storage access issues
    }
  }, [])

  // Never show while a modal is open or when already installed
  if (isStandalone || authModalOpen || searchModalOpen || !eligibleVisit) {
    return null
  }

  if (!canInstallPrompt && !isIos) {
    return null
  }

  return (
    <div className="inline-flex flex-col items-start gap-2">
      {canInstallPrompt ? (
        <button
          type="button"
          onClick={() => {
            void triggerInstall()
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-primary/30 bg-primary-light/60 px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary-light"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install App</span>
        </button>
      ) : (
        isIos && (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setShowIosHelp((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-surface-alt px-3.5 py-2 text-xs font-bold text-ink hover:border-primary/40"
            >
              <Share2 className="h-3.5 w-3.5 text-primary" />
              <span>Add to Home Screen (iOS)</span>
            </button>
            {showIosHelp && (
              <p className="max-w-xs rounded-xl border border-line bg-surface p-2.5 text-[11px] text-muted">
                In Safari, tap the <strong>Share</strong> icon and choose{' '}
                <strong>Add to Home Screen</strong> for quick offline NCERT access.
              </p>
            )}
          </div>
        )
      )}
    </div>
  )
}
