import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import request from 'supertest'
import http from 'node:http'
import { act } from 'react'
import { DehydratedState, hydrate, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HelmetProvider } from 'react-helmet-async'
import { createMemoryRouter, matchRoutes, RouterProvider, type RouteObject } from 'react-router-dom'
import { createRoot, hydrateRoot } from 'react-dom/client'
import * as cheerio from 'cheerio'
import { createSsrServer } from '../server/index'
import { RedirectManager } from '../server/redirectManager'
import { renderPage } from '../src/entry-server'
import { createRoutes } from '../src/routes'
import {
  buildArticleSchema,
  buildBreadcrumbListSchema,
  buildOrganizationSchema,
  buildWebSiteSchema,
  safeJsonLdStringify,
} from '../src/lib/seo'

const MOCK_EXERCISE_PAYLOAD = {
  class: { _id: 'c10', level: 10, label: 'Class 10', slug: 'class-10', order: 5 },
  subject: { _id: 's1', name: 'Maths', slug: 'maths', classSlug: 'class-10', color: '#4F46E5', order: 1 },
  chapter: {
    _id: 'ch1',
    title: 'Real Numbers',
    slug: 'chapter-1-real-numbers',
    chapterNumber: 1,
    classSlug: 'class-10',
    subjectSlug: 'maths',
    summary: 'Euclid division lemma, fundamental theorem of arithmetic, and irrationality proofs.',
    keyPoints: ['Fundamental Theorem of Arithmetic'],
    order: 1,
    publishedAt: '2026-11-27T00:00:00.000Z',
    updatedAt: '2026-11-27T00:00:00.000Z',
  },
  exercise: {
    _id: 'ex1',
    title: 'Exercise 1.1',
    slug: 'exercise-1-1',
    exerciseNumber: '1.1',
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    description: 'Practice problems on prime factorization and HCF/LCM.',
    order: 1,
    publishedAt: '2026-11-27T00:00:00.000Z',
    contentUpdatedAt: '2026-11-27T12:00:00.000Z',
  },
  chapterExercises: [
    { title: 'Exercise 1.1', slug: 'exercise-1-1', exerciseNumber: '1.1', order: 1 },
  ],
  solutions: [
    {
      _id: 'sol1',
      exerciseId: 'ex1',
      questionNumber: 1,
      questionText: 'Express 140 as a product of its prime factors.',
      title: 'Express 140 as a product of its prime factors.',
      difficulty: 'easy',
      marks: 2,
      order: 1,
      blocks: [
        { type: 'text', markdown: 'Divide 140 successively by prime numbers starting from $2$.' },
        { type: 'math', latex: '140 = 2^2 \\times 5 \\times 7' },
        {
          type: 'image',
          src: '/sample-diagrams/factor-tree-140.svg',
          alt: 'Factor tree diagram for 140',
          width: 400,
          height: 260,
        },
        { type: 'finalAnswer', markdown: 'The prime factorization is $2^2 \\times 5 \\times 7$.' },
      ],
      solutionBlocks: [
        { type: 'text', markdown: 'Divide 140 successively by prime numbers starting from $2$.' },
        { type: 'math', latex: '140 = 2^2 \\times 5 \\times 7' },
        {
          type: 'image',
          src: '/sample-diagrams/factor-tree-140.svg',
          alt: 'Factor tree diagram for 140',
          width: 400,
          height: 260,
        },
        { type: 'finalAnswer', markdown: 'The prime factorization is $2^2 \\times 5 \\times 7$.' },
      ],
    },
  ],
  prevExercise: null,
  nextExercise: null,
  relatedChapters: [],
}

describe('Phase 5: SSR, SEO, Redirects, Cache, Security & Hydration', () => {
  let mockApiServer: http.Server
  let mockApiPort: number
  let prevEnv: NodeJS.ProcessEnv

  beforeAll(async () => {
    prevEnv = { ...process.env }

    mockApiServer = http.createServer((req, res) => {
      const urlPath = (req.url || '').split('?')[0]
      res.setHeader('Content-Type', 'application/json')

      if (urlPath === '/api/content/popular') {
        res.end(JSON.stringify({ data: [MOCK_EXERCISE_PAYLOAD.chapter] }))
        return
      }
      if (urlPath === '/api/content/site') {
        res.end(
          JSON.stringify({
            data: {
              sameAs: ['https://youtube.com/@overtakeeducation'],
              banners: [],
              homepage: { sections: [], stats: {}, faqs: [], testimonials: [] },
            },
          }),
        )
        return
      }
      if (
        urlPath ===
        '/api/content/classes/class-10/subjects/maths/chapters/chapter-1-real-numbers/exercises/exercise-1-1'
      ) {
        res.end(JSON.stringify({ data: MOCK_EXERCISE_PAYLOAD }))
        return
      }
      if (urlPath === '/api/content/classes/class-10/subjects/maths/chapters/archived-chapter') {
        res.statusCode = 410
        res.end(JSON.stringify({ error: 'Archived', gone: true }))
        return
      }
      if (urlPath.startsWith('/api/content/')) {
        res.statusCode = 404
        res.end(JSON.stringify({ error: 'Not found' }))
        return
      }
      if (urlPath === '/api/seo/redirects') {
        res.end(
          JSON.stringify({
            data: [
              {
                fromPath: '/old-step-1',
                toPath: '/old-step-2',
                statusCode: 301,
              },
              {
                fromPath: '/old-step-2',
                toPath: '/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1',
                statusCode: 301,
              },
              {
                fromPath: '/loop-a',
                toPath: '/loop-b',
                statusCode: 301,
              },
              {
                fromPath: '/loop-b',
                toPath: '/loop-a',
                statusCode: 301,
              },
              {
                fromPath: '/to-missing-target',
                toPath: '/ncert-solutions/does-not-exist',
                statusCode: 301,
              },
            ],
          }),
        )
        return
      }
      if (urlPath === '/api/seo/sitemap.xml') {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8')
        res.end(
          '<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://overtakeeducation.in/sitemaps/pages.xml</loc></sitemap></sitemapindex>',
        )
        return
      }
      if (urlPath === '/api/seo/sitemaps/pages.xml') {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8')
        res.end(
          '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://overtakeeducation.in/</loc></url></urlset>',
        )
        return
      }
      res.statusCode = 404
      res.end(JSON.stringify({ error: 'Unknown route' }))
    })

    await new Promise<void>((resolve) => {
      mockApiServer.listen(0, '127.0.0.1', () => {
        const addr = mockApiServer.address() as { port: number }
        mockApiPort = addr.port
        resolve()
      })
    })

    process.env.API_URL = `http://127.0.0.1:${mockApiPort}`
    process.env.SITE_URL = 'https://overtakeeducation.in'
    process.env.ALLOW_INDEXING = 'true'
    process.env.REVALIDATE_SECRET = 'test_revalidate_secret_xyz'
    process.env.CSP_MODE = 'enforce'
  })

  afterAll(async () => {
    process.env = prevEnv
    await new Promise<void>((resolve) => mockApiServer.close(() => resolve()))
  })

  it('renders exercise page HTML with H1, question text, KaTeX formulas, canonical, JSON-LD, and Open Graph tags', async () => {
    const { app } = await createSsrServer({
      isProd: false,
      renderOverride: renderPage,
    })

    const res = await request(app).get(
      '/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1',
    )

    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toContain('s-maxage=300')
    expect(res.headers['etag']).toBeDefined()

    const $ = cheerio.load(res.text)
    expect($('html').attr('lang')).toBe('en-IN')
    expect($('h1').length).toBe(1)
    expect($('h1').text()).toContain('Exercise 1.1: Real Numbers Solutions')
    expect(res.text).toContain('Express 140 as a product of its prime factors.')
    expect(res.text).toContain('katex')

    const canonical = $('head link[rel="canonical"]').attr('href')
    expect(canonical).toBe(
      'https://overtakeeducation.in/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1',
    )
    expect($('head title').first().text()).toContain('Exercise 1.1')
    expect($('head meta[name="description"]').attr('content')).toBeTruthy()
    expect($('head meta[property="og:locale"]').attr('content')).toBe('en_IN')
    expect($('head meta[property="og:type"]').attr('content')).toBe('article')

    const jsonLdScripts = $('script[type="application/ld+json"]')
      .map((_i, el) => JSON.parse($(el).html() || '{}'))
      .get()
    expect(jsonLdScripts.some((s: any) => s['@type'] === 'Article')).toBe(true)
    expect(jsonLdScripts.some((s: any) => s['@type'] === 'BreadcrumbList')).toBe(true)
    expect(jsonLdScripts.some((s: any) => s['@type'] === 'LearningResource')).toBe(false)
  })

  it('returns 404 for unknown slug and 410 for archived content, both with noindex', async () => {
    const { app } = await createSsrServer({
      isProd: false,
      renderOverride: renderPage,
    })

    const res404 = await request(app).get('/ncert-solutions/unknown-class-99')
    expect(res404.status).toBe(404)
    expect(res404.headers['x-robots-tag']).toContain('noindex')
    expect(res404.text).toContain('noindex')

    const res410 = await request(app).get(
      '/ncert-solutions/class-10/maths/archived-chapter',
    )
    expect(res410.status).toBe(410)
    expect(res410.headers['x-robots-tag']).toContain('noindex')
    expect(res410.text).toContain('410')
  })

  it('serves /admin as app shell with 200, noindex meta, and X-Robots-Tag header', async () => {
    const { app } = await createSsrServer({
      isProd: false,
      renderOverride: renderPage,
    })

    const res = await request(app).get('/admin')
    expect(res.status).toBe(200)
    expect(res.headers['x-robots-tag']).toContain('noindex')
    expect(res.text).toContain('<div id="root"></div>')
    expect(res.text).toContain('name="robots" content="noindex, nofollow"')
  })

  it('handles 301 Redirects, flattens chains, rejects loops, and refuses redirecting to 404', async () => {
    const rm = new RedirectManager(`http://127.0.0.1:${mockApiPort}`, 60)
    await rm.refresh(true)

    // Chain A -> B -> C flattened to A -> C
    expect(rm.lookup('/old-step-1')).toEqual({
      target: '/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1',
      statusCode: 301,
    })
    // Loop A <-> B rejected
    expect(rm.lookup('/loop-a')).toBeNull()

    const { app } = await createSsrServer({
      isProd: false,
      renderOverride: renderPage,
    })

    const resRedirect = await request(app).get('/old-step-1')
    expect(resRedirect.status).toBe(301)
    expect(resRedirect.headers['location']).toBe(
      '/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1',
    )

    // Trailing slash / uppercase URL normalization 301
    const resNorm = await request(app).get('/NCERT-Solutions/')
    expect(resNorm.status).toBe(301)
    expect(resNorm.headers['location']).toBe('/ncert-solutions')

    // Target that 404s should NOT issue a 301 redirect
    const resDeadTarget = await request(app).get('/to-missing-target')
    expect(resDeadTarget.status).toBe(404)
  })

  it('toggles /robots.txt and global X-Robots-Tag based on ALLOW_INDEXING and serves valid XML sitemaps', async () => {
    const { app } = await createSsrServer({
      isProd: false,
      renderOverride: renderPage,
    })

    process.env.ALLOW_INDEXING = 'true'
    const robotsAllow = await request(app).get('/robots.txt')
    expect(robotsAllow.status).toBe(200)
    expect(robotsAllow.text).toContain('Allow: /')
    expect(robotsAllow.text).toContain('Sitemap: https://overtakeeducation.in/sitemap.xml')

    process.env.ALLOW_INDEXING = 'false'
    const robotsDeny = await request(app).get('/robots.txt')
    expect(robotsDeny.status).toBe(200)
    expect(robotsDeny.text).toContain('Disallow: /')
    expect(robotsDeny.headers['x-robots-tag']).toContain('noindex')
    process.env.ALLOW_INDEXING = 'true'

    const sitemapRes = await request(app).get('/sitemap.xml')
    expect(sitemapRes.status).toBe(200)
    expect(sitemapRes.headers['content-type']).toContain('xml')
    expect(sitemapRes.text).toContain('<sitemapindex')
  })

  it('safely escapes </script> inside JSON-LD output and builds valid schema objects', () => {
    const schemas = [
      buildOrganizationSchema('https://overtakeeducation.in', ['https://youtube.com/@test']),
      buildWebSiteSchema('https://overtakeeducation.in'),
      buildBreadcrumbListSchema([{ label: 'Home', href: '/' }], '/', 'https://overtakeeducation.in'),
      buildArticleSchema({
        headline: 'Evil </script><script>alert(1)</script> Title',
        description: 'Desc & test <tag>',
        url: 'https://overtakeeducation.in/ch1',
      }),
    ]

    for (const s of schemas) {
      const serialized = safeJsonLdStringify(s)
      expect(serialized).not.toContain('</script>')
      expect(serialized).not.toContain('<script>')
      const parsed = JSON.parse(serialized)
      expect(parsed['@context']).toBe('https://schema.org')
    }
  })

  it('purges LRU cache on /__revalidate with right secret and rejects wrong secret', async () => {
    const { app, pageCache } = await createSsrServer({
      isProd: false,
      renderOverride: renderPage,
    })

    const hit1 = await request(app).get('/')
    expect(hit1.status).toBe(200)
    expect(hit1.headers['x-cache']).toBe('MISS')

    const hit2 = await request(app).get('/')
    expect(hit2.status).toBe(200)
    expect(hit2.headers['x-cache']).toBe('HIT')
    expect(pageCache.size).toBeGreaterThan(0)

    const badReval = await request(app)
      .post('/__revalidate')
      .set('x-revalidate-secret', 'wrong_secret')
    expect(badReval.status).toBe(403)

    const goodReval = await request(app)
      .post('/__revalidate')
      .set('x-revalidate-secret', 'test_revalidate_secret_xyz')
    expect(goodReval.status).toBe(200)
    expect(pageCache.size).toBe(0)
  })

  it('sets CSP, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy headers', async () => {
    const { app } = await createSsrServer({
      isProd: false,
      renderOverride: renderPage,
    })

    const res = await request(app).get('/')
    expect(res.headers['content-security-policy']).toBeDefined()
    expect(res.headers['content-security-policy']).toContain("frame-src https://www.youtube-nocookie.com")
    expect(res.headers['content-security-policy']).toContain("font-src 'self'")
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(res.headers['permissions-policy']).toContain('camera=()')
  })

  it('hydrates SSR home and exercise pages cleanly with zero React hydration warnings', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    // Test Home Page & Exercise Page hydration against exact SSR HTML
    for (const urlPath of [
      '/',
      '/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1',
    ]) {
      const ssr = await renderPage(urlPath)
      expect(ssr.statusCode).toBe(200)

      const container = document.createElement('div')
      container.innerHTML = ssr.html
      document.body.appendChild(container)

      const qc = new QueryClient({
        defaultOptions: { queries: { staleTime: 60_000, retry: false } },
      })
      hydrate(qc, ssr.dehydratedState as DehydratedState)

      const routes = createRoutes(qc)
      const lazyMatches = matchRoutes(routes, urlPath)?.filter(
        (m) => typeof m.route.lazy === 'function',
      )
      if (lazyMatches && lazyMatches.length > 0) {
        await Promise.all(
          lazyMatches.map(async (m) => {
            if (typeof m.route.lazy === 'function') {
              const mod = await m.route.lazy()
              Object.assign(m.route as RouteObject, { ...mod, lazy: undefined })
            }
          }),
        )
      }

      const router = createMemoryRouter(routes, {
        initialEntries: [urlPath],
        hydrationData: { loaderData: ssr.loaderData },
      })

      let root: ReturnType<typeof createRoot> | undefined
      await act(async () => {
        root = hydrateRoot(
          container,
          <HelmetProvider>
            <QueryClientProvider client={qc}>
              <RouterProvider router={router} />
            </QueryClientProvider>
          </HelmetProvider>,
        )
        await new Promise((r) => setTimeout(r, 30))
      })

      await act(async () => {
        root?.unmount()
      })
      container.remove()
    }

    const hydrationWarnings = consoleErrorSpy.mock.calls.filter((call) => {
      const msg = call.map(String).join(' ')
      return (
        msg.toLowerCase().includes('hydrat') ||
        msg.toLowerCase().includes('did not match')
      )
    })

    consoleErrorSpy.mockRestore()
    expect(hydrationWarnings).toEqual([])
  })
})
