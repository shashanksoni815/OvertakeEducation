import type { ViteManifest } from './manifestAssets.ts'

export interface GeneratedSsrResult {
  html: string
  headTags: string
  htmlAttributes: string
  dehydratedState: unknown
  loaderData?: Record<string, unknown>
  statusCode: number
  noindex: boolean
  matchedRouteFileIds: string[]
}

export interface GeneratedProdBundle {
  indexHtml: string
  manifest: ViteManifest
  renderPage: (url: string) => Promise<GeneratedSsrResult>
}

export async function loadGeneratedProdBundle(): Promise<GeneratedProdBundle | null> {
  return null
}
