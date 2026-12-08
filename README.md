# Overtake Education - Fullstack Monorepo

Overtake Education is an Indian ed-tech platform with the goal of becoming India's biggest free learning platform, starting with high-quality NCERT solutions for CBSE and MP Board (Classes 6–12).

- **Frontend**: React 19, Vite 8 SSR + Express v5, TypeScript, React Router v7 Data Router, TanStack Query, Tailwind CSS v4, Radix UI, Zustand, KaTeX, react-helmet-async, @dnd-kit, self-hosted Latin WOFF2 fonts (port 3000)
- **Backend**: Node.js, Express, TypeScript run with `tsx`, MongoDB + Mongoose, JWT cookie auth, bcrypt, zod validation, Cloudinary, node-cron (port 5000)

---

## Project Structure

```text
OvertakeEducation/
├── frontend/                 # Express SSR + React + Vite + TypeScript (port 3000)
│   ├── server/               # SSR server, RedirectManager, Vite manifest asset resolver, Helmet CSP/security headers
│   ├── scripts/              # seo-audit.ts (crawler checking status codes, H1, canonicals, meta, JSON-LD & sitemap)
│   ├── tests/                # ssr.test.tsx (SSR, 404/410, 301 redirects, cache revalidation, security, hydration)
│   ├── public/
│   │   ├── fonts/            # Self-hosted Latin WOFF2 fonts (Inter, Plus Jakarta Sans)
│   │   ├── sample-diagrams/  # SVG diagrams (factor tree, Coulomb's law)
│   │   └── manifest.webmanifest
│   └── src/
│       ├── admin/            # Lazy-loaded client-rendered Admin Panel (/admin, noindex)
│       ├── components/       # BlockRenderer (KaTeX CSS scoped), SolutionCard, HeroSection, HomeSections, Navbar, Footer, SEO
│       ├── hooks/            # useContent, useUserData
│       ├── lib/              # api.ts (SSR-safe fetch + 404/410), seo.ts (canonicals, JSON-LD)
│       ├── pages/            # Public hierarchy pages, HtmlSitemapPage (/sitemap), SearchPage, AuthShellPage, NotFoundPage
│       ├── store/            # authStore, uiStore (skipHydration for SSR)
│       ├── entry-client.tsx  # hydrateRoot + React Router data router hydration
│       ├── entry-server.tsx  # renderToPipeableStream SSR + React Query dehydration
│       └── routes.tsx        # Shared React Router v7 routes + loaders + lazy splitting
│       └── package.json
│
├── backend/                  # Node.js + Express + TypeScript (port 5000)
│   ├── src/
│   │   ├── config/           # MongoDB connection
│   │   ├── controllers/      # auth, content, seo (sitemaps/redirects), admin*, publicInteraction
│   │   ├── middleware/       # JWT auth, adminAuth (role matrix, CSRF protection, noindex) & errorHandler
│   │   ├── models/           # Mongoose schemas + compound SEO/publish indexes + Redirect & SiteSettings
│   │   ├── routes/           # /api/auth, /api/content, /api/seo, /api/admin, /api/contact, /api/newsletter
│   │   ├── services/         # scheduler.ts (cron publisher + SSR /__revalidate trigger) & storage/
│   │   ├── seed/             # contentSeed.ts & clearSeed.ts
│   │   ├── utils/            # publishValidator.ts, fileSecurity.ts, youtube.ts, cloudinary.ts, auditLogger.ts
│   │   └── types/            # blocks.ts
│   ├── tests/                # content.test.ts, admin.test.ts, seo.test.ts (Supertest + Vitest)
│   └── package.json
│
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

Configure production environment variables before go-live:
- `frontend/.env`: `PORT=3000`, `SITE_URL`, `API_URL`, `REVALIDATE_SECRET`, `ALLOW_INDEXING=true`, `CSP_MODE=enforce`, `TRUST_PROXY=true`
- `backend/.env`: `SITE_URL`, `SSR_REVALIDATE_URL`, `REVALIDATE_SECRET`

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
