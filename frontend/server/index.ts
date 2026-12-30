import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import express, { type Express, type Request, type Response, type NextFunction } from 'express'
import compression from 'compression'
import { LRUCache } from 'lru-cache'
import { createProxyMiddleware } from 'http-proxy-middleware'
import type { ViteDevServer } from 'vite'
import { applySecurityMiddleware, extractInlineScriptSha256Hashes } from './security.ts'
import { RedirectManager } from './redirectManager.ts'
import {
  buildAssetHeadTags,
  resolveAssetsFromManifest,
  type ViteManifest,
} from './manifestAssets.ts'
import { loadGeneratedProdBundle } from './prodBundle.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')

const envFilePath = path.join(ROOT_DIR, '.env')
if (fs.existsSync(envFilePath)) {
  dotenv.config({ path: envFilePath })
}

interface CachedPageEntry {
  html: string
  etag: string
  statusCode: number
}

export interface CreateSsrServerOptions {
  isProd?: boolean
  rootDir?: string
  renderOverride?: (url: string) => Promise<{
    html: string
    headTags: string
    htmlAttributes: string
    dehydratedState: unknown
    loaderData?: Record<string, unknown>
    statusCode: number
    noindex: boolean
    matchedRouteFileIds: string[]
  }>
}

function safeJsonSerialize(obj: unknown): string {
  return JSON.stringify(obj ?? {})
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function parseTrustProxy(val?: string): boolean | number | string {
  if (!val || val === 'false') return false
  if (val === 'true') return true
  const asNum = Number(val)
  if (!Number.isNaN(asNum)) return asNum
  return val
}

function isAppShellPath(pathname: string): boolean {
  const lower = pathname.toLowerCase()
  return (
    lower === '/admin' ||
    lower.startsWith('/admin/') ||
    lower === '/dashboard' ||
    lower.startsWith('/dashboard/') ||
    lower.startsWith('/print/') ||
    lower === '/login' ||
    lower === '/signup' ||
    lower === '/account' ||
    lower === '/verify-email' ||
    lower === '/forgot-password' ||
    lower === '/reset-password' ||
    lower === '/guardian-consent' ||
    lower === '/newsletter-confirm' ||
    lower === '/unsubscribe' ||
    lower === '/preview' ||
    lower.startsWith('/preview/')
  )
}

function isNonCacheablePath(pathname: string): boolean {
  const lower = pathname.toLowerCase()
  return (
    isAppShellPath(lower) ||
    lower === '/search' ||
    lower === '/offline' ||
    lower === '/404' ||
    lower === '/500'
  )
}

function hasFileExtension(pathname: string): boolean {
  if (pathname === '/' || pathname.toLowerCase().endsWith('/index.html')) return false
  const lastSegment = pathname.split('/').pop() || ''
  return /\.[a-zA-Z0-9]{1,8}$/.test(lastSegment)
}

/**
 * Serves base64-embedded build files. Hashed /assets are immutable; s-maxage lets
 * Vercel's CDN cache every file so the function rarely serves them twice.
 */
function createEmbeddedStaticMiddleware(files: Record<string, string>) {
  const decoded = new Map<string, Buffer>()
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    const encoded = Object.prototype.hasOwnProperty.call(files, req.path) ? files[req.path] : undefined
    if (encoded === undefined) return next()
    let body = decoded.get(req.path)
    if (!body) {
      body = Buffer.from(encoded, 'base64')
      decoded.set(req.path, body)
    }
    const isServiceWorker = req.path === '/sw.js' || req.path.startsWith('/workbox-')
    res.setHeader(
      'Cache-Control',
      req.path.startsWith('/assets/')
        ? 'public, max-age=31536000, s-maxage=31536000, immutable'
        : isServiceWorker
          ? 'public, max-age=0, must-revalidate'
          : 'public, max-age=3600, s-maxage=86400',
    )
    res.type(path.extname(req.path))
    res.send(body)
  }
}

function isIndexingAllowed(): boolean {
  if (process.env.ALLOW_INDEXING === 'true') return true
  if (process.env.ALLOW_INDEXING === 'false') return false
  return process.env.NODE_ENV === 'production'
}

export async function createSsrServer(options: CreateSsrServerOptions = {}): Promise<{
  app: Express
  vite?: ViteDevServer
  redirectManager: RedirectManager
  pageCache: LRUCache<string, CachedPageEntry>
}> {
  const rootDir = options.rootDir || ROOT_DIR
  const isProd =
    options.isProd ??
    (process.env.NODE_ENV === 'production' ||
      Boolean(process.env.VERCEL) ||
      process.argv.includes('--prod'))
  const siteUrl = (
    process.env.SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
  ).replace(/\/+$/, '')
  const apiUrl = (process.env.BACKEND_URL || process.env.API_URL || 'http://127.0.0.1:5000').replace(
    /\/+$/,
    '',
  )
  const canonicalHost = process.env.CANONICAL_HOST?.trim().toLowerCase() || ''
  const cspMode =
    (process.env.CSP_MODE as 'report' | 'enforce') || (isProd ? 'enforce' : 'report')
  const pageCacheTtlMs = Math.max(1, Number(process.env.PAGE_CACHE_TTL_SECONDS) || 300) * 1000
  const pageCacheMax = Math.max(10, Number(process.env.PAGE_CACHE_MAX_ENTRIES) || 500)

  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY))

  const generatedBundle = isProd && !options.renderOverride ? await loadGeneratedProdBundle() : null

  // Load base template early so we can extract exact inline script SHA-256 hash for CSP
  let rawTemplate = generatedBundle?.indexHtml || ''
  if (!rawTemplate) {
    const templatePath = isProd
      ? path.join(rootDir, 'dist', 'client', 'index.html')
      : path.join(rootDir, 'index.html')
    rawTemplate = fs.existsSync(templatePath)
      ? fs.readFileSync(templatePath, 'utf8')
      : fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
  }
  const scriptHashes = extractInlineScriptSha256Hashes(rawTemplate)

  // Security headers & CSP
  applySecurityMiddleware(app, { isProd, cspMode, scriptHashes })

  // Gzip / Brotli HTTP compression
  app.use(compression())

  // Enforce X-Robots-Tag: noindex, nofollow globally when ALLOW_INDEXING is false
  app.use((_req: Request, res: Response, next: NextFunction) => {
    if (!isIndexingAllowed()) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    }
    next()
  })

  // Proxy /api and /uploads (local-disk media fallback) to backend on :5000
  app.use(
    createProxyMiddleware({
      target: apiUrl,
      changeOrigin: true,
      pathFilter: ['/api', '/uploads'],
      xfwd: true,
    }),
  )

  const pageCache = new LRUCache<string, CachedPageEntry>({
    max: pageCacheMax,
    ttl: pageCacheTtlMs,
  })
  const redirectManager = new RedirectManager(apiUrl, 60)

  // Internal cache revalidation endpoint called by backend on content publish/unpublish/delete/slug-change
  app.post('/__revalidate', express.json(), async (req: Request, res: Response) => {
    const expectedSecret = process.env.REVALIDATE_SECRET || 'overtake_revalidate_secret_dev'
    const providedHeader =
      (req.headers['x-revalidate-secret'] as string | undefined) ||
      req.headers.authorization?.replace(/^Bearer\s+/i, '') ||
      ''

    const expectedBuf = Buffer.from(expectedSecret)
    const providedBuf = Buffer.from(providedHeader)
    const isValid =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf)

    if (!isValid) {
      res.status(403).json({ error: 'Forbidden: Invalid revalidate secret' })
      return
    }

    pageCache.clear()
    redirectManager.invalidate()
    await redirectManager.refresh(true)
    res.json({ revalidated: true, clearedAt: new Date().toISOString() })
  })

  // Sitemaps proxied from backend XML generators
  const handleSitemapProxy = async (backendPath: string, res: Response) => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5000)
    try {
      const upstreamUrl = new URL(backendPath, apiUrl).toString()
      const upstream = await fetch(upstreamUrl, { signal: controller.signal })
      const body = await upstream.text()
      res.status(upstream.status)
      res.setHeader(
        'Content-Type',
        upstream.headers.get('content-type') || 'application/xml; charset=utf-8',
      )
      res.setHeader('Cache-Control', 'public, max-age=300')
      res.send(body)
    } catch {
      res.status(502).type('text/plain').send('Failed to fetch sitemap from upstream API')
    } finally {
      clearTimeout(timer)
    }
  }

  app.get('/sitemap.xml', (_req, res) => {
    void handleSitemapProxy('/api/seo/sitemap.xml', res)
  })
  app.get('/sitemaps/pages.xml', (_req, res) => {
    void handleSitemapProxy('/api/seo/sitemaps/pages.xml', res)
  })
  app.get(/^\/sitemaps\/class-(\d+\.xml)$/, (req, res) => {
    const fileSuffix = req.params[0]
    void handleSitemapProxy(`/api/seo/sitemaps/class-${fileSuffix}`, res)
  })

  // Dynamic /robots.txt
  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=60')
    if (!isIndexingAllowed()) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow')
      res.send('User-agent: *\nDisallow: /\n')
      return
    }
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api',
        'Disallow: /dashboard',
        'Disallow: /account',
        'Disallow: /login',
        'Disallow: /signup',
        'Disallow: /print',
        'Disallow: /preview',
        'Disallow: /verify-email',
        'Disallow: /forgot-password',
        'Disallow: /reset-password',
        'Disallow: /guardian-consent',
        'Disallow: /newsletter-confirm',
        'Disallow: /unsubscribe',
        '',
        `Sitemap: ${siteUrl}/sitemap.xml`,
        '',
      ].join('\n'),
    )
  })

  let vite: ViteDevServer | undefined
  let manifest: ViteManifest = {}
  let prodRenderFn: CreateSsrServerOptions['renderOverride'] | undefined

  if (!isProd && !options.renderOverride) {
    const { createServer } = await import('vite')
    vite = await createServer({
      root: rootDir,
      server: { middlewareMode: true },
      appType: 'custom',
    })
    app.use(vite.middlewares)
  } else if (isProd) {
    // Vercel: built client files ride inside the function bundle (see scripts/prepare-vercel.mjs)
    if (generatedBundle?.staticFiles) {
      app.use(createEmbeddedStaticMiddleware(generatedBundle.staticFiles))
    }
    const clientDistDir = path.join(rootDir, 'dist', 'client')
    const assetsDir = path.join(clientDistDir, 'assets')
    if (fs.existsSync(assetsDir)) {
      app.use(
        '/assets',
        express.static(assetsDir, {
          immutable: true,
          maxAge: '1y',
          fallthrough: false,
        }),
      )
    }
    const fontsDir = path.join(clientDistDir, 'fonts')
    if (fs.existsSync(fontsDir)) {
      app.use(
        '/fonts',
        express.static(fontsDir, {
          immutable: true,
          maxAge: '1y',
        }),
      )
    }
    app.use(
      express.static(clientDistDir, {
        index: false,
        maxAge: '1h',
      }),
    )

    if (generatedBundle) {
      manifest = generatedBundle.manifest
      prodRenderFn = generatedBundle.renderPage
    } else {
      const manifestPath = path.join(clientDistDir, '.vite', 'manifest.json')
      if (fs.existsSync(manifestPath)) {
        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as ViteManifest
      }
      const serverEntryPath = path.join(rootDir, 'dist', 'server', 'entry-server.js')
      if (fs.existsSync(serverEntryPath) && !options.renderOverride) {
        const { pathToFileURL } = await import('node:url')
        const mod = await import(/* @vite-ignore */ pathToFileURL(serverEntryPath).href)
        prodRenderFn = mod.renderPage
      }
    }
  } else {
    // Test mode with static public folder
    app.use(express.static(path.join(rootDir, 'public'), { index: false }))
  }

  // SSR & Redirect Catch-all Handler
  app.use(async (req: Request, res: Response) => {
    const requestId = crypto.randomBytes(6).toString('hex')
    const originalUrl = req.originalUrl || '/'

    // Ignore static asset misses cleanly with 404
    if (hasFileExtension(req.path)) {
      res.status(404).type('text/plain').send('Not Found')
      return
    }

    try {
      // 1. Canonical protocol / host / path normalization -> 301 Redirect
      const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim()
      if (isProd && siteUrl.startsWith('https://') && forwardedProto === 'http') {
        res.redirect(301, `${siteUrl}${originalUrl}`)
        return
      }

      if (canonicalHost && req.hostname && req.hostname.toLowerCase() !== canonicalHost) {
        const proto = siteUrl.startsWith('https://') ? 'https' : req.protocol
        res.redirect(301, `${proto}://${canonicalHost}${originalUrl}`)
        return
      }

      const queryIdx = originalUrl.indexOf('?')
      const rawPath = queryIdx >= 0 ? originalUrl.slice(0, queryIdx) : originalUrl
      const rawSearch = queryIdx >= 0 ? originalUrl.slice(queryIdx) : ''
      const normalizedPath = redirectManager.normalizePath(rawPath)

      if (rawPath !== normalizedPath) {
        res.redirect(301, `${normalizedPath}${rawSearch}`)
        return
      }

      // 2. Phase 4 Redirects Lookup (flattened chains, loop-free, no redirect to 404)
      await redirectManager.refresh()
      const redirectHit = redirectManager.lookup(normalizedPath)
      if (redirectHit) {
        // Verify redirect target does not 404/410 before issuing 301
        let targetStatus = 200
        try {
          const checkFn =
            options.renderOverride ??
            prodRenderFn ??
            (vite
              ? ((await vite.ssrLoadModule('/src/entry-server.tsx')).renderPage as NonNullable<
                CreateSsrServerOptions['renderOverride']
              >)
              : undefined)
          if (checkFn) {
            const targetResult = await checkFn(redirectHit.target)
            targetStatus = targetResult.statusCode
          }
        } catch {
          targetStatus = 500
        }

        if (targetStatus >= 200 && targetStatus < 400) {
          res.redirect(redirectHit.statusCode || 301, redirectHit.target)
          return
        }
        // If target itself 404s, do not redirect to a dead URL; let normal SSR serve 404.
      }

      // 3. App-shell only routes (/admin/*, /account, /login, /signup, /preview/*)
      if (isAppShellPath(normalizedPath)) {
        let shellHtml = rawTemplate
        if (vite) {
          shellHtml = await vite.transformIndexHtml(originalUrl, rawTemplate)
        } else if (isProd) {
          const assets = resolveAssetsFromManifest(manifest, [])
          const assetTags = buildAssetHeadTags(assets)
          if (assetTags) {
            shellHtml = shellHtml.replace('<!--app-head-->', `${assetTags}\n    <!--app-head-->`)
          }
        }
        shellHtml = shellHtml
          .replace(
            '<!--app-head-->',
            `<title>Overtake Education</title>\n    <meta name="robots" content="noindex, nofollow" />\n    <meta name="overtake-site-url" content="${escapeAttr(siteUrl)}" />`,
          )
          .replace('<!--app-html-->', '')
          .replace('<!--app-state-->', '')

        res.status(200)
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.setHeader('X-Robots-Tag', 'noindex, nofollow')
        res.setHeader('Cache-Control', 'no-store')
        res.send(shellHtml)
        return
      }

      // 4. Serve from LRU Page Cache for eligible anonymous public pages
      const cacheKey = normalizedPath
      const canCache = !isNonCacheablePath(normalizedPath)
      if (canCache) {
        const cached = pageCache.get(cacheKey)
        if (cached) {
          if (req.headers['if-none-match'] === cached.etag) {
            res.status(304).end()
            return
          }
          res.status(cached.statusCode)
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.setHeader(
            'Cache-Control',
            'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
          )
          res.setHeader('ETag', cached.etag)
          res.setHeader('X-Cache', 'HIT')
          res.send(cached.html)
          return
        }
      }

      // 5. Execute SSR Render
      const renderFn =
        options.renderOverride ??
        prodRenderFn ??
        ((await vite!.ssrLoadModule('/src/entry-server.tsx')).renderPage as NonNullable<
          CreateSsrServerOptions['renderOverride']
        >)

      const rendered = await renderFn(originalUrl)
      let template = rawTemplate
      if (vite) {
        template = await vite.transformIndexHtml(originalUrl, rawTemplate)
      }

      let headInject = rendered.headTags
      if (isProd) {
        const assets = resolveAssetsFromManifest(manifest, rendered.matchedRouteFileIds)
        const assetTags = buildAssetHeadTags(assets)
        headInject = [assetTags, headInject].filter(Boolean).join('\n    ')
      }

      headInject = `${headInject}\n    <meta name="overtake-site-url" content="${escapeAttr(siteUrl)}" />`

      const serializedState = safeJsonSerialize({
        queryState: rendered.dehydratedState,
        loaderData: rendered.loaderData,
      })
      const stateScript = `<script id="__REACT_QUERY_STATE__" type="application/json">${serializedState}</script>`

      let finalHtml = template
        .replace(/<html\b[^>]*>/i, `<html ${rendered.htmlAttributes || 'lang="en-IN"'}>`)
        .replace('<!--app-head-->', headInject)
        .replace('<!--app-html-->', rendered.html)
        .replace('<!--app-state-->', stateScript)

      if (rendered.noindex || !isIndexingAllowed()) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow')
      }

      if (canCache && rendered.statusCode === 200 && !rendered.noindex) {
        const etag = `"${crypto.createHash('sha256').update(finalHtml).digest('hex').slice(0, 20)}"`
        pageCache.set(cacheKey, { html: finalHtml, etag, statusCode: 200 })
        res.setHeader('ETag', etag)
        res.setHeader(
          'Cache-Control',
          'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
        )
        res.setHeader('X-Cache', 'MISS')
      } else {
        res.setHeader('Cache-Control', 'no-store')
      }

      res.status(rendered.statusCode).setHeader('Content-Type', 'text/html; charset=utf-8').send(finalHtml)
    } catch (err) {
      if (vite && err instanceof Error) {
        vite.ssrFixStacktrace(err)
      }
      console.error(`[SSR Error req=${requestId}]`, err)

      res.status(500)
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.setHeader('X-Robots-Tag', 'noindex, nofollow')
      res.setHeader('Cache-Control', 'no-store')
      res.send(
        `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>500 — Server Error | Overtake Education</title></head><body style="font-family:system-ui,sans-serif;padding:3rem;text-align:center;"><h1>500 — Temporary Server Error</h1><p>Please try again shortly. Request ID: ${requestId}</p><p><a href="/">Back to Home</a></p></body></html>`,
      )
    }
  })

  return { app, vite, redirectManager, pageCache }
}

// Start HTTP listener when executed directly as standalone server (not inside Vercel serverless)
const isMainModule =
  !process.env.VERCEL &&
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() ===
    path.resolve(fileURLToPath(import.meta.url)).toLowerCase()

if (isMainModule) {
  const port = Number(process.env.PORT) || 3000
  createSsrServer()
    .then(({ app }) => {
      app.listen(port, () => {
        console.log(`⚡ Overtake Education SSR server running at http://localhost:${port}`)
      })
    })
    .catch((err) => {
      console.error('Failed to start SSR server:', err)
      process.exit(1)
    })
}

// Default Express export for Vercel Services (`framework: "express"`)
const vercelApp = express()
let cachedAppPromise: Promise<Express> | null = null

vercelApp.use((req: Request, res: Response, next: NextFunction) => {
  if (!cachedAppPromise) {
    cachedAppPromise = createSsrServer().then(({ app }) => app)
  }
  cachedAppPromise.then((innerApp) => innerApp(req, res, next)).catch((err) => {
    cachedAppPromise = null
    next(err)
  })
})

export default vercelApp
