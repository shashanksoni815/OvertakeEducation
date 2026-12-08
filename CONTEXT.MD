# Overtake Education – CONTEXT.md

> **Purpose:** single source of truth for developers and AI coding assistants.
> **Rule:** read this file fully at the START of every phase and update it at the END of every phase.
> **Last updated:** 2026-12-08 · **Current status:** Phase 6 Part B (PWA, transactional email & password/verification auth flows, DPDP minors engineering support, first-party anonymous analytics, WCAG AA polish, Playwright E2E + Axe, CI/CD, load testing, Docker & backups) complete · **Next: deployment and launch**

---

## 1. Project summary
Overtake Education is an Indian ed-tech platform. Goal: become India's biggest free learning platform.
First product: NCERT solutions for **CBSE** and **MP Board**, **Classes 6–12**, all subjects, in **English only** (Hindi-medium students are not a target).
Priority order: Class 10 and Class 12 first, then the rest.
Solutions include step-by-step working, formulas (KaTeX) and diagrams. The site is public (no login needed to read), SEO-first, fully dynamic with an admin panel, and designed so students return again and again.

## 2. Tech stack (decided)
| Layer | Choice |
|---|---|
| Frontend | React 19 (`^19.3.1`), Vite 8, TypeScript (TSX), React Router v7 Data Router (`createStaticHandler` / `createBrowserRouter`), TanStack Query (`dehydrate` / `HydrationBoundary`), Tailwind CSS v4, Radix UI (`@radix-ui/react-dialog`), Zustand (`skipHydration` for SSR), react-helmet-async, KaTeX + react-markdown + remark-math + rehype-katex + rehype-sanitize, lucide-react, `vite-plugin-pwa` (Workbox prompt SW), `web-vitals`, self-hosted `@fontsource/inter` & `@fontsource/plus-jakarta-sans` (no i18n library, English only) |
| Backend | Node.js, Express, TypeScript run with `tsx`, `nodemailer` (SMTP + console fallback), `pino` structured JSON logs |
| Database | MongoDB + Mongoose |
| Auth | JWT access + refresh tokens in httpOnly cookies, bcrypt, zod validation, optional Google OAuth |
| Uploads | Cloudinary primary storage with local disk dev fallback (`multer` + `sharp` WebP conversion) |
| SEO & SSR | Custom Express v5 + Vite SSR server (`frontend/server/`), LRU HTML page cache + `/__revalidate`, XML sitemaps + HTML `/sitemap`, `Redirect` 301 manager, `Organization`/`WebSite`/`BreadcrumbList`/`Article` JSON-LD, Helmet security headers & SHA-256 CSP |

## 3. Repository structure

### Current (Phases 1–6B complete)
```text
OvertakeEducation/
├── frontend/                 # Express + Vite SSR + React + TypeScript (port 3000)
│   ├── index.html            # Self-hosted WOFF2 preloads, manifest/icons, SSR <!--app-head/html/state--> markers, no-flash theme script
│   ├── vite.config.ts        # Vite + Tailwind v4 + VitePWA (Workbox prompt SW) + Vitest jsdom config
│   ├── playwright.config.ts  # Desktop + Pixel 5 mobile E2E config (msedge local on Windows, Chromium in CI)
│   ├── tsconfig.app.json     # Strict TS config with @/* path alias & jest-dom types
│   ├── Dockerfile            # Production multi-stage frontend SSR container
│   ├── package.json          # scripts: dev, build (client+server), start (--prod), lint, test, test:e2e, seo:audit
│   ├── server/               # Express v5 SSR server & middleware
│   │   ├── index.ts          # Vite dev middleware / prod static + SSR render, /api proxy to :5000, sitemap/robots routes, LRU cache, /__revalidate
│   │   ├── manifestAssets.ts # Vite manifest CSS/preload resolver (injects KaTeX CSS on chapter/exercise routes)
│   │   ├── redirectManager.ts# Cached Phase 4 Redirect map with chain flattening, loop rejection, 404 target guard & URL normalization
│   │   └── security.ts       # Helmet headers, Permissions-Policy, inline theme script SHA-256 CSP (worker-src/manifest-src 'self', report/enforce)
│   ├── scripts/
│   │   └── seo-audit.ts      # Live crawler checking status codes, single H1, meta tags, canonicals, JSON-LD & sitemap parity
│   ├── e2e/
│   │   └── app.spec.ts       # Desktop + mobile Playwright E2E + Axe-core WCAG 2 A/AA checks
│   ├── tests/                # ssr.test.tsx (9), partA.test.tsx (3), partB.test.tsx (3), BlockRenderer.test.tsx (6)
│   ├── public/
│   │   ├── fonts/            # Self-hosted Latin WOFF2 fonts (Inter 400/600/700, Plus Jakarta Sans 700/800)
│   │   ├── sample-diagrams/  # SVG diagrams (factor-tree-140.svg, coulombs-law-charges.svg)
│   │   ├── manifest.webmanifest
│   │   └── *.png / *.svg     # og-default.png (1200x630), icon-192.png, icon-512.png, apple-touch-icon.png, favicon.svg
│   └── src/
│       ├── admin/            # Lazy-loaded Admin Panel (/admin, /admin/*) + anonymous 7/30d analytics & Web Vitals cards
│       ├── components/       # BlockRenderer, SolutionCard, HeroSection, HomeSections, AuthModal, Navbar, Footer, SEO, QuestionOfTheDayCard, ChapterQuizSection, PwaInstallAndUpdate
│       ├── hooks/            # useContent, useUserData, useAnalyticsBeacon (sendBeacon + web-vitals)
│       ├── lib/              # api.ts, seo.ts, recentViewsLocal.ts
│       ├── pages/            # Public hierarchy pages, DashboardPage (/dashboard), OfflinePage (/offline), LegalPages (/privacy,/terms,/cookies,/parents,/disclaimer,/about), AccountActionPages (/verify-email,/forgot-password,/reset-password,/guardian-consent,/newsletter-confirm,/unsubscribe), SearchPage, AuthShellPage, NotFoundPage
│       ├── store/            # authStore, uiStore (skipHydration: true), pwaStore
│       ├── entry-client.tsx  # resolveLazyRoutes + HydrationBoundary + RouterProvider + hydrateRoot
│       ├── entry-server.tsx  # createStaticHandler + StaticRouterProvider + renderToPipeableStream + React 19 <head> tag extraction
│       ├── routes.tsx        # Shared React Router v7 Data Router tree with loaders & route.lazy splitting
│       └── App.tsx           # Client SPA fallback entry
├── backend/                  # Node.js + Express + TypeScript (port 5000)
│   ├── Dockerfile            # Production backend container with Playwright Chromium installed
│   ├── src/
│   │   ├── constants/        # badges.ts (11 private badges)
│   │   ├── controllers/      # authController, contentController, quizController, analyticsController, examDateController, seoController, admin*, meController, publicInteractionController
│   │   ├── models/           # Board, ClassLevel, Subject, Chapter, Exercise, Solution, SolutionRevision, Redirect, Media, User, SiteSettings, Banner, HomepageConfig, ContactMessage, Subscriber, AuditLog, Bookmark, Progress, UserBadge, RecentView, QuizQuestion, DailyQuestion, DailyQuestionAttempt, ExamDate, PageViewDaily, WebVitalsDaily
│   │   ├── routes/           # /api, /api/auth, /api/content, /api/quiz, /api/analytics, /api/seo, /api/admin, /api/me, /api/contact, /api/newsletter
│   │   ├── services/         # scheduler.ts, emailService.ts, guardianVerifier.ts, accountService.ts, streakService.ts, progressService.ts, pdfService.ts & storage/
│   │   ├── utils/            # logger.ts (pino + PII scrubber + ERROR_REPORTING_DSN), publishValidator, quizValidator, auditLogger, cloudinary, fileSecurity, youtube
│   │   └── seed/             # contentSeed.ts, quizSeed.ts & clearSeed.ts
│   └── tests/                # content.test.ts (10), admin.test.ts (19), seo.test.ts (4), partA.test.ts (6), partB.test.ts (5)
├── scripts/                  # load-test.ts (autocannon) & backup-mongo.ts (portable EJSON backup/restore)
├── docs/                     # mongodb-backup-restore.md
├── .github/workflows/ci.yml  # GitHub Actions CI (check + Playwright E2E)
├── docker-compose.yml        # Mongo + backend + frontend SSR compose file
├── package.json              # check, test:e2e, load-test
├── CONTEXT.md                # Single source of truth
└── README.md
```

## 4. Run commands, ports, environment
- Backend Dev: `cd backend && npm run dev` → http://localhost:5000 (live reload via `tsx watch`)
- Frontend SSR Dev: `cd frontend && npm run dev` → http://localhost:3000 (Express + Vite middleware SSR with HMR, `/api/*` and dev `/uploads/*` proxied to :5000)
- Backend Seed / Clear: `cd backend && npm run seed:content` / `npm run seed:content:clear`
- Production Build: `npm --prefix backend run build && npm --prefix frontend run build` (`dist/client` + `dist/server`)
- Production Start: `npm --prefix backend run start` + `npm --prefix frontend run start` (`--prod` SSR server on :3000)
- Tests & Audit: `npm run check` (backend build + frontend lint + frontend build + Vitest backend/frontend), `npm --prefix frontend run seo:audit`, `npm run test:e2e`, `npm run load-test`
- Key Phase 5 & 6 env vars:
  - `frontend/.env`: `PORT=3000`, `SITE_URL`, `CANONICAL_HOST`, `API_URL=http://127.0.0.1:5000`, `REVALIDATE_SECRET`, `ALLOW_INDEXING` (`false` staging / `true` prod), `CSP_MODE` (`report` dev / `enforce` prod), `PAGE_CACHE_TTL_SECONDS`, `PAGE_CACHE_MAX_ENTRIES`, `TRUST_PROXY`
  - `backend/.env`: `PORT`, `TRUST_PROXY`, `MONGODB_URI`, JWT secrets, Cloudinary credentials, `SITE_URL`, `SSR_REVALIDATE_URL`, `REVALIDATE_SECRET`, `PDF_ENGINE` (`print` | `chromium`), optional `CHROMIUM_PATH`, `SMTP_HOST`/`PORT`/`USER`/`PASS`/`EMAIL_FROM`, `GUARDIAN_CONSENT_REQUIRED` (`false` default), `LOG_LEVEL`, `ERROR_REPORTING_DSN`
- Backend Quiz & Exam Seed: `cd backend && npm run seed:quiz` (populates 20 sample `QuizQuestion`s and editable sample `ExamDate` milestones)

## 5. API reference (current)
| Method | Path | Notes | Phase |
|---|---|---|---|
| GET | /api/health | Health check | 0 |
| GET | /api/ready | Readiness check (`200` connected, `503` disconnected) | 6B |
| GET | /api/auth/config | Public client auth flags (`guardianConsentRequired`, age bands) | 6B |
| POST | /api/auth/verify-email | Verify email via 24h SHA-256 token (`?token=` or body) | 6B |
| POST | /api/auth/resend-verification | Rate-limited verification email resend (anti-enumeration 200) | 6B |
| POST | /api/auth/forgot-password | Rate-limited 1h password reset email trigger (anti-enumeration 200) | 6B |
| POST | /api/auth/reset-password | Reset password + bump `tokenVersion` to revoke prior sessions | 6B |
| POST | /api/auth/guardian/confirm | Confirm under-18 guardian consent token -> activates account | 6B |
| POST | /api/auth/guardian/withdraw | Withdraw guardian consent -> cascades full user deletion | 6B |
| POST | /api/newsletter | Double opt-in subscriber creation (`pending` + confirm email) | 6B |
| GET/POST | /api/newsletter/confirm | Confirm subscription (`pending` -> `active`) | 6B |
| GET/POST | /api/newsletter/unsubscribe | Signed HMAC one-click unsubscribe | 6B |
| POST | /api/analytics/pageview | Anonymous `sendBeacon` / JSON daily aggregated view counter (bot-filtered) | 6B |
| POST | /api/analytics/vitals | Anonymous `sendBeacon` / JSON Web Vitals (`LCP`, `INP`, `CLS`) | 6B |
| GET | /api/me/export | Download self-serve JSON copy of profile, bookmarks, progress & badges | 6B |
| POST/DELETE | /api/me/account | Password-confirmed permanent self-serve cascade account deletion | 6B |
| GET | /api/content/boards | List published boards | 2 |
| GET | /api/content/classes | List classes 6 to 12 | 2 |
| GET | /api/content/classes/:classSlug | Class details with subjects and popular chapters | 3 |
| GET | /api/content/classes/:classSlug/subjects/:subjectSlug | Subject details with chapter list and exercise counts | 3 |
| GET | /api/content/classes/:classSlug/subjects/:subjectSlug/chapters/:chapterSlug | Chapter overview, key concepts, exercise list, FAQs | 3 |
| GET | /api/content/classes/:classSlug/subjects/:subjectSlug/chapters/:chapterSlug/exercises/:exerciseSlug | Exercise with ordered step-by-step solutions & blocks | 3 |
| GET | /api/content/popular | Curated popular chapters across subjects | 3 |
| GET | /api/content/search?q= | Grouped text search across classes, subjects, chapters, exercises | 3 |
| POST | /api/auth/register | Student signup with httpOnly JWT cookie | 2 |
| POST | /api/auth/login | Student login with httpOnly JWT cookie | 2 |
| POST | /api/auth/logout | Clears auth cookies | 2 |
| GET | /api/auth/me | Authenticated user profile | 2 |
| GET | /api/me/bookmarks | Get student's saved bookmarks | 2 |
| POST | /api/me/bookmarks | Save solution or chapter bookmark | 2 |
| DELETE | /api/me/bookmarks | Remove saved bookmark | 2 |
| GET | /api/me/progress | Get student's exercise completion records | 2 |
| PUT | /api/me/progress | Mark exercise started or completed | 2 |
| DELETE | /api/me/progress | Unmark exercise progress | 2 |
| GET | /api/seo/sitemap.xml | Cached XML sitemap index (proxied as `/sitemap.xml`) | 5 |
| GET | /api/seo/sitemaps/pages.xml | Cached static pages XML sitemap | 5 |
| GET | /api/seo/sitemaps/class-:level | Per-class XML sitemap (`class-6.xml`..`class-12.xml`) | 5 |
| GET | /api/seo/redirects | Active `Redirect` rules for SSR middleware | 5 |
| GET | /api/seo/sitemap-tree | Hierarchy tree for `/sitemap` HTML page | 5 |
| POST | /api/admin/sitemap/regenerate | Rebuild XML sitemap cache + trigger SSR `/__revalidate` | 5 |
| GET | /api/content/exam-dates | Upcoming enabled exam countdown milestones | 6A |
| GET | /api/content/print-exercise/:classSlug/:subjectSlug/:chapterSlug/:exerciseSlug | Short-lived signed `pdfToken` print data for Chromium PDF engine (`noindex`) | 6A |
| GET | /api/quiz/daily | Lazily selected IST Question of the Day per class (no repeats until exhausted; omits `isCorrect`) | 6A |
| POST | /api/quiz/check | Rate-limited answer check returning `isCorrect` + explanation + streak/badges for daily attempts | 6A |
| GET | /api/quiz/chapter/:classSlug/:subjectSlug/:chapterSlug | Chapter quick quiz (5 questions; returns `available: false` when `< 5` published) | 6A |
| POST | /api/quiz/chapter/:classSlug/:subjectSlug/:chapterSlug/submit | Rate-limited chapter quiz scoring + study activity/badge evaluation | 6A |
| GET | /api/me/dashboard | Student dashboard (streak + 7-day strip, subject/chapter progress, recent views, recommended next, bookmarks, badges) | 6A |
| PUT | /api/me/profile | Update student display name, preferred board (`cbse`/`mp-board`), preferred class (`6–12`) | 6A |
| POST | /api/me/recent-views | Record recent chapter/exercise view (capped at 20; 90-day TTL) | 6A |
| DELETE | /api/me/recent-views | Clear logged-in student's recent view history | 6A |
| GET | /api/me/exercises/:exerciseId/pdf | Logged-in exercise PDF download (`chromium` cached / queued or `print` fallback) | 6A |
| GET/POST/PUT/DELETE | /api/admin/quiz-questions | Question bank CRUD + workflow status (`editor` draft/in_review, `admin` publish/archive) | 6A |
| GET/POST/PUT/DELETE | /api/admin/exam-dates | Admin CRUD for exam countdown dates | 6A |
| POST | /__revalidate | Frontend SSR server cache purge (`x-revalidate-secret`) | 5 |

## 6. Content block format (Phase 4 Contract)
Solutions and questions are stored as an ordered array of typed content blocks:
1. `text`: `{ type: 'text', markdown: string }` - Markdown text with KaTeX inline math (`$...$`) and sanitized HTML.
2. `math`: `{ type: 'math', latex: string }` - Display formula rendered via KaTeX in horizontal overflow wrapper.
3. `image`: `{ type: 'image', src: string, alt: string, caption?: string, width: number, height: number }` - Diagram with accessible `<figure>`, `<figcaption>`, and click-to-zoom modal.
4. `table`: `{ type: 'table', headers: string[], rows: string[][] }` - Responsive comparison or values table.
5. `video`: `{ type: 'video', youtubeId: string, title: string }` - High performance YouTube facade with click-to-load iframe.
6. `finalAnswer`: `{ type: 'finalAnswer', markdown: string }` - Prominently styled emerald/primary answer summary card.

## 7. Design system
Mood: energetic, trustworthy, youthful. Rounded cards, soft shadows, bold gradients, generous spacing, mobile-first, WCAG AA.

**Light theme:** background `#F8FAFF` · surface `#FFFFFF` · text `#0F172A` · muted `#475569` (darkened in 6B for WCAG AA >=4.5:1 across all cards) · border `#E2E8F0`
**Dark theme:** background `#0B1020` · surface `#131A2E` · border `#243049` · text `#E5E7EB`

**Brand colors:** Primary Indigo `#4F46E5` (dark `#3730A3`, light `#EEF2FF`) · Violet `#7C3AED` · Accent Orange `#FF8A00` (CTAs) · Success Teal `#10B981` · Sky `#38BDF8` · Rose `#F43F5E`
**Hero gradient:** `linear-gradient(135deg, #4F46E5 0%, #7C3AED 55%, #FF8A00 130%)`

**Subject colors:** Maths `#4F46E5` · Science `#10B981` · Physics `#0EA5E9` · Chemistry `#F59E0B` · Biology `#22C55E` · English `#EC4899` · Hindi `#EF4444` · Social Science `#8B5CF6` · Sanskrit `#F97316` · Computer `#14B8A6`

**Fonts:** Plus Jakarta Sans (headings) · Inter (body)

## 8. Locked product decisions
1. All learning content is public. No login is required to read solutions.
2. Logged-out visitors see a login/signup modal **10 seconds** after landing (delay and on/off configurable from admin). Once per session, 24h cooldown after dismissal, never on /login, /signup, /admin. It must never block reading.
3. **No automated content pipeline.** No scraping of other platforms, no bulk auto-generated solutions. Solutions are written in original wording by people (admin block editor, CSV/JSON import) and reviewed before publishing.
4. NCERT textbooks are copyrighted. Do not copy text from other solution sites.
5. Public pages must be SEO-ready: unique titles/descriptions, canonical, Open Graph, JSON-LD, dynamic sitemap, clean URLs, image alt text. Write all frontend code **SSR-safe** (no `window`/`document`/`localStorage` at module scope or during render).
6. Placeholder stats and testimonials must be flagged as placeholders and never presented as real claims.
7. Boards: CBSE and MP Board. Classes 6–12.
8. **Language: English only.** No Hindi content, no EN/HI switcher, no i18n library, no Hindi font, no hreflang. Do not add `language` fields or bilingual (EN/HI) title fields to models. Write UI text and content directly in English.

## 9. Content hierarchy and URLs
Board → Class → Subject → Chapter → Exercise → Question/Solution
```text
/ncert-solutions
/ncert-solutions/class-10
/ncert-solutions/class-10/maths
/ncert-solutions/class-10/maths/chapter-1-real-numbers
/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1
```
Slugs: lowercase, hyphenated, unique.

## 10. Roadmap and status
| Phase | Scope | Status |
|---|---|---|
| 0 | Monorepo scaffold (Express + Vite, /api proxy) | ✅ Done |
| 1 | Design system, layout, navbar, footer, home page | ✅ Done |
| 2 | Database models, auth, login/signup popup (10s) | ✅ Done |
| 3 | Content hierarchy pages, solution page with KaTeX and diagrams | ✅ Done |
| 4 | Admin panel: block editor, uploads, workflow, settings | ✅ Done |
| 5 | SSR, sitemap, structured data, performance | ✅ Done |
| 6A | Engagement (streaks, badges, dashboard, quizzes, PDFs, countdowns) | ✅ Done |
| 6B | PWA, email/auth, privacy/DPDP, analytics, polish, E2E & prod readiness | ✅ Done |

## 11. Completed work log
Newest first. Each entry: date · phase · what was built · files added/changed · notes.

- **2026-12-08 · Phase 6 Part B:** Completed transactional email, auth recovery/verification, minors/DPDP engineering support, offline-ready PWA, first-party anonymous analytics, WCAG AA polish, Playwright E2E + Axe, CI/CD, load testing, Dockerfiles, structured logging, and verified backups:
  - **IMPORTANT LEGAL NOTICE:** The privacy controls, age-band gating (`ageBand: 'under_18' | '18_plus'`), `GUARDIAN_CONSENT_REQUIRED` workflow, and drafted `/privacy`, `/terms`, `/cookies`, `/parents`, and `/disclaimer` pages are **engineering support only — NOT legal advice**. All `[LEGAL REVIEW REQUIRED]` callouts must be reviewed and approved by qualified Indian legal counsel (specifically for DPDP Act compliance and verifiable parental consent workflows) prior to production launch.
  - **Transactional Email & Auth Flows (`backend/src/services/emailService.ts`, `authController.ts`, `User.ts`, `Subscriber.ts`):** Built `EmailProvider` interface with `SmtpEmailProvider` (`nodemailer`) + `ConsoleEmailProvider` fallback and an in-process 3-retry queue (`enqueueEmail`). Implemented email verification (`24h` SHA-256 token), forgot/reset password (`1h` token, anti-enumeration generic 200 responses, bumps `tokenVersion` to invalidate existing sessions), and newsletter double opt-in (`pending` -> `/newsletter-confirm` `active` -> `/unsubscribe` signed HMAC one-click unsubscribe). Added `VerifyEmailPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `GuardianConsentPage`, and `NewsletterActionPage` plus AuthModal links.
  - **Privacy & Minors Engineering Support (`guardianVerifier.ts`, `accountService.ts`, `meController.ts`, `scheduler.ts`, `LegalPages.tsx`):** Stores only `ageBand` (`'under_18' | '18_plus'`, no date of birth) and consent audit entries (`consents[]`). Behind `GUARDIAN_CONSENT_REQUIRED` (`false` default), under-18 signups stay in `accountStatus: 'pending_guardian_consent'` (blocked by auth middleware with `403 GUARDIAN_CONSENT_REQUIRED` and 2-word UI hint) until confirmed via pluggable `GuardianVerifier` (`EmailGuardianVerifier`), with one-click withdrawal triggering `deleteUserCascade(userId)`. Added `GET /api/me/export`, password-confirmed `DELETE /api/me/account`, 30-day unverified inactive cleanup in `scheduler.ts`, and plain-English legal/parent pages (`/privacy`, `/terms`, `/cookies`, `/parents`, `/disclaimer`, `/about`) with zero third-party scripts.
  - **PWA & Caching Exclusions (`vite.config.ts`, `manifest.webmanifest`, `pwaStore.ts`, `PwaInstallAndUpdate.tsx`, `OfflinePage.tsx`, `security.ts`):** Configured `vite-plugin-pwa` (`registerType: 'prompt'`, production only; `116` precached assets) with Workbox runtime rules: `NetworkFirst` navigations + Cloudinary `CacheFirst` (200 entries, 60d) + fonts `CacheFirst` + public `GET /api/content/*` `StaleWhileRevalidate`, strictly **excluding** `/api/auth/*`, `/api/admin/*`, `/api/me/*`, `/admin*`, and all non-GET mutations (`NetworkOnly`). `logout()` clears runtime caches via `clearPwaRuntimeCaches()`. Added CSP `worker-src 'self'` and `manifest-src 'self'`, polite `"Install App"` button + iOS guidance, non-pushy `"New version available"` banner, and `/offline` fallback listing Workbox-cached exercises.
  - **First-Party Anonymous Analytics (`PageViewDaily.ts`, `WebVitalsDaily.ts`, `analyticsController.ts`, `useAnalyticsBeacon.ts`, `contentController.ts`, `admin/pages/DashboardPage.tsx`):** Client sends `navigator.sendBeacon` view pings (deduped once per tab session via `sessionStorage`) and `web-vitals` (`LCP`, `INP`, `CLS`). Backend stores zero cookies, `userId`, IPs, or raw User-Agents, filtering common bot UAs in-memory only. Admin dashboard displays top pages (7d/30d), top classes/subjects (30d), and 7d Web Vitals; `GET /api/content/popular` blends 7-day `PageViewDaily` views with admin priority order.
  - **WCAG AA Accessibility, E2E, CI, Load Test & Production Ops:** Fixed WCAG 2 AA color-contrast findings surfaced by `@axe-core/playwright` (`--color-muted: #475569`, high-contrast dark slate text on `#FF8A00` CTAs, darkened badge/chip foregrounds, removed card opacity dimming) and added `tabIndex={0}` on scrollable math/table wrappers. Fixed `RoleRoute.tsx` so direct `/admin` page loads invoke `checkAuth()` cleanly. Added GitHub Actions CI (`.github/workflows/ci.yml`), `backend/Dockerfile` + `frontend/Dockerfile` + `docker-compose.yml`, `/api/ready`, `TRUST_PROXY`, graceful `SIGTERM`/`SIGINT`, `pino` structured JSON logs with PII scrubbing + optional `ERROR_REPORTING_DSN`, `.env.example` files, `scripts/backup-mongo.ts`, and `docs/mongodb-backup-restore.md`.
  - **Verification Results:**
    - `npm run check`: backend build (`tsc`), `oxlint` (0 errors), frontend build (`dist/client/sw.js` + `dist/server`), backend Vitest (`44/44` passed across 5 suites incl. `partB.test.ts`), frontend Vitest (`21/21` passed across 4 suites incl. `partB.test.tsx`).
    - Security audit: `npm --prefix backend audit --audit-level=high` (`0` vulnerabilities); `npm --prefix frontend audit --audit-level=high` exit 0 (`0` high/critical; `8` transitive low/moderate via `vite-plugin-pwa`/`workbox-build` (`glob`, `minimatch`) and `remark-math`/`rehype-katex` (`katex <= 0.18.1`)).
    - Live prod SSR (`ALLOW_INDEXING=true CSP_MODE=enforce`): `seo:audit` passed (`30` crawled pages, `28` sitemap URLs, `0` errors); `Playwright` Desktop + Mobile Pixel 5 + Axe (`4 passed`, `2 skipped` intentionally on mobile for single-run stateful E2E DB mutations; 0 Axe serious/critical violations); `autocannon` Exercise SSR benchmark (`?nocache=1` 10 conn/5s: `1,443 RPS`, `6.43ms` avg, `11ms` p95, `12ms` p99, `0` errors; LRU-cached 25 conn/5s: `1,752 RPS`, `13.75ms` avg, `27ms` p95, `39ms` p99, `0` errors); `scripts/backup-mongo.ts` exported `26` collections & verified clean EJSON restore into isolated `overtake_backup_verify` DB (`14` non-empty collections, `4` exercises).

- **2026-12-08 · Phase 6 Part A:** Implemented ethical, zero-dark-pattern student engagement features while preserving SSR public HTML determinism:
  - **New Backend Models:** `UserBadge` (`{ userId, badgeKey, earnedAt }` unique `{ userId, badgeKey }`), `RecentView` (`{ userId, targetType, classSlug, subjectSlug, chapterSlug, exerciseSlug, title, viewedAt }`, 90-day TTL), `QuizQuestion` (2–6 markdown/KaTeX options, exactly 1 `isCorrect`, explanation, `draft`/`in_review`/`published`/`archived` workflow), `DailyQuestion` (unique `{ classSlug, dateKey }` IST), `DailyQuestionAttempt` (unique `{ userId, classSlug, dateKey }` first-attempt-counts), `ExamDate` (`{ name, examDate, classLevel, board, enabled }`). Extended `User` with `preferredBoard`, `preferredClass`, `streak`, `stats`, and `Bookmark` with `solutionId` & `'solution'` `targetType`.
  - **Streak & Badge Rules (`backend/src/constants/badges.ts`, `streakService.ts`):**
    - Day boundary locked to `IST_TIMEZONE = 'Asia/Kolkata'`.
    - `recordStudyActivity(userId, type)` triggers strictly on explicit actions (`exercise` completion, `daily_question` attempt right or wrong, `quiz` submit). Uses an atomic conditional `findOneAndUpdate` retry loop: same IST day = idempotent no-op, previous IST day = `+1`, older = resets cleanly to `1` with positive copy (`"Start a new streak today"`, no guilt or loss-aversion).
    - **11 Private Badges in `BADGE_CATALOG`:** `first_step` (1 exercise), `getting_warm` (3-day streak), `week_strong` (7-day streak), `month_legend` (30-day streak), `chapter_finisher` (all published exercises in a chapter), `subject_explorer` (3 distinct subjects), `exercise_five` (5 exercises), `quiz_starter` (1 chapter quiz), `curious_mind` (10 daily questions attempted), `sharp_mind` (5 daily questions correct), `revision_keeper` (1 bookmark). Evaluated idempotently via `UserBadge` unique index.
  - **Recommendations, Quiz Bank, PDF & Exam Countdowns:** Added rule-based `progressService.ts` (subject & chapter completion percentages + next incomplete exercise/chapter/subject), `quizController.ts` + `quizValidator.ts` (2–6 options, 1 correct, KaTeX verification; `isCorrect` never leaked in public endpoints), `quizSeed.ts` (`20` sample questions marked `isSample: true`), `pdfService.ts` (`PDF_ENGINE=chromium|print`, `playwright-core`, max concurrency `2`, 25s timeout, disk cache keyed by `exerciseId-updatedAtMs` invalidated on updates, per-user rate limit `10/min`), and `examDateController.ts` (server-side date text, client-side IST countdown after mount).
  - **Frontend Part A (`frontend/src/`):** Added `/dashboard` (`DashboardPage.tsx`, protected, client-only, `noindex`), `/print/exercise/...` (`PrintExercisePage.tsx`, signed `pdfToken`, `noindex`), `QuestionOfTheDayCard.tsx`, `ChapterQuizSection.tsx`, `ContinueLearningStrip.tsx`, `ExamCountdownSection.tsx`, `BadgeFeedbackToast.tsx`, `recentViewsLocal.ts` (logged-out localStorage queue capped at 20), Navbar dashboard links, Exercise `"Download Free PDF"` button, post-mount home personalization, admin `QuestionsPage.tsx` (`/admin/questions`), and Exam Date CRUD inside `HomepageConfigPage.tsx`.
  - **Tests & Audit Verification:** Added `backend/tests/partA.test.ts` (6 tests covering IST midnight boundary, concurrency, badge idempotency, progress/recommendations, daily no-repeat & empty pool, non-leakage of `isCorrect`, admin RBAC + LaTeX validation, PDF auth/caching/invalidation/rate-limit, exam dates) and `frontend/tests/partA.test.tsx` (3 tests). Backend: `39/39` passed (`npm --prefix backend run build` exit 0); Frontend: `18/18` passed (`oxlint` 0 errors, `npm --prefix frontend run build` exit 0); live `seo:audit`: `27` crawled pages & `26` sitemap URLs with `0` errors. Ready for **"continue"** to begin Part B.

- **2026-12-02 · Phase 5:** Implemented full Express v5 + Vite SSR architecture, technical SEO, sitemaps, structured data, redirects, security headers, and performance optimization:
  - **SSR Architecture (`frontend/server/`, `frontend/src/entry-{server,client}.tsx`, `routes.tsx`):** Built Express SSR server (`index.ts`) supporting Vite middleware mode in dev and built `dist/client` + `dist/server` + Vite manifest assets in prod, proxying `/api` and dev `/uploads` to `:5000`. Migrated routing to React Router v7 Data Router (`createStaticHandler` + `createStaticRouter` on server; `resolveLazyRoutes` + `createBrowserRouter` + `hydrateRoot` on client) with shared route loaders prefetching TanStack Query state and serializing cleanly via `serialize-javascript`. Handled React 19 metadata hoisting in `entry-server.tsx` so `<title>`, `<meta>`, and `<link rel="canonical">` render inside `<head>`. Kept anonymous HTML deterministic per URL (`skipHydration: true` on `uiStore`, modals/banners/auth state deferred until mount).
  - **HTTP Statuses, Redirects, & Normalization:** Differentiated `404` (unknown/draft/scheduled) vs `410 Gone` (archived/soft-deleted content) in `contentController.ts`, `NotFoundPage.tsx`, and SSR responses, both emitting `noindex` meta and `X-Robots-Tag: noindex, nofollow`. Added `RedirectManager` with chain flattening, circular-loop rejection, dead-404 target guard, and 301 URL normalization (lowercase paths, duplicate slashes, trailing slash cleanup). App-shell-only routes (`/admin/*`, `/account`, `/login`, `/signup`, `/preview/*`) serve `200` + `noindex` shell.
  - **SEO Metadata & Schema Discipline (`src/lib/seo.ts`, `src/components/SEO.tsx`):** Enforced `<html lang="en-IN">` and `og:locale="en_IN"` (no `hreflang`), canonical URLs built solely from `SITE_URL`, word-boundary `<= 60`-char titles and `<= 160`-char descriptions, per-content `seoTitle`/`seoDescription`/`ogImage` model fields with Cloudinary `1200x630` transform and `/og-default.png` fallback. Limited JSON-LD strictly to `Organization`, `WebSite`, `BreadcrumbList`, and `Article` (removed banned `FAQPage`/`LearningResource` schemas while preserving visible FAQ UI).
  - **Sitemaps & Cache Revalidation (`backend/src/controllers/seoController.ts`, `scheduler.ts`):** Added split cached XML sitemaps (`/sitemap.xml`, `/sitemaps/pages.xml`, `/sitemaps/class-6..12.xml`, excluding noindex/draft/archived/deleted and broken parent chains), dynamic `/robots.txt` gated by `ALLOW_INDEXING`, interactive HTML `/sitemap`, admin "Regenerate Sitemap" action, LRU SSR page cache (TTL 300s, max 500 entries, `ETag` / `304`, `stale-while-revalidate`), and automatic `clearApiCache()` -> `POST /__revalidate` invalidation. Added `{ status, deletedAt, publishedAt }` compound MongoDB indexes verified via `explain()`.
  - **Performance & Security (`security.ts`, `BlockRenderer.tsx`, `HomeSections.tsx`, `Footer.tsx`):** Self-hosted Latin WOFF2 fonts with fallback metrics and `preload` tags. Scoped KaTeX CSS/fonts exclusively to `BlockRenderer` / chapter & exercise routes, removed `framer-motion` & `@radix-ui/react-accordion` from the critical Home path (replaced hero opacity gate & native `<details>` FAQ), lazy-loaded secondary routes (`dist/client/assets/index-CXlgpA-Q.js`: `149.32 kB` gzipped, `index-CfyHK5Bs.css`: `14.91 kB` gzipped), switched `VideoBlockRenderer` thumbnails to CSP-safe `i.ytimg.com` + `youtube-nocookie.com` + `<noscript>` fallback, and prevented dead 404 internal links in `Footer.tsx` and `SubjectsGridSection`. Configured Helmet CSP with SHA-256 hash for inline theme script (`CSP_MODE=report|enforce`), `nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
  - **Automated Verification & Audit (`scripts/seo-audit.ts`, `tests/seo.test.ts`, `tests/ssr.test.tsx`):** Verified `33/33` backend tests, `15/15` frontend tests (including zero React hydration warnings), and `npm run seo:audit` (`27` crawled pages & `26` sitemap URLs with `0` errors).

- **2026-11-27 · Phase 4:** Built complete, production-grade Administrative Platform at `/admin`:
  - **Storage & Security:** Implemented pluggable storage provider (`IStorageProvider`, `CloudinaryProvider` with automatic WebP transformation, `LocalDiskProvider` dev fallback). Enforced YouTube links only for video content (no direct video uploads). Added strict file magic-byte sniffing (`inspectFileMagicBytes`) and SVG XML sanitization (`sanitizeSvg`). Configured CSRF origin/referer and `X-Requested-With` header enforcement, plus `X-Robots-Tag: noindex, nofollow, noarchive` across all admin routes.
  - **Role-Based Permission Matrix & Guard Rails:** Implemented backend middleware (`requireAdminAuth`, `requireRole`) and frontend (`RoleRoute`):
    - `student`: No `/admin` access (redirected to `/`).
    - `editor`: Access `/admin`, create/edit draft and in-review content, upload media, submit for review. Cannot edit published content or publish/delete.
    - `admin`: Publish/schedule/archive content, delete media, bulk import, manage site settings, banners, homepage, messages, and students/editors.
    - `superadmin`: Manage admins/superadmins, full audit logs, hard deletion.
    - Guard rails: Users cannot modify their own role; the last superadmin cannot be demoted or deactivated.
  - **Custom Solution Block Editor:** Developed drag-and-drop block editor using `@dnd-kit/core` and `@dnd-kit/sortable` supporting all Phase 3 blocks: `text` (markdown + shortcuts), `math` (live KaTeX compilation & syntax check), `image` (Cloudinary URL, required alt text, width/height for zero CLS, caption), `table` (matrix editor), `video` (YouTube URL/ID parser with embedded preview), and `finalAnswer` (highlighted answer box).
  - **Publish Validation Engine:** Solution publish validator (`validateSolutionForPublish`) verifying LaTeX syntax via KaTeX compiler, required alt text and dimensions on images, 11-char YouTube IDs, mandatory final answer block, unique question numbers, and optimistic locking (`version` mismatch returns 409 Conflict).
  - **Revisions & Automated Scheduler:** Created `SolutionRevision` model with 20-revision history and one-click rollback snapshotting. Added `node-cron` background scheduler running every minute to auto-publish scheduled content and purge in-memory cache.
  - **Admin Navigation & Pages:** Built responsive `AdminLayout` (collapsible sidebar, dark mode toggle, cache purge, view site link), `DashboardPage` (metrics, pending review queue, recent activity), `ContentManagerPage` (syllabus tree, SERP snippet simulation via `GooglePreviewPanel`), `SolutionEditorPage`, `MediaLibraryPage` (gallery, alt editor, reference usage check), `ImportPage` (CSV/JSON templates, dry-run validator), `UsersPage` (role dialog, active toggle, token revocation), `SiteSettingsPage` (identity, registration toggle, popup config), `BannersPage` (live announcements), `HomepageConfigPage` (section reordering), `MessagesPage` (contact inbox), `SubscribersPage` (CSV export), and `AuditLogPage` (immutable security logs).
  - **Public Site Integration:** Dynamic announcement banners in `PublicLayout`, interactive `ContactPage` with honeypot bot trap, newsletter form in `Footer` wired to MongoDB, and responsive Cloudinary `srcSet` in `BlockRenderer`.
  - **Code Splitting & Testing:** Lazy-loaded entire `/admin` tree in Vite (`App.tsx`), keeping public student bundles lean. Added 19 comprehensive backend tests (`backend/tests/admin.test.ts`) covering permission matrix, publish validation, magic bytes, YouTube parsing, and contact/newsletter. Total backend tests: 29/29 passing; total frontend tests: 6/6 passing; all builds compile with 0 errors.

- **2026-11-27 · Phase 2 & 3:** Delivered complete backend database architecture, authentication, user actions, and full frontend content hierarchy with mathematical formula rendering and diagrams:
  - **Backend:** Connected MongoDB (`config/db.ts`), designed Mongoose models (`Board`, `ClassLevel`, `Subject`, `Chapter`, `Exercise`, `Solution`, `User`, `Bookmark`, `Progress`, `SiteSettings`), implemented controllers and routes (`authController`, `contentController`, `meController`), JWT cookie auth (`accessToken` & `refreshToken`), central error handler, and text search endpoint.
  - **Seed & Assets:** Created SVG vector diagrams (`factor-tree-140.svg`, `coulombs-law-charges.svg`), authored complete sample seed data for Class 10 Maths Ch 1 (Exercises 1.1 & 1.2), Class 10 Science Ch 1, and Class 12 Physics Ch 1. Added idempotent `seed:content` and `seed:content:clear` npm scripts.
  - **Frontend Content Hierarchy:** Built and mounted `AllClassesPage` (`/ncert-solutions`), `ClassDetailPage` (`/ncert-solutions/:classSlug`), `SubjectDetailPage` (`/ncert-solutions/:classSlug/:subjectSlug`), `ChapterDetailPage` (`/ncert-solutions/.../:chapterSlug`), and the core `ExerciseDetailPage` (`/ncert-solutions/.../:exerciseSlug`).
  - **Solution Block Renderer & Cards:** Implemented `BlockRenderer` supporting 6 content blocks: `text` (ReactMarkdown + remark-math + rehype-katex + rehype-sanitize), `math` (KaTeX display with horizontal scroll), `image` (accessible figure with click-to-zoom lightbox), `table` (responsive borders), `video` (YouTube facade with privacy-enhanced embed), and `finalAnswer` (emerald/primary summary card). Built `SolutionCard` with hints and common mistakes accordions, formulas strip, and bookmarking.
  - **Auth & 10s Modal:** Built `useAuthStore` and accessible `AuthModal` dialog with automatic 10-second non-blocking popup (sessionStorage once-per-session, 24h localStorage cooldown, disabled on auth/admin routes), wired to Navbar login/signup and user session menu.
  - **Search & Live Home:** Connected `SearchModal` command palette (Ctrl+K) to `/api/content/search` with keyboard navigation, and wired `HomeSections` popular chapters to live backend data.
  - **Testing & Verification:** Added 10 backend integration tests in `backend/tests/content.test.ts` (Vitest + Supertest) and 6 frontend unit tests in `frontend/src/components/content/BlockRenderer.test.tsx` (verifying KaTeX rendering, image alt text, and XSS sanitization). Both test suites, TypeScript builds, and oxlint linter pass with 0 errors.

- **2026-11-26 · Phase 1:** Implemented English-only design system (CSS variables + Tailwind v4 tokens, light/dark themes with no-flash head script and SSR-safe Zustand persistence), layout (`PublicLayout`, sticky blur `Navbar` with mega-menu & mobile drawer, `Footer` with 4 link columns & social icons, `SearchModal` command palette on Ctrl/Cmd+K grouped by Class/Subject/Chapter, `SEO`, `Breadcrumbs`, `ScrollToTop`, `SkeletonLoader`), all 10 Home page layers (Hero, Choose Your Class 6–12, Subjects grid, Class 10/12 Board Special strip, Popular Chapters, Why Overtake, animated Stats counters, Testimonials carousel, FAQ accordion + `FAQPage` JSON-LD, Newsletter CTA), routing placeholders for `/ncert-solutions/*`, `/search`, `/about`, `/contact`, `/privacy`, `/terms`, `/disclaimer`, and custom 404.
  - Files: `frontend/index.html`, `frontend/vite.config.ts`, `frontend/tsconfig.app.json`, `frontend/src/styles/tokens.css`, `frontend/src/index.css`, `frontend/src/data/{curriculum,homeContent}.ts`, `frontend/src/store/uiStore.ts`, `frontend/src/lib/cn.ts`, `frontend/src/layouts/PublicLayout.tsx`, `frontend/src/components/{BrandLogo,Breadcrumbs,Footer,Navbar,SEO,ScrollToTop,SearchModal,SkeletonLoader,SubjectIcon}.tsx`, `frontend/src/components/home/{HeroSection,HomeSections}.tsx`, `frontend/src/pages/{HomePage,ComingSoonPage,NotFoundPage}.tsx`, `frontend/src/{App,main}.tsx`.
- **2026-11-26 · Phase 0:** Monorepo scaffold in place. Backend: Express + CORS + dotenv with `/api/health` and `/api/message`, run via `tsx watch`. Frontend: Vite + React + TypeScript with dev proxy of `/api/*` to port 5000. README documents quick start.

## 12. Known issues, follow-ups & launch SEO checklist
### Known issues & follow-ups
- `PLACEHOLDER_STATS` and `PLACEHOLDER_TESTIMONIALS` in `frontend/src/data/homeContent.ts` are flagged `isPlaceholder: true` pending live student community metrics.
- Lighthouse CLI was not installed locally during verification (`msedge` Playwright + `@axe-core/playwright` + `web-vitals` instrumentation + `autocannon` load tests ran cleanly); run a live Google Lighthouse mobile & desktop audit against the deployed HTTPS domain in Chrome DevTools / Lighthouse CI prior to launch.
- Replace placeholder engagement proof (`PLACEHOLDER_STATS`, `PLACEHOLDER_TESTIMONIALS`, and sample `isSample: true` QOTD/quiz seeds) with verified editorial content and real student metrics over time.
- Upgrade `EmailGuardianVerifier` to a stronger verifiable parental-consent mechanism (e.g., Aadhaar/DigiLocker e-Sign or payment-token verification) when guided by legal counsel under India's DPDP Act rules.
- Optional future enhancements: Web Push notifications (opt-in study reminders), per-page generated OG images, and CDN / reverse-proxy HTML edge caching in front of Express.

### Launch SEO & Production Checklist (see README.md for full steps)
- Set production `SITE_URL=https://overtakeeducation.in`, `ALLOW_INDEXING=true`, `CSP_MODE=enforce`, strong random secrets (`JWT_*`, `REVALIDATE_SECRET`), `TRUST_PROXY=true` (both backend & frontend behind TLS proxy), `NODE_ENV=production` (`HttpOnly` + `Secure` + `SameSite=Lax` cookies), SMTP credentials, Cloudinary credentials, and `ERROR_REPORTING_DSN`.
- Complete legal review of `/privacy`, `/terms`, `/cookies`, `/parents`, `/disclaimer`, and toggle `GUARDIAN_CONSENT_REQUIRED=true` if advised by legal counsel.
- Verify `/api/ready`, `/robots.txt`, `/sitemap.xml`, `npm --prefix frontend run seo:audit`, Google Rich Results Test, and automated MongoDB Atlas Continuous Backup / `mongodump` snapshots.

## 13. Conventions
- Strict TypeScript, no `any`. ESLint (`oxlint`) must pass.
- Keep the monorepo layout, ports (3000 / 5000) and the `/api` prefix.
- Components small and reusable. Server state via TanStack Query, client state via Zustand.
- Validate all API input with zod. Never store tokens in localStorage. Never commit secrets.
- Every page uses the shared SEO component. One `<h1>` per page.
- Mobile-first, accessible (focus states, keyboard support, aria labels), respect `prefers-reduced-motion`.

## 14. How to update this file (end of every phase)
1. Change the status line at the top and the roadmap table.
2. Add a dated entry at the top of the Completed Work Log (what was built, key files).
3. Refresh the repository structure tree to match reality.
4. Update the API table, env variables and any new decisions or conventions.
5. Record known issues and set "Next: Phase N".
