import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { BrandLogo } from '@/components/BrandLogo'
import { SubjectIcon } from '@/components/SubjectIcon'
import {
  BOARDS,
  ORDERED_CLASS_LEVELS,
  SUBJECTS,
  getClassInfo,
  type BoardSlug,
  type ClassLevel,
} from '@/data/curriculum'
import { cn } from '@/lib/cn'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'

export function Navbar() {
  const theme = useUiStore((s) => s.theme)
  const toggleTheme = useUiStore((s) => s.toggleTheme)
  const selectedBoard = useUiStore((s) => s.selectedBoard)
  const setSelectedBoard = useUiStore((s) => s.setSelectedBoard)
  const setSearchModalOpen = useUiStore((s) => s.setSearchModalOpen)

  const { user, isAuthenticated, openAuthModal, logout } = useAuthStore()

  const [megaOpen, setMegaOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [megaClass, setMegaClass] = useState<ClassLevel>(10)
  const [scrolled, setScrolled] = useState(false)
  const megaContainerRef = useRef<HTMLDivElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        megaContainerRef.current &&
        !megaContainerRef.current.contains(event.target as Node)
      ) {
        setMegaOpen(false)
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserDropdownOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMegaOpen(false)
        setMobileOpen(false)
        setUserDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const handleLoginClick = () => {
    setMobileOpen(false)
    openAuthModal('login')
  }

  const handleSignupClick = () => {
    setMobileOpen(false)
    openAuthModal('register')
  }

  const activeClassInfo = getClassInfo(megaClass)
  const megaSubjects = SUBJECTS.filter((sub) =>
    activeClassInfo?.subjects.includes(sub.slug),
  )

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-all duration-200',
        scrolled
          ? 'border-line bg-surface/90 shadow-sm backdrop-blur-lg'
          : 'border-line/70 bg-surface/80 backdrop-blur-md',
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <BrandLogo showSubtitle />

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            <div ref={megaContainerRef} className="relative">
              <button
                type="button"
                aria-expanded={megaOpen}
                aria-haspopup="true"
                onClick={() => setMegaOpen((prev) => !prev)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors',
                  megaOpen
                    ? 'bg-primary-light text-primary'
                    : 'text-ink hover:bg-surface-alt',
                )}
              >
                NCERT Solutions
                <ChevronDown
                  className={cn(
                    'h-4 w-4 transition-transform duration-200',
                    megaOpen && 'rotate-180',
                  )}
                />
              </button>

              {megaOpen && (
                <div className="card-surface absolute left-0 top-[calc(100%+0.75rem)] w-[720px] rounded-2xl p-5 shadow-2xl">
                  <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Select Board:
                      </span>
                      {BOARDS.map((board) => (
                        <button
                          key={board.slug}
                          type="button"
                          onClick={() => setSelectedBoard(board.slug as BoardSlug)}
                          className={cn(
                            'rounded-lg px-3 py-1 text-xs font-bold transition-colors',
                            selectedBoard === board.slug
                              ? 'bg-primary text-white'
                              : 'bg-surface-alt text-muted hover:text-ink',
                          )}
                        >
                          {board.shortName}
                        </button>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-[#9A3412] dark:text-[#FDBA74]">
                      <Flame className="h-3.5 w-3.5" />
                      Class 10 &amp; 12 Priority
                    </span>
                  </div>

                  <div className="grid grid-cols-12 gap-5">
                    <div className="col-span-4 border-r border-line pr-4">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                        Select Class
                      </p>
                      <div className="space-y-1">
                        {ORDERED_CLASS_LEVELS.map((level) => {
                          const isPriority = level === 10 || level === 12
                          return (
                            <button
                              key={level}
                              type="button"
                              onMouseEnter={() => setMegaClass(level)}
                              onClick={() => setMegaClass(level)}
                              className={cn(
                                'flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
                                megaClass === level
                                  ? 'bg-primary text-white'
                                  : 'text-ink hover:bg-surface-alt',
                              )}
                            >
                              <span>Class {level}</span>
                              {isPriority && (
                                <span
                                  className={cn(
                                    'rounded-full px-2 py-0.5 text-[10px] font-bold',
                                    megaClass === level
                                      ? 'bg-white/20 text-white'
                                      : 'bg-accent/15 text-[#9A3412] dark:text-[#FDBA74]',
                                  )}
                                >
                                  Board
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="col-span-8">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Subjects for Class {megaClass}
                        </p>
                        <Link
                          to={`/ncert-solutions/class-${megaClass}`}
                          onClick={() => setMegaOpen(false)}
                          className="text-xs font-bold text-primary hover:underline"
                        >
                          Explore Class {megaClass} →
                        </Link>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        {megaSubjects.map((subject) => (
                          <Link
                            key={subject.slug}
                            to={`/ncert-solutions/class-${megaClass}/${subject.slug}`}
                            onClick={() => setMegaOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl border border-transparent p-2 transition-all hover:border-line hover:bg-surface-alt"
                          >
                            <SubjectIcon
                              subject={subject.slug}
                              color={subject.color}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-ink">
                                {subject.name}
                              </p>
                              <p className="truncate text-[11px] text-muted">
                                {selectedBoard === 'cbse' ? 'CBSE' : 'MP Board'} • Class {megaClass}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <NavLink
              to="/ncert-solutions/class-10"
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-primary-light text-primary'
                    : 'text-ink hover:bg-surface-alt',
                )
              }
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Class 10 &amp; 12 Boards
            </NavLink>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                cn(
                  'rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-primary-light text-primary'
                    : 'text-muted hover:bg-surface-alt hover:text-ink',
                )
              }
            >
              About
            </NavLink>

            <NavLink
              to="/contact"
              className={({ isActive }) =>
                cn(
                  'rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-primary-light text-primary'
                    : 'text-muted hover:bg-surface-alt hover:text-ink',
                )
              }
            >
              Contact
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            aria-label="Open quick search (Ctrl+K)"
            className="hidden items-center gap-2.5 rounded-xl border border-line bg-surface-alt/70 px-3 py-2 text-xs font-medium text-muted transition-colors hover:border-primary/40 hover:text-ink md:inline-flex"
          >
            <Search className="h-4 w-4 text-primary" />
            <span className="max-w-[160px] truncate">Search chapters, subjects...</span>
            <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            aria-label="Open search"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:bg-surface-alt md:hidden"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:bg-surface-alt"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-primary" />
            )}
          </button>

          <div className="hidden items-center gap-2 sm:flex">
            {isAuthenticated && user ? (
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-xl border border-line bg-surface-alt/70 px-3 py-1.5 text-xs font-bold text-ink transition-colors hover:bg-surface-alt"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary text-white text-[11px] font-bold">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="max-w-[100px] truncate">{user.name}</span>
                  <ChevronDown className={cn('h-3.5 w-3.5 text-muted transition-transform', userDropdownOpen && 'rotate-180')} />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-52 rounded-2xl border border-line bg-surface p-2 shadow-xl">
                    <div className="border-b border-line px-3 py-2">
                      <p className="truncate text-xs font-bold text-ink">{user.name}</p>
                      <p className="truncate text-[11px] text-muted">{user.email}</p>
                      <span className="mt-1 inline-block rounded-md bg-primary-light px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                        {user.role}
                      </span>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-ink transition-colors hover:bg-surface-alt"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 text-primary" />
                      My Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false)
                        logout()
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/20"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleLoginClick}
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-alt"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={handleSignupClick}
                  className="rounded-xl bg-[#FF8A00] px-4 py-2 text-sm font-bold text-slate-950 shadow-sm shadow-orange-500/25 transition-all hover:-translate-y-0.5 hover:bg-[#e67c00]"
                >
                  Sign Up Free
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-in drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 flex w-80 max-w-[85vw] flex-col overflow-y-auto border-l border-line bg-surface p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close mobile menu"
                className="rounded-lg p-1.5 text-muted hover:bg-surface-alt hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                Select Board
              </p>
              <div className="flex items-center gap-2">
                {BOARDS.map((board) => (
                  <button
                    key={board.slug}
                    type="button"
                    onClick={() => setSelectedBoard(board.slug)}
                    className={cn(
                      'flex-1 rounded-xl py-2 text-xs font-bold transition-colors',
                      selectedBoard === board.slug
                        ? 'bg-primary text-white'
                        : 'bg-surface-alt text-muted',
                    )}
                  >
                    {board.shortName}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                NCERT Classes
              </p>
              <div className="grid grid-cols-3 gap-2">
                {ORDERED_CLASS_LEVELS.map((level) => (
                  <Link
                    key={level}
                    to={`/ncert-solutions/class-${level}`}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'rounded-xl border border-line px-2 py-2 text-center text-xs font-bold',
                      level === 10 || level === 12
                        ? 'border-accent/40 bg-accent/10 text-[#9A3412] dark:text-[#FDBA74]'
                        : 'bg-surface-alt text-ink',
                    )}
                  >
                    Class {level}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-1 border-t border-line pt-4">
              <Link
                to="/ncert-solutions"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface-alt"
              >
                All NCERT Solutions
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface-alt"
              >
                About Us
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface-alt"
              >
                Contact
              </Link>
            </div>

            <div className="mt-auto border-t border-line pt-4">
              {isAuthenticated && user ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 rounded-xl bg-surface-alt p-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-ink">{user.name}</p>
                      <p className="truncate text-[10px] text-muted">{user.email}</p>
                    </div>
                  </div>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary/10 py-2 text-xs font-bold text-primary hover:bg-primary/15"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    My Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false)
                      logout()
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/20 py-2 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/20"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleLoginClick}
                    className="rounded-xl border border-line py-2.5 text-center text-sm font-semibold text-ink"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={handleSignupClick}
                    className="rounded-xl bg-[#FF8A00] py-2.5 text-center text-sm font-bold text-slate-950"
                  >
                    Sign Up
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
