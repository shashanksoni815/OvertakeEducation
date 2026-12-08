export interface RedirectEntry {
  fromPath: string
  toPath: string
  statusCode: number
}

export interface RedirectResolution {
  target: string
  statusCode: number
}

export class RedirectManager {
  private map = new Map<string, { toPath: string; statusCode: number }>()
  private lastLoadedAt = 0
  private readonly ttlMs: number
  private readonly apiBaseUrl: string

  constructor(apiBaseUrl: string, ttlSeconds = 60) {
    this.apiBaseUrl = apiBaseUrl.replace(/\/+$/, '')
    this.ttlMs = ttlSeconds * 1000
  }

  public normalizePath(rawPath: string): string {
    const noHash = rawPath.split('#')[0]
    const noQuery = noHash.split('?')[0]
    let p = noQuery.replace(/\/{2,}/g, '/').toLowerCase()
    if (p.endsWith('/index.html')) {
      p = p.slice(0, -'/index.html'.length) || '/'
    }
    if (p.length > 1 && p.endsWith('/')) {
      p = p.slice(0, -1)
    }
    return p || '/'
  }

  public loadFromEntries(entries: RedirectEntry[]): void {
    const rawMap = new Map<string, { toPath: string; statusCode: number }>()
    for (const entry of entries) {
      const from = this.normalizePath(entry.fromPath)
      const to = this.normalizePath(entry.toPath)
      if (from === to) continue
      rawMap.set(from, { toPath: to, statusCode: entry.statusCode || 301 })
    }

    // Flatten chains (A -> B -> C becomes A -> C) and reject loops
    const flattened = new Map<string, { toPath: string; statusCode: number }>()
    for (const [start, initialTarget] of rawMap.entries()) {
      const visited = new Set<string>([start])
      let current = initialTarget.toPath
      let code = initialTarget.statusCode
      let hasLoop = false

      while (rawMap.has(current)) {
        if (visited.has(current)) {
          hasLoop = true
          break
        }
        visited.add(current)
        const next = rawMap.get(current)!
        current = next.toPath
        code = next.statusCode || code
      }

      if (hasLoop) {
        console.warn(`⚠️ Rejected redirect loop involving path "${start}"`)
        continue
      }

      flattened.set(start, { toPath: current, statusCode: code })
    }

    this.map = flattened
    this.lastLoadedAt = Date.now()
  }

  public async refresh(force = false): Promise<void> {
    if (!force && Date.now() - this.lastLoadedAt < this.ttlMs) {
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3000)
    try {
      const redirectsUrl = new URL('/api/seo/redirects', this.apiBaseUrl).toString()
      const res = await fetch(redirectsUrl, {
        signal: controller.signal,
      })
      if (res.ok) {
        const json = (await res.json()) as { data?: RedirectEntry[] }
        if (Array.isArray(json.data)) {
          this.loadFromEntries(json.data)
        }
      }
    } catch {
      // Keep existing cache on transient backend error
    } finally {
      clearTimeout(timer)
    }
  }

  public invalidate(): void {
    this.lastLoadedAt = 0
  }

  public lookup(pathname: string): RedirectResolution | null {
    const normalized = this.normalizePath(pathname)
    const hit = this.map.get(normalized)
    if (!hit) return null
    return { target: hit.toPath, statusCode: hit.statusCode }
  }
}
