import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SEO } from '@/components/SEO'
import { fetchApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { Loader2, LogOut, User as UserIcon } from 'lucide-react'

interface AuthShellPageProps {
  mode: 'login' | 'signup' | 'account'
}

export function AuthShellPage({ mode }: AuthShellPageProps) {
  const navigate = useNavigate()
  const { user, isAuthenticated, login, register, logout } = useAuthStore()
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

  useEffect(() => {
    fetchApi<{ data: { guardianConsentRequired: boolean } }>('/api/auth/config')
      .then((res) => setGuardianConsentRequired(Boolean(res.data?.guardianConsentRequired)))
      .catch(() => {})
  }, [])

  const pageTitle =
    mode === 'login'
      ? 'Sign In | Overtake Education'
      : mode === 'signup'
        ? 'Create Free Account | Overtake Education'
        : 'Student Account | Overtake Education'

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setPendingNotice(null)
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(email, password)
        navigate('/dashboard')
      } else {
        const res = await register({
          name,
          email,
          password,
          ageBand,
          preferredClass,
          ...(guardianConsentRequired && ageBand === 'under_18' && guardianEmail
            ? { guardianEmail }
            : {}),
        })
        if (res.pendingGuardianConsent) {
          setPendingNotice(
            res.message ||
              'Account created! Please ask your parent or guardian to confirm the link emailed to them.',
          )
          return
        }
        navigate('/dashboard')
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <SEO
        title={pageTitle}
        description="Manage your Overtake Education account, saved bookmarks, and chapter progress."
        canonicalPath={`/${mode}`}
        noindex
      />

      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="card-surface rounded-3xl p-6 sm:p-8">
          {mode === 'account' || (isAuthenticated && user) ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary">
                  <UserIcon className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="font-heading text-xl font-black text-ink">
                    {user?.name || 'Student Account'}
                  </h1>
                  <p className="text-xs text-muted">{user?.email || 'Sign in to view profile'}</p>
                </div>
              </div>

              {isAuthenticated ? (
                <div className="space-y-3 pt-2">
                  <Link
                    to="/ncert-solutions"
                    className="block w-full rounded-xl bg-primary py-2.5 text-center text-xs font-bold text-white hover:bg-primary-dark"
                  >
                    Continue Learning
                  </Link>
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/30"
                  >
                    <LogOut className="h-4 w-4" /> Sign Out
                  </button>
                </div>
              ) : (
                <div className="pt-2">
                  <Link
                    to="/login"
                    className="block w-full rounded-xl bg-primary py-2.5 text-center text-xs font-bold text-white"
                  >
                    Sign In to Your Account
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h1 className="font-heading text-2xl font-black text-ink">
                {mode === 'login' ? 'Welcome back' : 'Create your free account'}
              </h1>
              <p className="text-xs text-muted">
                {mode === 'login'
                  ? 'Access your saved NCERT questions and study progress.'
                  : '100% free student account for bookmarks and chapter tracking.'}
              </p>

              {pendingNotice && (
                <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {pendingNotice}
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                  {error}
                </div>
              )}

              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-line bg-surface-alt px-3.5 py-2.5 text-sm text-ink"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="shell-age" className="block text-xs font-bold text-ink mb-1">
                        Age Band
                      </label>
                      <select
                        id="shell-age"
                        value={ageBand}
                        onChange={(e) => setAgeBand(e.target.value as 'under_18' | '18_plus')}
                        className="w-full rounded-xl border border-line bg-surface-alt px-3 py-2.5 text-xs font-semibold text-ink"
                      >
                        <option value="under_18">Under 18</option>
                        <option value="18_plus">18 or older</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="shell-class" className="block text-xs font-bold text-ink mb-1">
                        Class (optional)
                      </label>
                      <select
                        id="shell-class"
                        value={preferredClass}
                        onChange={(e) => setPreferredClass(Number(e.target.value))}
                        className="w-full rounded-xl border border-line bg-surface-alt px-3 py-2.5 text-xs font-semibold text-ink"
                      >
                        {[6, 7, 8, 9, 10, 11, 12].map((lvl) => (
                          <option key={lvl} value={lvl}>
                            Class {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {guardianConsentRequired && ageBand === 'under_18' && (
                    <div>
                      <label htmlFor="shell-guardian" className="block text-xs font-bold text-ink mb-1">
                        Parent / Guardian Email
                      </label>
                      <input
                        id="shell-guardian"
                        type="email"
                        required
                        value={guardianEmail}
                        onChange={(e) => setGuardianEmail(e.target.value)}
                        className="w-full rounded-xl border border-line bg-surface-alt px-3.5 py-2.5 text-sm text-ink"
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-line bg-surface-alt px-3.5 py-2.5 text-sm text-ink"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-xs font-bold text-ink">Password</label>
                  {mode === 'login' && (
                    <Link to="/forgot-password" className="text-xs font-bold text-primary hover:underline">
                      Forgot password?
                    </Link>
                  )}
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-line bg-surface-alt px-3.5 py-2.5 text-sm text-ink"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-50"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{mode === 'login' ? 'Sign In' : 'Create Free Account'}</span>
              </button>

              <p className="text-center text-xs text-muted">
                {mode === 'login' ? (
                  <>
                    New to Overtake?{' '}
                    <Link to="/signup" className="font-bold text-primary hover:underline">
                      Sign up free
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <Link to="/login" className="font-bold text-primary hover:underline">
                      Log in
                    </Link>
                  </>
                )}
              </p>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
export default AuthShellPage
