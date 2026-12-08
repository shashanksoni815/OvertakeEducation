import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import {
  BookOpenCheck,
  CheckCircle2,
  HeartHandshake,
  Mail,
  MapPin,
  Share2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '@/components/BrandLogo'
import { ORDERED_CLASS_LEVELS } from '@/data/curriculum'
import { fetchApi } from '@/lib/api'

const PwaInstallButton = lazy(() =>
  import('@/components/pwa/PwaInstallAndUpdate').then((m) => ({
    default: m.PwaInstallButton,
  })),
)

const FOOTER_SUBJECT_LINKS = [
  { label: 'Class 10 Maths', href: '/ncert-solutions/class-10/maths' },
  { label: 'Class 10 Science', href: '/ncert-solutions/class-10/science' },
  { label: 'Class 12 Physics', href: '/ncert-solutions/class-12/physics' },
  { label: 'Class 12 Chemistry', href: '/ncert-solutions/class-12/chemistry' },
  { label: 'All Classes & Subjects', href: '/ncert-solutions' },
] as const

export function Footer() {
  const [mounted, setMounted] = useState(false)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleSubscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    if (!valid) {
      setStatus('error')
      return
    }
    try {
      setStatus('loading')
      await fetchApi('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), source: 'footer' }),
      })
      setStatus('success')
      setEmail('')
    } catch {
      setStatus('error')
    }
  }

  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <BrandLogo showSubtitle />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Overtake Education is building India&apos;s free learning platform — starting with clear,
              accurate NCERT solutions in English for CBSE and MP Board students from Class 6 to 12.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-800 dark:text-emerald-300">
                <HeartHandshake className="h-3.5 w-3.5" />
                100% Free Forever
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                India
              </span>
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Overtake Education on YouTube"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-alt text-muted transition-colors hover:border-primary/40 hover:text-primary"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                  <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
                </svg>
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Overtake Education on GitHub"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-alt text-muted transition-colors hover:border-primary/40 hover:text-primary"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                </svg>
              </a>
              <a
                href="mailto:hello@overtakeeducation.in"
                aria-label="Email Overtake Education"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-alt text-muted transition-colors hover:border-primary/40 hover:text-primary"
              >
                <Mail className="h-4 w-4" />
              </a>
              <Link
                to="/contact"
                aria-label="Share or contact Overtake Education"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-alt text-muted transition-colors hover:border-primary/40 hover:text-primary"
              >
                <Share2 className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-sm font-bold text-ink">Classes</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {ORDERED_CLASS_LEVELS.map((level) => (
                <li key={level}>
                  <Link
                    to={`/ncert-solutions/class-${level}`}
                    className="inline-flex items-center gap-2 text-muted transition-colors hover:text-primary"
                  >
                    <span>Class {level}</span>
                    {(level === 10 || level === 12) && (
                      <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold text-[#9A3412] dark:text-[#FDBA74]">
                        Board
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-sm font-bold text-ink">Subjects</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {FOOTER_SUBJECT_LINKS.map((sub) => (
                <li key={sub.href}>
                  <Link
                    to={sub.href}
                    className="text-muted transition-colors hover:text-primary"
                  >
                    {sub.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-sm font-bold text-ink">Company</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/ncert-solutions" className="text-muted transition-colors hover:text-primary">
                  NCERT Solutions
                </Link>
              </li>
              <li>
                <Link to="/sitemap" className="text-muted transition-colors hover:text-primary">
                  HTML Sitemap
                </Link>
              </li>
              <li>
                <Link to="/search" className="text-muted transition-colors hover:text-primary">
                  Search Chapters
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-muted transition-colors hover:text-primary">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-muted transition-colors hover:text-primary">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-sm font-bold text-ink">Legal</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/privacy" className="text-muted transition-colors hover:text-primary">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/cookies" className="text-muted transition-colors hover:text-primary">
                  Cookie Notice
                </Link>
              </li>
              <li>
                <Link to="/parents" className="text-muted transition-colors hover:text-primary">
                  For Parents
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-muted transition-colors hover:text-primary">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="text-muted transition-colors hover:text-primary">
                  NCERT Disclaimer
                </Link>
              </li>
              <li>
                <Link to="/offline" className="text-muted transition-colors hover:text-primary">
                  Offline Library
                </Link>
              </li>
            </ul>

            <form onSubmit={handleSubscribe} noValidate className="mt-6 space-y-2">
              <label htmlFor="footer-newsletter" className="block text-xs font-bold text-ink">
                Study Updates
              </label>
              <div className="flex gap-1.5">
                <input
                  id="footer-newsletter"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (status !== 'idle') setStatus('idle')
                  }}
                  placeholder="Email"
                  className="min-w-0 flex-1 rounded-lg border border-line bg-surface-alt px-2.5 py-1.5 text-xs text-ink placeholder:text-muted focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-primary px-2.5 py-1.5 text-xs font-bold text-white hover:bg-primary-dark"
                >
                  Join
                </button>
              </div>
              {status === 'success' && (
                <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> Check your inbox to confirm!
                </p>
              )}
              {status === 'error' && (
                <p className="text-[11px] font-medium text-rose-500">Enter a valid email.</p>
              )}
            </form>

            {mounted && (
              <div className="mt-4">
                <Suspense fallback={null}>
                  <PwaInstallButton />
                </Suspense>
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <p>© 2026 Overtake Education. Free learning for students across India.</p>
          <p className="inline-flex items-center gap-1.5 font-medium text-ink">
            <BookOpenCheck className="h-4 w-4 text-primary" />
            CBSE &amp; MPBSE NCERT Aligned
          </p>
        </div>
      </div>
    </footer>
  )
}
