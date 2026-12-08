export interface ViteManifestChunk {
  file: string
  name?: string
  src?: string
  isEntry?: boolean
  isDynamicEntry?: boolean
  imports?: string[]
  dynamicImports?: string[]
  css?: string[]
}

export type ViteManifest = Record<string, ViteManifestChunk>

export interface ResolvedRouteAssets {
  entryJs: string
  preloadScripts: string[]
  stylesheets: string[]
}

function collectChunkAssets(
  chunkKey: string,
  manifest: ViteManifest,
  visited: Set<string>,
  scripts: Set<string>,
  cssFiles: Set<string>,
  includeRootJs: boolean,
): void {
  if (visited.has(chunkKey)) return
  visited.add(chunkKey)

  const chunk = manifest[chunkKey]
  if (!chunk) return

  if (includeRootJs && chunk.file) {
    scripts.add(`/${chunk.file.replace(/^\/+/, '')}`)
  }

  if (Array.isArray(chunk.css)) {
    for (const cssPath of chunk.css) {
      cssFiles.add(`/${cssPath.replace(/^\/+/, '')}`)
    }
  }

  if (Array.isArray(chunk.imports)) {
    for (const impKey of chunk.imports) {
      collectChunkAssets(impKey, manifest, visited, scripts, cssFiles, true)
    }
  }
}

export function resolveAssetsFromManifest(
  manifest: ViteManifest,
  matchedRouteFileIds: string[] = [],
  entryKey = 'index.html',
): ResolvedRouteAssets {
  const entryChunk = manifest[entryKey]
  const entryJs = entryChunk?.file ? `/${entryChunk.file.replace(/^\/+/, '')}` : '/src/entry-client.tsx'

  // Vite already injects entry CSS and entry static imports into dist/client/index.html.
  // Mark them as visited so we only emit additional route-specific CSS & modulepreloads (e.g. KaTeX CSS).
  const visited = new Set<string>()
  const entryCss = new Set<string>(
    (entryChunk?.css || []).map((c) => `/${c.replace(/^\/+/, '')}`),
  )
  const entryImports = new Set<string>(entryChunk?.imports || [])
  visited.add(entryKey)
  for (const imp of entryImports) visited.add(imp)

  const scripts = new Set<string>()
  const cssFiles = new Set<string>()

  for (const routeKey of matchedRouteFileIds) {
    collectChunkAssets(routeKey, manifest, visited, scripts, cssFiles, true)
  }

  scripts.delete(entryJs)
  for (const css of entryCss) cssFiles.delete(css)

  return {
    entryJs,
    preloadScripts: Array.from(scripts),
    stylesheets: Array.from(cssFiles),
  }
}

export function buildAssetHeadTags(assets: ResolvedRouteAssets): string {
  const cssTags = assets.stylesheets
    .map((href) => `<link rel="stylesheet" href="${href}" />`)
    .join('\n    ')
  const preloadTags = assets.preloadScripts
    .map((href) => `<link rel="modulepreload" crossorigin href="${href}" />`)
    .join('\n    ')
  return [cssTags, preloadTags].filter(Boolean).join('\n    ')
}
