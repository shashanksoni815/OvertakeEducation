import { lazy, Suspense, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'
import { ScrollToTop } from '@/components/ScrollToTop'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'

// Lazy-load client-only interactive overlays after mount to keep initial hydration bundle lean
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
  const initThemeFromSystem = useUiStore((s) => s.initThemeFromSystem)
  const checkAuth = useAuthStore((s) => s.checkAuth)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    void Promise.resolve(useUiStore.persist.rehydrate()).then(() => {
      initThemeFromSystem()
    })
    checkAuth()
  }, [initThemeFromSystem, checkAuth])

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
        </Suspense>
      )}
      <ScrollToTop />
    </div>
  )
}
