import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND_DIR = path.resolve(__dirname, '..')
const DIST_CLIENT = path.join(FRONTEND_DIR, 'dist', 'client')
const PUBLIC_DIR = path.join(FRONTEND_DIR, 'public')

const indexHtmlPath = path.join(DIST_CLIENT, 'index.html')
const manifestPath = path.join(DIST_CLIENT, '.vite', 'manifest.json')
const serverEntryPath = path.join(FRONTEND_DIR, 'dist', 'server', 'entry-server.js')

if (!fs.existsSync(indexHtmlPath) || !fs.existsSync(manifestPath) || !fs.existsSync(serverEntryPath)) {
  throw new Error('Missing built client/server artifacts in dist/. Run "npm run build" first.')
}

// 1. Copy built Vite client assets & PWA worker files into public/ for Vercel CDN edge serving
//    (Explicitly DO NOT copy dist/client/index.html so HTML routes hit Express SSR!)
const distAssets = path.join(DIST_CLIENT, 'assets')
const publicAssets = path.join(PUBLIC_DIR, 'assets')
if (fs.existsSync(distAssets)) {
  fs.rmSync(publicAssets, { recursive: true, force: true })
  fs.cpSync(distAssets, publicAssets, { recursive: true })
}

for (const entry of fs.readdirSync(DIST_CLIENT)) {
  if (entry === 'sw.js' || entry.startsWith('workbox-') || entry.startsWith('registerSW')) {
    fs.copyFileSync(path.join(DIST_CLIENT, entry), path.join(PUBLIC_DIR, entry))
  }
}

// 2. Embed index.html + Vite manifest and statically re-export dist/server/entry-server.js
//    so Vercel serverless NFT bundles the SSR runtime cleanly with zero ENOENT errors.
const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8')
const manifestJson = fs.readFileSync(manifestPath, 'utf8')

const generatedTs = `import type { ViteManifest } from './manifestAssets.ts'
// @ts-expect-error Built SSR bundle generated before prepare-vercel runs
import { renderPage } from '../dist/server/entry-server.js'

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

const INDEX_HTML: string = ${JSON.stringify(indexHtml)}
const MANIFEST = JSON.parse(${JSON.stringify(manifestJson)}) as ViteManifest

export async function loadGeneratedProdBundle(): Promise<GeneratedProdBundle | null> {
  return {
    indexHtml: INDEX_HTML,
    manifest: MANIFEST,
    renderPage: renderPage as (url: string) => Promise<GeneratedSsrResult>,
  }
}
`

fs.writeFileSync(path.join(FRONTEND_DIR, 'server', 'prodBundle.ts'), generatedTs, 'utf8')
console.log('✅ Prepared Vercel static public/assets and SSR prodBundle.ts')
