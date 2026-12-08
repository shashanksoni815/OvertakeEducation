# Overtake Education - Fullstack Monorepo

Overtake Education is an Indian ed-tech platform with the goal of becoming India's biggest free learning platform, starting with high-quality NCERT solutions for CBSE and MP Board (Classes 6–12).

- **Frontend**: React 19, Vite 8 SSR + Express v5, TypeScript, React Router v7 Data Router, TanStack Query, Tailwind CSS v4, Radix UI, Zustand, KaTeX, react-helmet-async, @dnd-kit, `vite-plugin-pwa` (Workbox prompt SW), `web-vitals`, self-hosted Latin WOFF2 fonts (port 3000)
- **Backend**: Node.js, Express, TypeScript (`tsx`), MongoDB + Mongoose, JWT cookie auth (`tokenVersion` revocation), bcrypt, zod validation, Cloudinary, `nodemailer`, `pino` structured logs, `node-cron`, `playwright-core` PDF option (port 5000)

---

## Project Structure

```text
OvertakeEducation/
├── frontend/                 # Express SSR + React + Vite + TypeScript (port 3000)
│   ├── server/               # SSR server, RedirectManager, Vite manifest asset resolver, Helmet CSP (worker-src/manifest-src)
│   ├── scripts/              # seo-audit.ts (crawler checking status codes, H1, canonicals, meta, JSON-LD & sitemap)
│   ├── e2e/                  # Playwright desktop + mobile E2E + Axe-core accessibility suite
│   ├── tests/                # ssr.test.tsx, partA.test.tsx, partB.test.tsx (Supertest + Vitest + cheerio)
│   ├── public/
│   │   ├── fonts/            # Self-hosted Latin WOFF2 fonts (Inter, Plus Jakarta Sans)
│   │   ├── sample-diagrams/  # SVG diagrams (factor tree, Coulomb's law)
│   │   └── manifest.webmanifest
│   └── src/
│       ├── admin/            # Lazy-loaded client-rendered Admin Panel (/admin, noindex) + anonymous analytics cards
│       ├── components/       # BlockRenderer (KaTeX CSS scoped), SolutionCard, PWA install/update prompt, QuestionOfTheDay, ChapterQuiz, AuthModal
│       ├── hooks/            # useContent, useUserData, useAnalyticsBeacon (sendBeacon + web-vitals)
│       ├── lib/              # api.ts (SSR-safe fetch + 404/410), seo.ts (canonicals, JSON-LD), recentViewsLocal.ts
│       ├── pages/            # Public hierarchy, DashboardPage (/dashboard), OfflinePage (/offline), LegalPages (/privacy,/terms,/cookies,/parents), AccountActionPages, SearchPage, NotFoundPage
│       ├── store/            # authStore (PWA runtime cache clear on logout), uiStore (skipHydration), pwaStore
│       ├── entry-client.tsx  # hydrateRoot + React Router data router hydration
│       ├── entry-server.tsx  # renderToPipeableStream SSR + React Query dehydration
│       └── routes.tsx        # Shared React Router v7 routes + loaders + lazy splitting
│
├── backend/                  # Node.js + Express + TypeScript (port 5000)
│   ├── src/
│   │   ├── config/           # MongoDB connection
│   │   ├── constants/        # badges.ts (11 private badges)
│   │   ├── controllers/      # auth, content, quiz, analytics, me (export/delete), seo, admin*, examDate, publicInteraction
│   │   ├── middleware/       # JWT auth, adminAuth (role matrix, CSRF, noindex) & errorHandler
│   │   ├── models/           # Core content + User, Bookmark, Progress, UserBadge, RecentView, QuizQuestion, DailyQuestion*, ExamDate, PageViewDaily, WebVitalsDaily
│   │   ├── routes/           # /api/auth, /api/content, /api/quiz, /api/analytics, /api/seo, /api/admin, /api/me, /api/contact, /api/newsletter
│   │   ├── services/         # scheduler.ts (cron publisher, 30d cleanup), emailService, guardianVerifier, streakService, progressService, pdfService, accountService, storage/
│   │   ├── seed/             # contentSeed.ts, quizSeed.ts & clearSeed.ts
│   │   ├── utils/            # publishValidator, quizValidator, fileSecurity, youtube, cloudinary, auditLogger, logger (pino)
│   │   └── types/            # blocks.ts
│   └── tests/                # content.test.ts, admin.test.ts, seo.test.ts, partA.test.ts, partB.test.ts
│
├── scripts/                  # load-test.ts (autocannon SSR benchmark) & backup-mongo.ts (portable EJSON backup/restore)
├── docs/                     # mongodb-backup-restore.md
├── .github/workflows/ci.yml  # CI pipeline (build, lint, unit tests, Playwright E2E)
├── docker-compose.yml        # Production Docker multi-service orchestration (MongoDB, backend + Chromium, frontend SSR)
├── package.json              # Root scripts: check, test:e2e, load-test
├── CONTEXT.md                # Single source of truth & completed work log
└── README.md
```

---

## Quick Start

### 1. Database & Backend

Ensure MongoDB is running locally on port 27017:

```bash
cd backend
npm run dev
```

- Server: [http://localhost:5000](http://localhost:5000)
- Health check: [http://localhost:5000/api/health](http://localhost:5000/api/health)
- Content API: [http://localhost:5000/api/content/classes](http://localhost:5000/api/content/classes)

#### Seed Sample Content
Populate verified sample curriculum data (Class 10 Maths Ch 1 Exercises 1.1 & 1.2, Class 10 Science Ch 1, and Class 12 Physics Ch 1):
```bash
npm run seed:content
```
To reset sample data:
```bash
npm run seed:content:clear
```

#### Run Backend Tests
```bash
npm test
```

### 2. Frontend (SSR Dev & Production)

In a separate terminal:

```bash
cd frontend
npm run dev
```

- Web App (SSR with Vite HMR): [http://localhost:3000](http://localhost:3000)
- Sitemap Index: [http://localhost:3000/sitemap.xml](http://localhost:3000/sitemap.xml) · HTML Sitemap: [http://localhost:3000/sitemap](http://localhost:3000/sitemap)
- All `/api/*` and dev `/uploads/*` requests proxy automatically to port 5000.

#### Run Frontend Tests, Lint & SEO Audit
```bash
npm test
npm run lint
npm run seo:audit
```

#### Build & Run Production SSR
```bash
# Inside backend/
npm run build && npm run start

# Inside frontend/ (builds dist/client + dist/server and starts Express SSR on :3000)
npm run build && npm run start
```

#### Full Workspace Checks, E2E, Load Testing & Docker
```bash
# Run full typecheck/build, lint, and backend + frontend Vitest suites from repo root
npm run check

# Run Playwright Desktop + Mobile E2E & Axe accessibility tests (against live :3000 + :5000)
npm run test:e2e

# Run autocannon uncached & LRU-cached SSR load test
npm run load-test

# Launch multi-container stack (MongoDB, backend with Chromium, frontend SSR)
docker compose up --build
```

Backup and disaster recovery procedures (Atlas Cloud Backup, `mongodump`, and portable JSON backup/restore via `scripts/backup-mongo.ts`) are documented in [docs/mongodb-backup-restore.md](docs/mongodb-backup-restore.md).

---

## Production Deployment Checklist

Before switching DNS or opening indexing in production:

1. **HTTPS & Proxy Headers (`TRUST_PROXY`)**:
   - Terminate TLS at your reverse proxy / load balancer (Nginx, Cloudflare, Render/Fly/ALB) and forward `X-Forwarded-Proto` and `X-Forwarded-For`.
   - Set `TRUST_PROXY=true` in both `backend/.env` (required for `express-rate-limit` client IP parsing behind SSR `/api` proxy) and `frontend/.env` (required for HTTP→HTTPS 301 canonicalization).
2. **Cookies & Auth Secrets**:
   - Set `NODE_ENV=production` on the backend so JWT `accessToken` (`HttpOnly`, `SameSite=Lax`, `Secure`, `Max-Age=900`) and `refreshToken` (`HttpOnly`, `SameSite=Lax`, `Secure`, `Max-Age=604800`) cookies require HTTPS.
   - Generate unique 32+ char secrets for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `REVALIDATE_SECRET`; store all credentials in your hosting secret manager, never in git.
3. **CORS & Canonical Origins**:
   - Set `SITE_URL` (`https://overtakeeducation.in`), optional `CANONICAL_HOST=overtakeeducation.in`, `CLIENT_URL` (exact origin match for Express CORS), `API_URL` (internal backend address), and `SSR_REVALIDATE_URL` in sync across services.
4. **Indexing Gate (`ALLOW_INDEXING`) & CSP (`CSP_MODE`)**:
   - Keep `ALLOW_INDEXING=false` on staging/preview environments (enforces `Disallow: /` and `X-Robots-Tag: noindex, nofollow`); set `ALLOW_INDEXING=true` only in production.
   - Set `CSP_MODE=enforce` in `frontend/.env` (allows `worker-src 'self'`, `manifest-src 'self'`, Cloudinary images, and `youtube-nocookie.com`).
5. **Media Storage, Email & Minors Settings**:
   - Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CLOUDINARY_UPLOAD_FOLDER`.
   - Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` for transactional verification, password reset, newsletter double opt-in, and guardian consent emails (if omitted, `ConsoleEmailProvider` logs messages to stdout).
   - Configure `GUARDIAN_CONSENT_REQUIRED` (`false` by default; toggle `true` when verified guardian-consent gate is legally required) and complete qualified legal counsel review for all `[LEGAL REVIEW REQUIRED]` callouts on `/privacy`, `/terms`, `/cookies`, `/parents`, `/disclaimer`.
6. **Observability & Readiness**:
   - Point container/load-balancer readiness probes to `GET /api/ready` (`200` only when MongoDB is connected) and liveness probes to `GET /api/health`.
   - Set `LOG_LEVEL=info` and optional `ERROR_REPORTING_DSN` for scrubbed JSON error webhook alerts.

---

## Content Hierarchy & URLs
- `/ncert-solutions` - Overview of all classes (6–12) with board toggle
- `/ncert-solutions/class-10` - Class 10 subjects and popular chapters
- `/ncert-solutions/class-10/maths` - Class 10 Maths chapter directory
- `/ncert-solutions/class-10/maths/chapter-1-real-numbers` - Chapter overview, key points & exercises
- `/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1` - Step-by-step solutions with KaTeX formulas and SVG diagrams
- `/contact` - Student inquiry and feedback form (with honeypot bot trap)

---

## Admin Workspace (`/admin`)

The admin panel is code-split and protected by server-side role validation:
- **Roles**:
  - `student`: Standard learner (redirected to `/` if attempting to enter `/admin`)
  - `editor`: Draft/Review content, upload media, submit for publication
  - `admin`: Publish/schedule content, delete media, bulk CSV/JSON import, site settings, banners, messages, user management
  - `superadmin`: Admin & superadmin management, hard deletion, immutable security audit logs
- **Capabilities**:
  - **Custom Block Editor**: Drag-and-drop sortable blocks (`text`, `math` with live KaTeX compiler, `image` with required alt text, `table` matrix, `video` YouTube embed, `finalAnswer`)
  - **Publish Validation**: Verifies LaTeX syntax, alt text, image dimensions, YouTube ID format, and mandatory final answers before publishing
  - **Revisions & Rollback**: Automatic 20-revision history tracking with pre-restore snapshots
  - **Media Library**: Automatic WebP conversion, Cloudinary upload with local disk dev fallback, and reference-protected deletion
  - **Automated Publishing**: Minute-interval cron scheduler checking scheduled items and purging in-memory API cache
  - **Security & SEO**: State-changing CSRF protection (`X-Requested-With` header check), and strict `noindex, nofollow` on all admin endpoints and pages
