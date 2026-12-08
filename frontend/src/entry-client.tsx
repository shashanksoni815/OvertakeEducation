import { StrictMode } from 'react'
import { hydrate, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import { createBrowserRouter, matchRoutes, RouterProvider, type RouteObject } from 'react-router-dom'
import '@/index.css'
import { createRoutes } from '@/routes'

interface EmbeddedSsrPayload {
  queryState?: unknown
  loaderData?: Record<string, unknown>
}

declare global {
  interface Window {
    __REACT_QUERY_STATE__?: unknown
    __SITE_URL__?: string
  }
}

function readEmbeddedState(): EmbeddedSsrPayload {
  if (typeof document === 'undefined') return {}
  const el = document.getElementById('__REACT_QUERY_STATE__')
  if (!el?.textContent) return {}
  try {
    const parsed = JSON.parse(el.textContent)
    if (parsed && typeof parsed === 'object' && ('queryState' in parsed || 'loaderData' in parsed)) {
      return parsed as EmbeddedSsrPayload
    }
    return { queryState: parsed }
  } catch {
    return {}
  }
}

export async function resolveLazyRoutes(routes: RouteObject[], pathname: string): Promise<void> {
  const lazyMatches = matchRoutes(routes, pathname)?.filter(
    (m) => typeof m.route.lazy === 'function',
  )
  if (lazyMatches && lazyMatches.length > 0) {
    await Promise.all(
      lazyMatches.map(async (m) => {
        if (typeof m.route.lazy === 'function') {
          const routeModule = await m.route.lazy()
          Object.assign(m.route, { ...routeModule, lazy: undefined })
        }
      }),
    )
  }
}

async function bootstrapClient() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: 1,
      },
    },
  })

  const embedded = readEmbeddedState()
  const dehydratedState = embedded.queryState ?? window.__REACT_QUERY_STATE__
  if (dehydratedState) {
    hydrate(queryClient, dehydratedState)
  }

  const routes = createRoutes(queryClient)
  await resolveLazyRoutes(routes, window.location.pathname)

  const router = createBrowserRouter(routes, {
    hydrationData: embedded.loaderData ? { loaderData: embedded.loaderData } : undefined,
  })
  const rootElement = document.getElementById('root')!

  const app = (
    <StrictMode>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </HelmetProvider>
    </StrictMode>
  )

  // Public pages arrive pre-rendered via SSR (hydrateRoot);
  // App-shell routes (/admin, /login, etc.) mount cleanly with createRoot.
  if (rootElement.hasChildNodes()) {
    hydrateRoot(rootElement, app)
  } else {
    createRoot(rootElement).render(app)
  }
}

void bootstrapClient()
