import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { AuthModal } from '@/components/AuthModal'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'
import { ScrollToTop } from '@/components/ScrollToTop'
import { SearchModal } from '@/components/SearchModal'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'

export function PublicLayout() {
  const initThemeFromSystem = useUiStore((s) => s.initThemeFromSystem)
  const checkAuth = useAuthStore((s) => s.checkAuth)

  useEffect(() => {
    initThemeFromSystem()
    checkAuth()
  }, [initThemeFromSystem, checkAuth])

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <SearchModal />
      <AuthModal />
      <ScrollToTop />
    </div>
  )
}

