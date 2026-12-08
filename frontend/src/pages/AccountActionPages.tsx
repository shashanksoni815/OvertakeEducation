import { useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { SEO } from '@/components/SEO'
import { fetchApi } from '@/lib/api'

function StatusCard({
  title,
  status,
  message,
  ctaHref = '/login',
  ctaLabel = 'Go to Sign In',
}: {
  title: string
  status: 'loading' | 'success' | 'error'
  message: string
  ctaHref?: string
  ctaLabel?: string
}) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center sm:px-6">
      <div className="card-surface rounded-3xl p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-alt">
          {status === 'loading' ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          ) : status === 'success' ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-500" />
          ) : (
            <XCircle className="h-6 w-6 text-rose-500" />
          )}
        </div>
        <h1 className="mt-4 font-heading text-xl font-extrabold text-ink">{title}</h1>
        <p className="mt-2 text-sm text-muted">{message}</p>
        {status !== 'loading' && (
          <Link
            to={ctaHref}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-xs font-bold text-white hover:bg-primary-dark"
          >
            {ctaLabel}
          </Link>
        )}
      </div>
    </div>
  )
}

export function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('Verifying your email address...')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('Missing verification token.')
      return
    }
    fetchApi<{ message: string }>(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((res) => {
        setStatus('success')
        setMessage(res.message)
      })
      .catch((err) => {
        setStatus('error')
        setMessage(err instanceof Error ? err.message : 'Verification failed.')
      })
  }, [token])

  return (
    <>
      <SEO title="Verify Email" description="Email verification for Overtake Education." noindex />
      <StatusCard
        title="Email Verification"
        status={status}
        message={message}
        ctaHref="/dashboard"
        ctaLabel="Open Study Dashboard"
      />
    </>
  )
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [doneMsg, setDoneMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetchApi<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      setDoneMsg(res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <SEO title="Forgot Password" description="Request a password reset link." noindex />
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="card-surface rounded-3xl p-6 sm:p-8">
          <h1 className="font-heading text-2xl font-extrabold text-ink">Reset your password</h1>
          <p className="mt-1 text-xs text-muted">
            Enter your account email and we will send you a 1-hour reset link.
          </p>

          {doneMsg ? (
            <div className="mt-5 rounded-2xl bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {doneMsg}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-600">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="forgot-email" className="block text-xs font-bold text-ink">
                  Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-alt px-3.5 text-sm text-ink"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-50"
              >
                {submitting ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [doneMsg, setDoneMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetchApi<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      })
      setDoneMsg(res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <SEO title="Choose New Password" description="Set a new password." noindex />
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="card-surface rounded-3xl p-6 sm:p-8">
          <h1 className="font-heading text-2xl font-extrabold text-ink">Choose a new password</h1>
          {doneMsg ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {doneMsg}
              </div>
              <Link
                to="/login"
                className="block min-h-[44px] w-full rounded-xl bg-primary py-3 text-center text-xs font-bold text-white"
              >
                Sign In Now
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-600">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="reset-pass" className="block text-xs font-bold text-ink">
                  New Password (min 6 characters)
                </label>
                <input
                  id="reset-pass"
                  type="password"
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-alt px-3.5 text-sm text-ink"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !token}
                className="min-h-[44px] w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-50"
              >
                {submitting ? 'Updating...' : 'Save New Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  )
}

export function GuardianConsentPage() {
  const [params] = useSearchParams()
  const action = params.get('action') === 'withdraw' ? 'withdraw' : 'confirm'
  const token = params.get('token') || ''
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('Processing parent/guardian action...')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('Missing guardian action token.')
      return
    }
    const endpoint =
      action === 'withdraw'
        ? `/api/auth/guardian/withdraw?token=${encodeURIComponent(token)}`
        : `/api/auth/guardian/confirm?token=${encodeURIComponent(token)}`

    fetchApi<{ message: string }>(endpoint)
      .then((res) => {
        setStatus('success')
        setMessage(res.message)
      })
      .catch((err) => {
        setStatus('error')
        setMessage(err instanceof Error ? err.message : 'Unable to process request.')
      })
  }, [action, token])

  return (
    <>
      <SEO title="Parent / Guardian Consent" description="Manage minor student consent." noindex />
      <StatusCard
        title={action === 'withdraw' ? 'Consent Withdrawn' : 'Guardian Consent'}
        status={status}
        message={message}
        ctaHref="/"
        ctaLabel="Back to Overtake Education"
      />
    </>
  )
}

export function NewsletterActionPage({ mode }: { mode: 'confirm' | 'unsubscribe' }) {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('Updating your subscription...')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('Missing subscription token.')
      return
    }
    const endpoint =
      mode === 'confirm'
        ? `/api/newsletter/confirm?token=${encodeURIComponent(token)}`
        : `/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`

    fetchApi<{ message: string }>(endpoint)
      .then((res) => {
        setStatus('success')
        setMessage(res.message)
      })
      .catch((err) => {
        setStatus('error')
        setMessage(err instanceof Error ? err.message : 'Unable to update subscription.')
      })
  }, [mode, token])

  return (
    <>
      <SEO title="Newsletter Preferences" description="Manage study update subscription." noindex />
      <StatusCard
        title={mode === 'confirm' ? 'Subscription Confirmed' : 'Unsubscribed'}
        status={status}
        message={message}
        ctaHref="/"
        ctaLabel="Back to Home"
      />
    </>
  )
}
