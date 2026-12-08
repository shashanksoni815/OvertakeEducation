# Overtake Education – CONTEXT.md

> **Purpose:** single source of truth for developers and AI coding assistants.
> **Rule:** read this file fully at the START of every phase and update it at the END of every phase.
> **Last updated:** 2026-12-02 · **Current status:** Phase 5 (Express + Vite SSR, technical SEO, sitemaps, structured data, redirects, security headers, performance) complete · Next: Phase 6 (Engagement features, PWA, polish, testing)

---

## 1. Project summary
Overtake Education is an Indian ed-tech platform. Goal: become India's biggest free learning platform.
First product: NCERT solutions for **CBSE** and **MP Board**, **Classes 6–12**, all subjects, in **English only** (Hindi-medium students are not a target).
Priority order: Class 10 and Class 12 first, then the rest.
Solutions include step-by-step working, formulas (KaTeX) and diagrams. The site is public (no login needed to read), SEO-first, fully dynamic with an admin panel, and designed so students return again and again.

## 2. Tech stack (decided)
| Layer | Choice |
|---|---|
| Frontend | React 19 (`^19.3.1`), Vite 8, TypeScript (TSX), React Router v7 Data Router (`createStaticHandler` / `createBrowserRouter`), TanStack Query (`dehydrate` / `HydrationBoundary`), Tailwind CSS v4, Radix UI (`@radix-ui/react-dialog`), Zustand (`skipHydration` for SSR), react-helmet-async, KaTeX + react-markdown + remark-math + rehype-katex + rehype-sanitize, lucide-react, self-hosted `@fontsource/inter` & `@fontsource/plus-jakarta-sans` (no i18n library, English only) |
| Backend | Node.js, Express, TypeScript run with `tsx` |
| Database | MongoDB + Mongoose |
| Auth | JWT access + refresh tokens in httpOnly cookies, bcrypt, zod validation, optional Google OAuth |
| Uploads | Cloudinary primary storage with local disk dev fallback (`multer` + `sharp` WebP conversion) |
| SEO & SSR | Custom Express v5 + Vite SSR server (`frontend/server/`), LRU HTML page cache + `/__revalidate`, XML sitemaps + HTML `/sitemap`, `Redirect` 301 manager, `Organization`/`WebSite`/`BreadcrumbList`/`Article` JSON-LD, Helmet security headers & SHA-256 CSP |

## 3. Repository structure

### Current (Phases 1–5 complete)
```text
OvertakeEducation/
├── frontend/                 # Express + Vite SSR + React + TypeScript (port 3000)
│   ├── index.html            # Self-hosted WOFF2 preloads, manifest/icons, SSR <!--app-head/html/state--> markers, no-flash theme script
│   ├── vite.config.ts        # Vite + Tailwind v4 plugin, @/ alias, ssr.noExternal (react-helmet-async), Vitest jsdom config
│   ├── tsconfig.app.json     # Strict TS config with @/* path alias & jest-dom types
│   ├── package.json          # scripts: dev, build (client+server), start (--prod), lint, test, seo:audit
│   ├── server/               # Express v5 SSR server & middleware
│   │   ├── index.ts          # Vite dev middleware / prod static + SSR render, /api proxy to :5000, sitemap/robots routes, LRU cache, /__revalidate
│   │   ├── manifestAssets.ts # Vite manifest CSS/preload resolver (injects KaTeX CSS on chapter/exercise routes)
│   │   ├── redirectManager.ts# Cached Phase 4 Redirect map with chain flattening, loop rejection, 404 target guard & URL normalization
│   │   └── security.ts       # Helmet headers, Permissions-Policy, inline theme script SHA-256 CSP (report/enforce)
│   ├── scripts/
│   │   └── seo-audit.ts      # Live crawler checking status codes, single H1, meta tags, canonicals, JSON-LD & sitemap parity
│   ├── tests/
│   │   └── ssr.test.tsx      # 9 SSR/HTTP/hydration/security/redirect/cache integration tests (Supertest + Vitest + cheerio)
│   ├── public/
│   │   ├── fonts/            # Self-hosted Latin WOFF2 fonts (Inter 400/600/700, Plus Jakarta Sans 700/800)
│   │   ├── sample-diagrams/  # SVG diagrams (factor-tree-140.svg, coulombs-law-charges.svg)
│   │   ├── manifest.webmanifest
│   │   └── *.png / *.svg     # og-default.png (1200x630), icon-192.png, icon-512.png, apple-touch-icon.png, favicon.svg
│   └── src/
│       ├── admin/            # Lazy-loaded Admin Panel (/admin, /admin/*)
│       ├── components/
│       │   ├── home/         # HeroSection & HomeSections (native <details> FAQ, API-gated live subject links)
│       │   ├── content/      # BlockRenderer (KaTeX CSS scoped here, YouTube facade, image priority/lazy) & SolutionCard
│       │   └── ...           # AuthModal, BrandLogo, Breadcrumbs, Footer, Navbar, ScrollToTop, SearchModal, SEO, AnnouncementBanner
│       ├── lib/
│       │   ├── api.ts        # Fetch client (5s SSR timeout, setSsrFetchContext for tests, fetchWithNotFound 404/410)
│       │   └── seo.ts        # SITE_URL canonicals, word-boundary meta truncation, Cloudinary OG transform, JSON-LD builders
│       ├── pages/            # HomePage, AllClassesPage, ClassDetailPage, SubjectDetailPage, ChapterDetailPage, ExerciseDetailPage, HtmlSitemapPage (/sitemap), SearchPage (/search), AuthShellPage, ServerErrorPage, ComingSoonPage, NotFoundPage (404 & 410 Gone)
│       ├── store/            # authStore, uiStore (persist skipHydration: true for deterministic SSR)
│       ├── entry-client.tsx  # resolveLazyRoutes + HydrationBoundary + RouterProvider + hydrateRoot
│       ├── entry-server.tsx  # createStaticHandler + StaticRouterProvider + renderToPipeableStream + React 19 <head> tag extraction
│       ├── routes.tsx        # Shared React Router v7 Data Router tree with loaders & route.lazy splitting
│       └── App.tsx           # Client SPA fallback entry
├── backend/                  # Node.js + Express + TypeScript (port 5000)
│   ├── src/
│   │   ├── controllers/      # authController, contentController (404 vs 410), seoController (sitemaps, redirects, sitemap-tree), admin*, publicInteractionController
│   │   ├── models/           # Board, ClassLevel, Subject, Chapter, Exercise, Solution, SolutionRevision, Redirect, Media, User, SiteSettings (sameAs, ogDefaultImage), Banner, HomepageConfig, ContactMessage, Subscriber, AuditLog, Bookmark, Progress (with compound SEO/publish indexes)
│   │   ├── routes/           # /api/auth, /api/content, /api/seo, /api/admin (+ /sitemap/regenerate, /clear-cache), /api/me, /api/contact, /api/newsletter
│   │   ├── services/         # scheduler.ts (cron + clearApiCache -> invalidateSitemapCache & POST /__revalidate) & storage/
│   │   └── seed/             # contentSeed.ts & clearSeed.ts
│   └── tests/                # content.test.ts (10), admin.test.ts (19), seo.test.ts (4)
├── CONTEXT.md                # Single source of truth
└── README.md
```

## 4. Run commands, ports, environment
- Backend Dev: `cd backend && npm run dev` → http://localhost:5000 (live reload via `tsx watch`)
- Frontend SSR Dev: `cd frontend && npm run dev` → http://localhost:3000 (Express + Vite middleware SSR with HMR, `/api/*` and dev `/uploads/*` proxied to :5000)
- Backend Seed / Clear: `cd backend && npm run seed:content` / `npm run seed:content:clear`
- Production Build: `npm --prefix backend run build && npm --prefix frontend run build` (`dist/client` + `dist/server`)
- Production Start: `npm --prefix backend run start` + `npm --prefix frontend run start` (`--prod` SSR server on :3000)
- Tests & Audit: `npm --prefix backend test`, `npm --prefix frontend test`, `npm --prefix frontend run lint`, `npm --prefix frontend run seo:audit`
- Key Phase 5 env vars:
  - `frontend/.env`: `PORT=3000`, `SITE_URL`, `API_URL=http://127.0.0.1:5000`, `REVALIDATE_SECRET`, `ALLOW_INDEXING` (`false` staging / `true` prod), `CSP_MODE` (`report` dev / `enforce` prod), `PAGE_CACHE_TTL_SECONDS`, `PAGE_CACHE_MAX_ENTRIES`, `TRUST_PROXY`
  - `backend/.env`: add `SITE_URL`, `SSR_REVALIDATE_URL`, `REVALIDATE_SECRET` alongside `PORT`, `MONGODB_URI`, JWT secrets, Cloudinary credentials

## 5. API reference (current)
| Method | Path | Notes | Phase |
|---|---|---|---|
| GET | /api/health | Health check | 0 |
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

**Light theme:** background `#F8FAFF` · surface `#FFFFFF` · text `#0F172A` · muted `#64748B` · border `#E2E8F0`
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
| 6 | Engagement (streaks, bookmarks, PWA), polish, testing | ⬜ Not started |

## 11. Completed work log
Newest first. Each entry: date · phase · what was built · files added/changed · notes.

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
- Lighthouse CLI was not installed locally during Phase 5 verification (only Edge was present); run a live Lighthouse & Core Web Vitals check in CI or Chrome DevTools against a seeded production build (`ALLOW_INDEXING=true CSP_MODE=enforce`) before DNS cutover.
- `VideoObject` JSON-LD on video-embedded solution pages is intentionally omitted until solution videos have dedicated watch descriptions/upload dates and can be verified in Google Rich Results Test.
- Per-page custom Open Graph image generation (`ogImage` automation) and external CDN / edge reverse-proxy caching (Cloudflare / Nginx in front of Express) are deferred post-Phase 5.
- Scheduled automated backups and full end-to-end engagement features (streaks, offline PWA caching) belong to Phase 6.

### Launch SEO checklist (before switching DNS / indexing live)
- Set production `SITE_URL=https://overtakeeducation.in`, `ALLOW_INDEXING=true`, `CSP_MODE=enforce`, and a strong `REVALIDATE_SECRET` in both `backend/.env` and `frontend/.env`.
- Set `TRUST_PROXY=true` in `frontend/.env` behind TLS termination so HTTPS/canonical host 301s inspect `X-Forwarded-Proto` accurately.
- Verify `/robots.txt` returns `Allow: /` + `Sitemap: https://overtakeeducation.in/sitemap.xml` and `/sitemap.xml` serves HTTPS URLs with 0 broken links via `npm --prefix frontend run seo:audit`.
- Validate `Organization`, `WebSite`, `BreadcrumbList`, and `Article` schemas in Google Rich Results Test and submit `/sitemap.xml` in Google Search Console.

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
