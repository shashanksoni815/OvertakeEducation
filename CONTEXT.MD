# Overtake Education – CONTEXT.md

> **Purpose:** single source of truth for developers and AI coding assistants.
> **Rule:** read this file fully at the START of every phase and update it at the END of every phase.
> **Last updated:** 2026-11-26 · **Current status:** Phase 1 (Design system, layout, navbar, footer, home page) complete · Next: Phase 2

---

## 1. Project summary
Overtake Education is an Indian ed-tech platform. Goal: become India's biggest free learning platform.
First product: NCERT solutions for **CBSE** and **MP Board**, **Classes 6–12**, all subjects, in **English only** (Hindi-medium students are not a target).
Priority order: Class 10 and Class 12 first, then the rest.
Solutions include step-by-step working, formulas (KaTeX) and diagrams. The site is public (no login needed to read), SEO-first, fully dynamic with an admin panel, and designed so students return again and again.

## 2. Tech stack (decided)
| Layer | Choice |
|---|---|
| Frontend | React 18 (workspace uses React 19.3.1), Vite 8, TypeScript (TSX), React Router, TanStack Query, Tailwind CSS v4, Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-accordion`), Framer Motion, Zustand, react-helmet-async, KaTeX (Phase 3), lucide-react (no i18n library, English only) |
| Backend | Node.js, Express, TypeScript run with `tsx` |
| Database | MongoDB + Mongoose |
| Auth | JWT access + refresh tokens in httpOnly cookies, bcrypt, zod validation, optional Google OAuth |
| Uploads | multer + sharp (convert to WebP) |
| SEO | Server-side rendering (Vite SSR via Express) for public pages, planned for Phase 5. Admin stays client-rendered |

## 3. Repository structure

### Current (Phase 1 complete)
```text
OvertakeEducation/
├── frontend/                 # React + Vite + TypeScript (port 3000)
│   ├── index.html            # Google Fonts (Plus Jakarta Sans, Inter) + no-flash theme script
│   ├── vite.config.ts        # Vite + Tailwind v4 plugin, @/ alias, /api proxy to :5000
│   ├── tsconfig.app.json     # Strict TS config with @/* path alias
│   ├── package.json
│   └── src/
│       ├── components/
│       │   ├── home/
│       │   │   ├── HeroSection.tsx      # Hero banner, board/class chips, palette trigger, SVG preview
│       │   │   └── HomeSections.tsx     # Lazy-loaded below-the-fold sections (layers 2–10)
│       │   ├── BrandLogo.tsx            # Overtake.Edu SVG mark + wordmark
│       │   ├── Breadcrumbs.tsx          # Reusable accessible breadcrumb trail
│       │   ├── Footer.tsx               # Classes, Subjects, Company, Legal columns + social + newsletter
│       │   ├── Navbar.tsx               # Sticky blur navbar, mega menu, mobile drawer, theme toggle
│       │   ├── ScrollToTop.tsx          # Route scroll reset + floating back-to-top button
│       │   ├── SearchModal.tsx          # Ctrl/Cmd+K command palette grouped by Class/Subject/Chapter
│       │   ├── SEO.tsx                  # Shared react-helmet-async head/OG/Twitter/JSON-LD component
│       │   ├── SkeletonLoader.tsx       # Shimmer skeletons & HomeFoldSkeleton
│       │   └── SubjectIcon.tsx          # Subject-colored Lucide icon badges
│       ├── data/
│       │   ├── curriculum.ts            # Typed Boards, Classes (6–12), Subjects & color tokens
│       │   └── homeContent.ts           # Popular chapters, Why features, FAQs, flagged placeholders
│       ├── layouts/
│       │   └── PublicLayout.tsx         # Navbar + main + Footer + SearchModal + ScrollToTop + theme sync
│       ├── lib/
│       │   └── cn.ts                    # clsx + tailwind-merge utility
│       ├── pages/
│       │   ├── ComingSoonPage.tsx       # Route-aware placeholder pages with breadcrumbs & SEO
│       │   ├── HomePage.tsx             # Home page with WebSite & FAQPage JSON-LD + lazy fold
│       │   └── NotFoundPage.tsx         # Custom 404 page
│       ├── store/
│       │   └── uiStore.ts               # SSR-safe Zustand store (theme, board, class, search modal)
│       ├── styles/
│       │   └── tokens.css               # CSS variables for light/dark themes, brand & subject colors
│       ├── App.tsx                      # React Router layout routes & MotionConfig
│       ├── index.css                    # Tailwind v4 theme mapping & base styles
│       └── main.tsx                     # HelmetProvider + QueryClientProvider + BrowserRouter
├── backend/                  # Node.js + Express + TypeScript (port 5000)
│   ├── src/
│   │   ├── index.ts          # Server entry (Express, CORS, dotenv)
│   │   └── routes/
│   │       └── api.ts        # /api/health, /api/message
│   ├── tsconfig.json
│   ├── .env                  # PORT=5000
│   └── package.json          # dev (tsx watch), build (tsc), start (node)
├── CONTEXT.md                # this file
└── README.md
```

### Reusable components & mock-data files (Phase 1)
- Reusable components: `SEO`, `Breadcrumbs`, `ScrollToTop`, `BrandLogo`, `SubjectIcon`, `SkeletonBox` / `CardSkeleton` / `HomeFoldSkeleton`, `SearchModal`, `Navbar`, `Footer`, `PublicLayout`.
- Mock data (`frontend/src/data/`): `curriculum.ts` (boards, classes, subjects), `homeContent.ts` (popular chapters, features, FAQs, plus `PLACEHOLDER_STATS` and `PLACEHOLDER_TESTIMONIALS` flagged `isPlaceholder: true`).

### Planned additions (update the tree above as they are built)
- `frontend/src/{hooks,admin}`
- `backend/src/{config,models,controllers,middleware,services,utils,seed}`

## 4. Run commands, ports, environment
- Backend: `cd backend && npm run dev` → http://localhost:5000 (live reload via `tsx watch`)
- Frontend: `cd frontend && npm run dev` → http://localhost:3000 (`/api/*` proxied to :5000)
- Production: `npm run build` (+ `npm start` in backend)
- Env variables: see `backend/.env.example` once created (Phase 2). Never commit real secrets.

## 5. API reference (keep current)
| Method | Path | Notes | Phase |
|---|---|---|---|
| GET | /api/health | Health check | 0 |
| ANY | /api/message | Sample message endpoint | 0 |

## 6. Design system
Mood: energetic, trustworthy, youthful. Rounded cards, soft shadows, bold gradients, generous spacing, mobile-first, WCAG AA.

**Light theme:** background `#F8FAFF` · surface `#FFFFFF` · text `#0F172A` · muted `#64748B` · border `#E2E8F0`
**Dark theme:** background `#0B1020` · surface `#131A2E` · border `#243049` · text `#E5E7EB`

**Brand colors:** Primary Indigo `#4F46E5` (dark `#3730A3`, light `#EEF2FF`) · Violet `#7C3AED` · Accent Orange `#FF8A00` (CTAs) · Success Teal `#10B981` · Sky `#38BDF8` · Rose `#F43F5E`
**Hero gradient:** `linear-gradient(135deg, #4F46E5 0%, #7C3AED 55%, #FF8A00 130%)`

**Subject colors:** Maths `#4F46E5` · Science `#10B981` · Physics `#0EA5E9` · Chemistry `#F59E0B` · Biology `#22C55E` · English `#EC4899` · Hindi `#EF4444` · Social Science `#8B5CF6` · Sanskrit `#F97316` · Computer `#14B8A6`

**Fonts:** Plus Jakarta Sans (headings) · Inter (body)

## 7. Locked product decisions
1. All learning content is public. No login is required to read solutions.
2. Logged-out visitors see a login/signup modal **10 seconds** after landing (delay and on/off configurable from admin). Once per session, 24h cooldown after dismissal, never on /login, /signup, /admin. It must never block reading.
3. **No automated content pipeline.** No scraping of other platforms, no bulk auto-generated solutions. Solutions are written in original wording by people (admin block editor, CSV/JSON import) and reviewed before publishing.
4. NCERT textbooks are copyrighted. Do not copy text from other solution sites.
5. Public pages must be SEO-ready: unique titles/descriptions, canonical, Open Graph, JSON-LD, dynamic sitemap, clean URLs, image alt text. Write all frontend code **SSR-safe** (no `window`/`document`/`localStorage` at module scope or during render).
6. Placeholder stats and testimonials must be flagged as placeholders and never presented as real claims.
7. Boards: CBSE and MP Board. Classes 6–12.
8. **Language: English only.** No Hindi content, no EN/HI switcher, no i18n library, no Hindi font, no hreflang. Do not add `language` fields or bilingual (EN/HI) title fields to models. Write UI text and content directly in English.

## 8. Content hierarchy and URLs
Board → Class → Subject → Chapter → Exercise → Question/Solution
```text
/ncert-solutions
/ncert-solutions/class-10
/ncert-solutions/class-10/maths
/ncert-solutions/class-10/maths/chapter-1-real-numbers
/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1
```
Slugs: lowercase, hyphenated, unique.

## 9. Roadmap and status
| Phase | Scope | Status |
|---|---|---|
| 0 | Monorepo scaffold (Express + Vite, /api proxy) | ✅ Done |
| 1 | Design system, layout, navbar, footer, home page | ✅ Done |
| 2 | Database models, auth, login/signup popup (10s) | ⬜ Not started |
| 3 | Content hierarchy pages, solution page with KaTeX and diagrams | ⬜ Not started |
| 4 | Admin panel: block editor, uploads, workflow, settings | ⬜ Not started |
| 5 | SSR, sitemap, structured data, performance | ⬜ Not started |
| 6 | Engagement (streaks, bookmarks, PWA), polish, testing | ⬜ Not started |

## 10. Completed work log
Newest first. Each entry: date · phase · what was built · files added/changed · notes.

- **2026-11-26 · Phase 1:** Implemented English-only design system (CSS variables + Tailwind v4 tokens, light/dark themes with no-flash head script and SSR-safe Zustand persistence), layout (`PublicLayout`, sticky blur `Navbar` with mega-menu & mobile drawer, `Footer` with 4 link columns & social icons, `SearchModal` command palette on Ctrl/Cmd+K grouped by Class/Subject/Chapter, `SEO`, `Breadcrumbs`, `ScrollToTop`, `SkeletonLoader`), all 10 Home page layers (Hero, Choose Your Class 6–12, Subjects grid, Class 10/12 Board Special strip, Popular Chapters, Why Overtake, animated Stats counters, Testimonials carousel, FAQ accordion + `FAQPage` JSON-LD, Newsletter CTA), routing placeholders for `/ncert-solutions/*`, `/search`, `/about`, `/contact`, `/privacy`, `/terms`, `/disclaimer`, and custom 404.
  - Files: `frontend/index.html`, `frontend/vite.config.ts`, `frontend/tsconfig.app.json`, `frontend/src/styles/tokens.css`, `frontend/src/index.css`, `frontend/src/data/{curriculum,homeContent}.ts`, `frontend/src/store/uiStore.ts`, `frontend/src/lib/cn.ts`, `frontend/src/layouts/PublicLayout.tsx`, `frontend/src/components/{BrandLogo,Breadcrumbs,Footer,Navbar,SEO,ScrollToTop,SearchModal,SkeletonLoader,SubjectIcon}.tsx`, `frontend/src/components/home/{HeroSection,HomeSections}.tsx`, `frontend/src/pages/{HomePage,ComingSoonPage,NotFoundPage}.tsx`, `frontend/src/{App,main}.tsx`.
- **2026-11-26 · Phase 0:** Monorepo scaffold in place. Backend: Express + CORS + dotenv with `/api/health` and `/api/message`, run via `tsx watch`. Frontend: Vite + React + TypeScript with dev proxy of `/api/*` to port 5000. README documents quick start.

## 11. Known issues and pending items
- Navbar Login & Sign Up buttons use temporary no-op notice handlers with `TODO(Phase 2)` comments until Phase 2 auth is built.
- `PLACEHOLDER_STATS` and `PLACEHOLDER_TESTIMONIALS` in `frontend/src/data/homeContent.ts` are flagged `isPlaceholder: true` pending live backend metrics and verified student feedback.
- Newsletter forms in `HomeSections.tsx` and `Footer.tsx` are UI-only previews until backend mailing/endpoints are added.
- Production main JS bundle is ~580 kB (`HomeSections` already split to ~36 kB); further vendor chunking / SSR optimization is planned in Phase 5.
- `react-helmet-async` installed with `--legacy-peer-deps` due to React 19.3.1 in the workspace.

## 12. Conventions
- Strict TypeScript, no `any`. ESLint (`oxlint`) must pass.
- Keep the monorepo layout, ports (3000 / 5000) and the `/api` prefix.
- Components small and reusable. Server state via TanStack Query, client state via Zustand.
- Validate all API input with zod. Never store tokens in localStorage. Never commit secrets.
- Every page uses the shared SEO component. One `<h1>` per page.
- Mobile-first, accessible (focus states, keyboard support, aria labels), respect `prefers-reduced-motion`.

## 13. How to update this file (end of every phase)
1. Change the status line at the top and the roadmap table.
2. Add a dated entry at the top of the Completed Work Log (what was built, key files).
3. Refresh the repository structure tree to match reality.
4. Update the API table, env variables and any new decisions or conventions.
5. Record known issues and set "Next: Phase N".
