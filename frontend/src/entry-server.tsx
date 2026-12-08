import { PassThrough } from 'node:stream'
import { dehydrate, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToPipeableStream } from 'react-dom/server'
import { HelmetProvider, type HelmetServerState } from 'react-helmet-async'
import {
  createStaticHandler,
  createStaticRouter,
  StaticRouter,
  StaticRouterProvider,
} from 'react-router-dom'
import { createRoutes, type RouteStatusMeta } from '@/routes'
import { ServerErrorPage } from '@/pages/ServerErrorPage'
import { setSsrFetchContext } from '@/lib/api'

export interface RenderResult {
  html: string
  headTags: string
  htmlAttributes: string
  dehydratedState: unknown
  loaderData: Record<string, unknown>
  statusCode: number
  noindex: boolean
  matchedRouteFileIds: string[]
}

function renderReactToStringAsync(element: React.ReactElement): Promise<string> {
  return new Promise((resolve, reject) => {
    let html = ''
    const stream = new PassThrough()
    stream.on('data', (chunk: Buffer | string) => {
      html += typeof chunk === 'string' ? chunk : chunk.toString('utf8')
    })
    stream.on('end', () => resolve(html))
    stream.on('error', reject)

    const { pipe } = renderToPipeableStream(element, {
      onAllReady() {
        pipe(stream)
      },
      onShellError(err) {
        reject(err)
      },
      onError(err) {
        // Log non-fatal stream errors
        console.error('SSR stream error:', err)
      },
    })
  })
}

function resolveMatchedRouteChunkIds(pathname: string): string[] {
  const lower = pathname.toLowerCase()
  if (lower === '/' || lower === '') return ['src/pages/HomePage.tsx']
  if (lower === '/ncert-solutions') return ['src/pages/AllClassesPage.tsx']
  if (lower === '/sitemap') return ['src/pages/HtmlSitemapPage.tsx']
  if (lower === '/search') return ['src/pages/SearchPage.tsx']
  if (lower === '/contact') return ['src/pages/ContactPage.tsx']
  if (/^\/ncert-solutions\/[^/]+$/.test(lower)) return ['src/pages/ClassDetailPage.tsx']
  if (/^\/ncert-solutions\/[^/]+\/[^/]+$/.test(lower)) return ['src/pages/SubjectDetailPage.tsx']
  if (/^\/ncert-solutions\/[^/]+\/[^/]+\/[^/]+$/.test(lower)) {
    return ['src/pages/ChapterDetailPage.tsx', 'src/components/content/BlockRenderer.tsx']
  }
  if (/^\/ncert-solutions\/[^/]+\/[^/]+\/[^/]+\/[^/]+$/.test(lower)) {
    return ['src/pages/ExerciseDetailPage.tsx', 'src/components/content/BlockRenderer.tsx']
  }
  return []
}

export async function renderPage(url: string): Promise<RenderResult> {
  setSsrFetchContext(true)
  try {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: false,
      },
    },
  })

  const routes = createRoutes(queryClient)
  const { query, dataRoutes } = createStaticHandler(routes)

  // Build standard Fetch Request for StaticHandler (anonymous, no user headers/cookies!)
  const siteUrl = (
    process.env.SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
  ).replace(/\/+$/, '')
  const normalizedUrl = url.startsWith('http') ? url : new URL(url.startsWith('/') ? url : `/${url}`, siteUrl).toString()
  const fetchRequest = new Request(normalizedUrl, { method: 'GET' })

  const context = await query(fetchRequest)

  if (context instanceof Response) {
    return {
      html: '',
      headTags: '',
      htmlAttributes: 'lang="en-IN"',
      dehydratedState: {},
      loaderData: {},
      statusCode: context.status,
      noindex: context.status >= 400,
      matchedRouteFileIds: [],
    }
  }

  let statusCode = context.statusCode || 200
  let noindex = false

  // Extract loader status & noindex metadata
  if (context.loaderData) {
    for (const val of Object.values(context.loaderData)) {
      if (val && typeof val === 'object') {
        const meta = val as RouteStatusMeta
        if (meta.httpStatus && meta.httpStatus >= 400) {
          statusCode = meta.httpStatus
        }
        if (meta.noindex) {
          noindex = true
        }
      }
    }
  }

  // Also check uncaught loader errors -> HTTP 500
  if (context.errors && Object.keys(context.errors).length > 0) {
    statusCode = 500
    noindex = true
  }

  const router = createStaticRouter(dataRoutes, context)
  const helmetContext: { helmet?: HelmetServerState } = {}

  const appElement =
    statusCode >= 500 ? (
      <HelmetProvider context={helmetContext}>
        <QueryClientProvider client={queryClient}>
          <StaticRouter location="/500">
            <ServerErrorPage />
          </StaticRouter>
        </QueryClientProvider>
      </HelmetProvider>
    ) : (
      <HelmetProvider context={helmetContext}>
        <QueryClientProvider client={queryClient}>
          <StaticRouterProvider router={router} context={context} />
        </QueryClientProvider>
      </HelmetProvider>
    )

  const html = await renderReactToStringAsync(appElement)

  const { helmet } = helmetContext
  let headTags = helmet
    ? [
        helmet.title.toString(),
        helmet.priority.toString(),
        helmet.meta.toString(),
        helmet.link.toString(),
        helmet.script.toString(),
      ]
        .filter(Boolean)
        .join('\n    ')
    : ''

  let bodyHtml = html
  if (!headTags) {
    // React 19 hoists <title>, <meta>, and <link> elements to the beginning of the Fizz stream
    const leadingHeadMatch = bodyHtml.match(
      /^(?:\s*(?:<title\b[^>]*>[\s\S]*?<\/title>|<(?:meta|link)\b[^>]*\/?>))+/i,
    )
    if (leadingHeadMatch) {
      headTags = leadingHeadMatch[0].trim()
      bodyHtml = bodyHtml.slice(leadingHeadMatch[0].length)
    }
  }

  const htmlAttributes = helmet?.htmlAttributes?.toString() || 'lang="en-IN"'
  const parsedUrl = new URL(normalizedUrl)

  return {
    html: bodyHtml,
    headTags,
    htmlAttributes,
    dehydratedState: dehydrate(queryClient),
    loaderData: (context.loaderData || {}) as Record<string, unknown>,
    statusCode,
    noindex: noindex || statusCode >= 400,
    matchedRouteFileIds: resolveMatchedRouteChunkIds(parsedUrl.pathname),
  }
  } finally {
    setSsrFetchContext(false)
  }
}
