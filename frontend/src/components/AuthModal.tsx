import { useState, useEffect, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { X, CheckCircle2, Bookmark, Flame, Sparkles, Loader2, BookOpen } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { fetchApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/cn'

const POPUP_SEEN_KEY = 'overtake_auth_popup_seen'
const POPUP_DISMISSED_KEY = 'overtake_auth_popup_dismissed_at'
const COOLDOWN_MS = 24 * 60 * 60 * 1000 // 24 hours
const POPUP_DELAY_MS = 10000 // 10 seconds

export function AuthModal() {
  const location = useLocation()
  const {
    user,
    isAuthenticated,
    authModalOpen,
    authModalTab,
    openAuthModal,
    closeAuthModal,
    login,
    register,
  } = useAuthStore()

  const [internalTab, setInternalTab] = useState<'login' | 'register' | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ageBand, setAgeBand] = useState<'under_18' | '18_plus'>('under_18')
  const [preferredClass, setPreferredClass] = useState<number>(10)
  const [guardianEmail, setGuardianEmail] = useState('')
  const [guardianConsentRequired, setGuardianConsentRequired] = useState(false)
  const [pendingNotice, setPendingNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const tab = internalTab ?? authModalTab

  useEffect(() => {
    if (!authModalOpen) return
    fetchApi<{ data: { guardianConsentRequired: boolean } }>('/api/auth/config')
      .then((res) => setGuardianConsentRequired(Boolean(res.data?.guardianConsentRequired)))
      .catch(() => {})
  }, [authModalOpen])

  // 10-second automatic prompt for logged-out visitors
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (isAuthenticated || user) return

    const pathname = location.pathname.toLowerCase()
    // Never trigger on auth or admin pages
    if (
      pathname.startsWith('/login') ||
      pathname.startsWith('/signup') ||
      pathname.startsWith('/admin')
    ) {
      return
    }

    // Check session flag
    try {
      if (sessionStorage.getItem(POPUP_SEEN_KEY) === 'true') {
        return
      }
      // Check 24-hour cooldown
      const dismissedAt = localStorage.getItem(POPUP_DISMISSED_KEY)
      if (dismissedAt) {
        const timeDiff = Date.now() - parseInt(dismissedAt, 10)
        if (timeDiff < COOLDOWN_MS) {
          return
        }
      }
    } catch {
      // Storage access may be blocked
    }

    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(POPUP_SEEN_KEY, 'true')
      } catch {
        // ignore
      }
      openAuthModal('register')
    }, POPUP_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [isAuthenticated, user, location.pathname, openAuthModal])

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setInternalTab(null)
      setError(null)
      // When dismissed without logging in, set 24h cooldown in localStorage
      if (!isAuthenticated && typeof window !== 'undefined') {
        try {
          localStorage.setItem(POPUP_DISMISSED_KEY, Date.now().toString())
        } catch {
          // ignore
        }
      }
      closeAuthModal()
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (tab === 'login') {
        await login(email, password)
      } else {
        if (!name.trim()) {
          setError('Please enter your full name')
          setLoading(false)
          return
        }
        const regRes = await register({
          name,
          email,
          password,
          ageBand,
          preferredClass,
          ...(guardianConsentRequired && ageBand === 'under_18' && guardianEmail
            ? { guardianEmail }
            : {}),
        })
        if (regRes.pendingGuardianConsent) {
          setPendingNotice(
            regRes.message ||
              'We sent a parent/guardian consent link. Please ask them to confirm before signing in.',
          )
          setLoading(false)
          return
        }
      }
      // Reset form
      setName('')
      setEmail('')
      setPassword('')
      setGuardianEmail('')
      setPendingNotice(null)
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog.Root open={authModalOpen} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby="auth-modal-description"
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl border border-line bg-surface p-0 shadow-2xl focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left Brand / Value Proposition Panel */}
            <div className="hidden bg-gradient-to-br from-[#4F46E5] via-[#7C3AED] to-[#FF8A00] p-8 text-white md:col-span-5 md:flex md:flex-col md:justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  100% Free Forever
                </div>
                <h3 className="mt-4 text-2xl font-black leading-tight tracking-tight">
                  Accelerate your board preparation.
                </h3>
                <p className="mt-2 text-xs text-white/80">
                  Join India's fastest growing community of CBSE &amp; MP Board students.
                </p>

                <div className="mt-6 space-y-3.5">
                  <div className="flex items-start gap-2.5">
                    <Bookmark className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <div>
                      <p className="text-xs font-bold">Save Bookmarks</p>
                      <p className="text-[11px] text-white/70">Pick up right where you left off</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                    <div>
                      <p className="text-xs font-bold">Track Chapter Progress</p>
                      <p className="text-[11px] text-white/70">Mark exercises completed as you study</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Flame className="mt-0.5 h-4 w-4 shrink-0 text-orange-300" />
                    <div>
                      <p className="text-xs font-bold">Class 10 &amp; 12 Board Ready</p>
                      <p className="text-[11px] text-white/70">Detailed step-by-step solutions with diagrams</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
                <p className="text-[11px] font-medium text-white/90">
                  <span className="font-bold">No paywalls, ever.</span> Reading solutions is always free for every student.
                </p>
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="flex flex-col justify-between p-6 md:col-span-7 sm:p-8">
              <div>
                <div className="flex items-center justify-between">
                  <BrandLogo />
                  <Dialog.Close
                    aria-label="Close"
                    className="rounded-xl p-1.5 text-muted transition-colors hover:bg-surface-alt hover:text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <X className="h-5 w-5" />
                  </Dialog.Close>
                </div>

                <div className="mt-5">
                  <Dialog.Title className="text-xl font-black text-ink">
                    {tab === 'login' ? 'Welcome back!' : 'Create your free account'}
                  </Dialog.Title>
                  <Dialog.Description
                    id="auth-modal-description"
                    className="mt-1 text-xs text-muted"
                  >
                    {tab === 'login'
                      ? 'Log in to access your saved questions and study progress.'
                      : 'Sign up to bookmark solutions, save formulas, and track exercises.'}
                  </Dialog.Description>
                </div>

                {/* Tabs Switcher */}
                <div className="mt-5 flex rounded-xl border border-line bg-surface-alt/70 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setInternalTab('login')
                      setError(null)
                    }}
                    className={cn(
                      'flex-1 rounded-lg py-1.5 text-xs font-bold transition-all',
                      tab === 'login'
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-muted hover:text-ink',
                    )}
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInternalTab('register')
                      setError(null)
                    }}
                    className={cn(
                      'flex-1 rounded-lg py-1.5 text-xs font-bold transition-all',
                      tab === 'register'
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-muted hover:text-ink',
                    )}
                  >
                    Sign Up Free
                  </button>
                </div>

                {pendingNotice && (
                  <div
                    role="status"
                    className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    {pendingNotice}
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs font-semibold text-rose-600 dark:text-rose-400"
                  >
                    {error}
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                  {tab === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="block text-xs font-semibold text-ink"
                      >
                        Full Name
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold text-ink"
                    >
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-ink"
                      >
                        Password
                      </label>
                      {tab === 'login' && (
                        <Link
                          to="/forgot-password"
                          onClick={() => closeAuthModal()}
                          className="text-[11px] font-bold text-primary hover:underline"
                        >
                          Forgot password?
                        </Link>
                      )}
                    </div>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {tab === 'register' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="auth-age-band" className="block text-xs font-semibold text-ink">
                          Age Group
                        </label>
                        <select
                          id="auth-age-band"
                          value={ageBand}
                          onChange={(e) => setAgeBand(e.target.value as 'under_18' | '18_plus')}
                          className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink"
                        >
                          <option value="under_18">Under 18</option>
                          <option value="18_plus">18 or older</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="auth-class" className="block text-xs font-semibold text-ink">
                          Class (optional)
                        </label>
                        <select
                          id="auth-class"
                          value={preferredClass}
                          onChange={(e) => setPreferredClass(Number(e.target.value))}
                          className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink"
                        >
                          {[6, 7, 8, 9, 10, 11, 12].map((c) => (
                            <option key={c} value={c}>
                              Class {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {tab === 'register' && guardianConsentRequired && ageBand === 'under_18' && (
                    <div>
                      <label htmlFor="auth-guardian-email" className="block text-xs font-semibold text-ink">
                        Parent or Guardian Email
                      </label>
                      <input
                        id="auth-guardian-email"
                        type="email"
                        required
                        value={guardianEmail}
                        onChange={(e) => setGuardianEmail(e.target.value)}
                        placeholder="parent@example.com"
                        className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-lg disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Please wait...
                      </>
                    ) : tab === 'login' ? (
                      'Log In'
                    ) : (
                      'Create Free Account'
                    )}
                  </button>
                </form>
              </div>

              <div className="mt-6 border-t border-line pt-4 text-center">
                <p className="text-xs text-muted">
                  {tab === 'login' ? (
                    <>
                      Don't have an account yet?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setInternalTab('register')
                          setError(null)
                        }}
                        className="font-bold text-primary hover:underline"
                      >
                        Sign up free
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setInternalTab('login')
                          setError(null)
                        }}
                        className="font-bold text-primary hover:underline"
                      >
                        Log in
                      </button>
                    </>
                  )}
                </p>
                <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-muted">
                  <BookOpen className="h-3 w-3 text-emerald-500" />
                  <span>Free access to CBSE &amp; MP Board NCERT solutions</span>
                </div>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
