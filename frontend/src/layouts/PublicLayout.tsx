import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'
import { ScrollToTop } from '@/components/ScrollToTop'
import { useAnalyticsBeacon } from '@/hooks/useAnalyticsBeacon'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'
import type { ClassLevel } from '@/data/curriculum'

// Lazy-load client-only interactive overlays after mount to keep initial hydration bundle lean
const BadgeFeedbackToast = lazy(() =>
  import('@/components/BadgeFeedbackToast').then((m) => ({ default: m.BadgeFeedbackToast })),
)
const PwaManager = lazy(() =>
  import('@/components/pwa/PwaInstallAndUpdate').then((m) => ({ default: m.PwaManager })),
)
const AnnouncementBanner = lazy(() =>
  import('@/components/AnnouncementBanner').then((m) => ({ default: m.AnnouncementBanner })),
)
const SearchModal = lazy(() =>
  import('@/components/SearchModal').then((m) => ({ default: m.SearchModal })),
)
const AuthModal = lazy(() =>
  import('@/components/AuthModal').then((m) => ({ default: m.AuthModal })),
)

export function PublicLayout() {
  useAnalyticsBeacon()
  const initThemeFromSystem = useUiStore((s) => s.initThemeFromSystem)
  const setSelectedBoard = useUiStore((s) => s.setSelectedBoard)
  const setSelectedClass = useUiStore((s) => s.setSelectedClass)
  const checkAuth = useAuthStore((s) => s.checkAuth)
  const user = useAuthStore((s) => s.user)
  const [mounted, setMounted] = useState(false)
  const syncedUserIdRef = useRef<string | null>(null)

  useEffect(() => {
    setMounted(true)
    void Promise.resolve(useUiStore.persist.rehydrate()).then(() => {
      initThemeFromSystem()
    })
    checkAuth()
  }, [initThemeFromSystem, checkAuth])

  // Personalize board & class only AFTER mount when user profile loads
  useEffect(() => {
    if (!mounted || !user) return
    const uid = user.id || user._id || user.email
    if (syncedUserIdRef.current === uid) return
    syncedUserIdRef.current = uid
    if (user.preferredBoard) {
      setSelectedBoard(user.preferredBoard)
    }
    if (user.preferredClass && user.preferredClass >= 6 && user.preferredClass <= 12) {
      setSelectedClass(user.preferredClass as ClassLevel)
    }
  }, [mounted, user, setSelectedBoard, setSelectedClass])

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {mounted && (
        <Suspense fallback={null}>
          <AnnouncementBanner />
        </Suspense>
      )}
      <Navbar />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      {mounted && (
        <Suspense fallback={null}>
          <SearchModal />
          <AuthModal />
          <BadgeFeedbackToast />
          <PwaManager />
        </Suspense>
      )}
      <ScrollToTop />
    </div>
  )
}
