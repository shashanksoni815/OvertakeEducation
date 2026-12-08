import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SEO } from '@/components/SEO'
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
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const pageTitle =
    mode === 'login'
      ? 'Sign In | Overtake Education'
      : mode === 'signup'
        ? 'Create Free Account | Overtake Education'
        : 'Student Account | Overtake Education'

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(name, email, password)
      }
      navigate('/ncert-solutions')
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

              {error && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                  {error}
                </div>
              )}

              {mode === 'signup' && (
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
                <label className="block text-xs font-bold text-ink mb-1">Password</label>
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
