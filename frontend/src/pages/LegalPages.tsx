import { AlertTriangle, BookOpen, Cookie, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { SEO } from '@/components/SEO'
import { buildBreadcrumbListSchema, getSiteUrl } from '@/lib/seo'

function LegalReviewCallout() {
  return (
    <div
      role="note"
      className="mb-8 flex items-start gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs text-ink"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      <div>
        <p className="font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
          [LEGAL REVIEW REQUIRED]
        </p>
        <p className="mt-1 leading-relaxed text-muted">
          This draft is provided in plain English as engineering documentation of how the software operates today. It is not legal advice and must be reviewed by qualified legal counsel before public launch under India&apos;s DPDP Act and applicable rules.
        </p>
      </div>
    </div>
  )
}

function LegalShell({
  title,
  description,
  path,
  badge,
  icon,
  children,
}: {
  title: string
  description: string
  path: string
  badge: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: title },
  ]
  return (
    <>
      <SEO
        title={title}
        description={description}
        canonicalPath={path}
        jsonLd={buildBreadcrumbListSchema(breadcrumbs, path, getSiteUrl())}
      />
      <div className="border-b border-line bg-surface-alt/40 py-3">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={breadcrumbs} />
        </div>
      </div>

      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-bold text-primary">
          {icon}
          <span>{badge}</span>
        </span>
        <h1 className="mt-4 font-heading text-3xl font-extrabold text-ink sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted">Last updated: December 2026</p>

        <div className="mt-6">
          <LegalReviewCallout />
          <div className="card-surface space-y-6 rounded-3xl p-6 text-sm leading-relaxed text-ink sm:p-8">
            {children}
          </div>
        </div>
      </article>
    </>
  )
}

export function PrivacyPolicyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      description="Plain-English summary of what minimal data Overtake Education collects, how student privacy is protected, and how to export or delete your account."
      path="/privacy"
      badge="Privacy & DPDP Support"
      icon={<ShieldCheck className="h-3.5 w-3.5" />}
    >
      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">1. Public learning requires zero login</h2>
        <p className="text-muted">
          You can read every NCERT chapter overview, formula sheet, and step-by-step solution on Overtake Education without signing up or giving us your name or email.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">2. Minimum data collected when you create an account</h2>
        <p className="text-muted">
          When you choose to create a free student account, we collect only your display name, email address, hashed password, optional class/board preference, and age band (Under 18 / 18+). We do <strong>not</strong> ask for or store a date of birth, phone number, home address, or school ID.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">3. Zero third-party trackers, zero ads</h2>
        <p className="text-muted">
          We run no third-party advertising SDKs, behavioral ad pixels, or cross-site trackers. We only record anonymous, aggregated daily page counts (with no cookies, no user IDs, no stored IPs, and no stored user-agent strings) to understand which NCERT chapters students need most.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">4. Your rights: download &amp; instant deletion</h2>
        <p className="text-muted">
          From your <Link to="/dashboard" className="font-bold text-primary hover:underline">Study Dashboard</Link>, you can download a complete JSON copy of your profile, progress, bookmarks, and badges, or permanently delete your account and all linked data after entering your password. Unverified accounts are automatically deleted after 30 days.
        </p>
      </section>
    </LegalShell>
  )
}

export function TermsPage() {
  return (
    <LegalShell
      title="Terms of Use"
      description="Clear terms for using Overtake Education's free NCERT solutions for CBSE and MP Board students."
      path="/terms"
      badge="Terms"
      icon={<BookOpen className="h-3.5 w-3.5" />}
    >
      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">1. Free educational purpose</h2>
        <p className="text-muted">
          Overtake Education provides free NCERT learning resources, exercise solutions, and practice quizzes for personal, non-commercial study by school students.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">2. Fair use</h2>
        <p className="text-muted">
          Please do not scrape, mirror, or abuse automated endpoints against the platform. Always double-check official exam timetables and notifications directly with CBSE, MPBSE, or your school.
        </p>
      </section>
    </LegalShell>
  )
}

export function CookieNoticePage() {
  return (
    <LegalShell
      title="Cookie & Local Storage Notice"
      description="Overtake Education uses only essential authentication cookies and local preferences, with zero tracking cookies."
      path="/cookies"
      badge="Cookies"
      icon={<Cookie className="h-3.5 w-3.5" />}
    >
      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">1. Essential cookies only</h2>
        <p className="text-muted">
          When you sign in, we set strictly essential <code>httpOnly</code> session cookies (<code>accessToken</code> and <code>refreshToken</code>) solely to keep you logged in securely. We do <strong>not</strong> set advertising, analytics, or third-party tracking cookies.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">2. Local device preferences</h2>
        <p className="text-muted">
          Your browser&apos;s local storage is used only for helpful non-tracking settings: light/dark theme, selected board/class filter, recent chapters visited (if logged out), and whether you dismissed the sign-up prompt for 24 hours. Zero third-party scripts run anywhere on the site.
        </p>
      </section>
    </LegalShell>
  )
}

export function ParentsInfoPage() {
  return (
    <LegalShell
      title="Information for Parents & Guardians"
      description="How Overtake Education protects students under 18 with minimal data, zero ads, private milestones, and guardian controls."
      path="/parents"
      badge="For Parents & Guardians"
      icon={<Users className="h-3.5 w-3.5" />}
    >
      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">1. Safe by design for students aged 11–18</h2>
        <p className="text-muted">
          Overtake Education has no ads, no third-party tracking scripts, no public comments, no student-to-student messaging, and no public leaderboards. All study streaks and milestone badges remain strictly private to the student&apos;s own dashboard.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">2. Gentle encouragement — no dark patterns</h2>
        <p className="text-muted">
          Streaks update only from explicit learning actions (completing an exercise, checking the Question of the Day, or finishing a chapter quiz). We do not track mouse movements, scrolling, or time spent on pages, and we never show guilt-inducing countdowns or pressure messages.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-heading text-lg font-extrabold">3. Guardian consent &amp; instant withdrawal</h2>
        <p className="text-muted">
          When guardian consent is enabled for students under 18, parents receive a clear plain-language approval email before account features activate. Every guardian notice includes a one-click link to withdraw consent and delete the student&apos;s account and all data immediately. Questions? Reach us anytime via <Link to="/contact" className="font-bold text-primary hover:underline">Contact Us</Link>.
        </p>
      </section>
    </LegalShell>
  )
}

export function DisclaimerPage() {
  return (
    <LegalShell
      title="NCERT & Board Disclaimer"
      description="Independent educational disclaimer regarding NCERT, CBSE, and MPBSE syllabi."
      path="/disclaimer"
      badge="Legal"
      icon={<BookOpen className="h-3.5 w-3.5" />}
    >
      <p className="text-muted">
        Overtake Education is an independent free learning platform. NCERT textbooks and syllabi belong to NCERT / CBSE / MPBSE; our solutions are authored in original explanations to help students understand every step clearly.
      </p>
    </LegalShell>
  )
}

export function AboutPage() {
  return (
    <LegalShell
      title="About Overtake Education"
      description="Our mission is to build India's most trusted, ad-free, free NCERT learning platform for CBSE and MP Board students from Class 6 to Class 12."
      path="/about"
      badge="Free Education Mission"
      icon={<BookOpen className="h-3.5 w-3.5" />}
    >
      <p className="text-muted">
        Overtake Education started with one belief: clear, accurate, step-by-step NCERT solutions shouldn&apos;t hide behind paywalls or distracting banner ads. We write every solution in plain English with properly typeset KaTeX mathematics and clean diagrams for CBSE and MP Board students (Classes 6–12).
      </p>
    </LegalShell>
  )
}
