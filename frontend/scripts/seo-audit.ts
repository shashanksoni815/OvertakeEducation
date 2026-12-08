import * as cheerio from 'cheerio'

interface PageAuditResult {
  url: string
  status: number
  htmlBytes: number
  title: string
  description: string
  canonical: string
  robotsMeta: string
  h1Count: number
  jsonLdTypes: string[]
  errors: string[]
  warnings: string[]
}

const BASE_URL = (process.env.AUDIT_URL || process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')

async function fetchText(url: string, redirectFollow = true): Promise<{
  status: number
  headers: Headers
  body: string
  redirectedTo?: string
  chainLength: number
}> {
  let current = url
  let chainLength = 0

  if (!redirectFollow) {
    const res = await fetch(current, { redirect: 'manual' })
    const body = await res.text()
    return {
      status: res.status,
      headers: res.headers,
      body,
      redirectedTo: res.headers.get('location') || undefined,
      chainLength: res.status >= 300 && res.status < 400 ? 1 : 0,
    }
  }

  while (chainLength < 5) {
    const res = await fetch(current, { redirect: 'manual' })
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location')
      if (!loc) {
        return { status: res.status, headers: res.headers, body: '', chainLength }
      }
      chainLength++
      current = loc.startsWith('http') ? loc : `${BASE_URL}${loc.startsWith('/') ? loc : `/${loc}`}`
      continue
    }
    const body = await res.text()
    return { status: res.status, headers: res.headers, body, redirectedTo: chainLength > 0 ? current : undefined, chainLength }
  }

  return { status: 310, headers: new Headers(), body: '', chainLength }
}

async function collectSitemapUrls(): Promise<{ sitemapUrls: Set<string>; errors: string[] }> {
  const sitemapUrls = new Set<string>()
  const errors: string[] = []

  const indexRes = await fetchText(`${BASE_URL}/sitemap.xml`)
  if (indexRes.status !== 200) {
    errors.push(`Sitemap index /sitemap.xml returned status ${indexRes.status}`)
    return { sitemapUrls, errors }
  }

  const $index = cheerio.load(indexRes.body, { xmlMode: true })
  const childSitemaps: string[] = []
  $index('sitemap > loc').each((_i, el) => {
    const loc = $index(el).text().trim()
    if (loc) childSitemaps.push(loc)
  })

  if (childSitemaps.length === 0) {
    errors.push('Sitemap index contains 0 child sitemaps')
  }

  for (const childUrl of childSitemaps) {
    // Rebase against BASE_URL if SITE_URL differs in local audit
    const parsedChild = new URL(childUrl)
    const targetUrl = `${BASE_URL}${parsedChild.pathname}`
    const childRes = await fetchText(targetUrl)
    if (childRes.status !== 200) {
      errors.push(`Child sitemap ${parsedChild.pathname} returned status ${childRes.status}`)
      continue
    }
    const $child = cheerio.load(childRes.body, { xmlMode: true })
    $child('url > loc').each((_i, el) => {
      const loc = $child(el).text().trim()
      if (loc) {
        const parsedLoc = new URL(loc)
        sitemapUrls.add(parsedLoc.pathname === '' ? '/' : parsedLoc.pathname)
      }
    })
  }

  return { sitemapUrls, errors }
}

function isExerciseOrChapterPath(pathname: string): boolean {
  const parts = pathname.split('/').filter(Boolean)
  // /ncert-solutions/class-10/maths/chapter-1 or .../exercise-1-1
  return parts[0] === 'ncert-solutions' && parts.length >= 4
}

function isHierarchyPath(pathname: string): boolean {
  const parts = pathname.split('/').filter(Boolean)
  return parts[0] === 'ncert-solutions' && parts.length >= 1
}

async function runAudit(): Promise<void> {
  console.log(`\n🔍 Starting Overtake Education SEO & SSR Audit against ${BASE_URL}\n`)

  const globalErrors: string[] = []
  const { sitemapUrls, errors: sitemapErrors } = await collectSitemapUrls()
  globalErrors.push(...sitemapErrors)
  console.log(`📄 Discovered ${sitemapUrls.size} URL(s) in XML sitemaps.`)

  // Crawl starting from "/" via BFS on internal <a href> links
  const visited = new Set<string>()
  const crawledLinks = new Set<string>()
  const queue: string[] = ['/']
  const pageResults: PageAuditResult[] = []

  const seenTitles = new Map<string, string>()
  const seenDescriptions = new Map<string, string>()

  while (queue.length > 0 && visited.size < 250) {
    const pathname = queue.shift()!
    if (visited.has(pathname)) continue
    visited.add(pathname)

    const url = `${BASE_URL}${pathname}`
    const res = await fetchText(url, false)

    const errors: string[] = []
    const warnings: string[] = []

    if (res.status >= 300 && res.status < 400) {
      errors.push(`Internal link ${pathname} redirected (${res.status} -> ${res.redirectedTo})`)
      pageResults.push({
        url: pathname,
        status: res.status,
        htmlBytes: 0,
        title: '',
        description: '',
        canonical: '',
        robotsMeta: '',
        h1Count: 0,
        jsonLdTypes: [],
        errors,
        warnings,
      })
      continue
    }

    if (res.status !== 200) {
      errors.push(`Page returned HTTP ${res.status}`)
    }

    const $ = cheerio.load(res.body)
    const title = $('head title').first().text().trim()
    const description = $('head meta[name="description"]').attr('content')?.trim() || ''
    const canonical = $('head link[rel="canonical"]').attr('href')?.trim() || ''
    const robotsMeta = $('head meta[name="robots"]').attr('content')?.trim() || ''
    const h1Count = $('h1').length

    if (!title) errors.push('Missing <title>')
    else if (title.length > 60) errors.push(`Title exceeds 60 chars (${title.length}): "${title}"`)

    if (!description) errors.push('Missing meta description')
    else if (description.length > 160) {
      errors.push(`Meta description exceeds 160 chars (${description.length})`)
    }

    if (h1Count !== 1 && res.status === 200) {
      errors.push(`Expected exactly 1 <h1>, found ${h1Count}`)
    }

    const isNoindex = robotsMeta.toLowerCase().includes('noindex')
    if (isNoindex && sitemapUrls.has(pathname)) {
      errors.push(`Page has noindex meta but appears in sitemap!`)
    }

    if (!isNoindex && res.status === 200) {
      if (!canonical) {
        errors.push('Missing rel="canonical"')
      } else {
        try {
          const canonPath = new URL(canonical).pathname || '/'
          if (canonPath !== pathname) {
            errors.push(`Canonical path (${canonPath}) does not self-reference (${pathname})`)
          }
        } catch {
          errors.push(`Canonical is not an absolute URL: "${canonical}"`)
        }
      }

      if (title) {
        const prev = seenTitles.get(title)
        if (prev && prev !== pathname) {
          errors.push(`Duplicate title shared with ${prev}`)
        } else {
          seenTitles.set(title, pathname)
        }
      }
      if (description) {
        const prev = seenDescriptions.get(description)
        if (prev && prev !== pathname) {
          errors.push(`Duplicate description shared with ${prev}`)
        } else {
          seenDescriptions.set(description, pathname)
        }
      }
    }

    // Parse & validate JSON-LD blocks
    const jsonLdTypes: string[] = []
    $('script[type="application/ld+json"]').each((_i, el) => {
      const raw = $(el).html() || ''
      try {
        const parsed = JSON.parse(raw) as { '@type'?: string }
        if (parsed['@type']) jsonLdTypes.push(parsed['@type'])
      } catch (err) {
        errors.push(`Invalid JSON-LD syntax: ${(err as Error).message}`)
      }
    })

    if (pathname === '/') {
      if (!jsonLdTypes.includes('Organization') || !jsonLdTypes.includes('WebSite')) {
        errors.push(`Home page missing Organization or WebSite JSON-LD (found: ${jsonLdTypes.join(', ')})`)
      }
    } else if (isExerciseOrChapterPath(pathname) && res.status === 200) {
      if (!jsonLdTypes.includes('Article') || !jsonLdTypes.includes('BreadcrumbList')) {
        errors.push(`Chapter/Exercise page missing Article or BreadcrumbList JSON-LD (found: ${jsonLdTypes.join(', ')})`)
      }
    } else if (isHierarchyPath(pathname) && res.status === 200) {
      if (!jsonLdTypes.includes('BreadcrumbList')) {
        errors.push(`Hierarchy page missing BreadcrumbList JSON-LD`)
      }
    }

    // Validate content images have alt, width, height
    $('main img').each((_i, el) => {
      const src = $(el).attr('src') || ''
      const alt = $(el).attr('alt')
      const width = $(el).attr('width')
      const height = $(el).attr('height')
      if (!alt || !alt.trim()) {
        errors.push(`Image missing alt attribute: ${src}`)
      }
      if (!width || !height) {
        warnings.push(`Image missing explicit width/height attributes: ${src}`)
      }
    })

    // Collect internal links for BFS crawl
    $('a[href]').each((_i, el) => {
      const href = $(el).attr('href')?.trim()
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return
      let targetPath = href
      if (href.startsWith('http://') || href.startsWith('https://')) {
        try {
          const parsed = new URL(href)
          if (parsed.origin !== BASE_URL) return
          targetPath = parsed.pathname
        } catch {
          return
        }
      } else {
        targetPath = href.split('?')[0].split('#')[0]
      }
      if (!targetPath.startsWith('/')) return
      const nonPublicPrefixes = [
        '/api',
        '/admin',
        '/dashboard',
        '/account',
        '/login',
        '/signup',
        '/print',
        '/preview',
        '/verify-email',
        '/forgot-password',
        '/reset-password',
        '/guardian-consent',
        '/newsletter-confirm',
        '/unsubscribe',
      ]
      if (nonPublicPrefixes.some((p) => targetPath === p || targetPath.startsWith(`${p}/`))) return
      crawledLinks.add(targetPath)
      if (!visited.has(targetPath)) {
        queue.push(targetPath)
      }
    })

    pageResults.push({
      url: pathname,
      status: res.status,
      htmlBytes: Buffer.byteLength(res.body, 'utf8'),
      title,
      description,
      canonical,
      robotsMeta,
      h1Count,
      jsonLdTypes,
      errors,
      warnings,
    })
  }

  // Check every sitemap URL directly
  for (const smPath of sitemapUrls) {
    if (!visited.has(smPath)) {
      globalErrors.push(`Orphan page in sitemap (unreachable via internal links from /): ${smPath}`)
      const checkRes = await fetchText(`${BASE_URL}${smPath}`, false)
      if (checkRes.status !== 200) {
        globalErrors.push(`Sitemap URL ${smPath} returned ${checkRes.status} (expected 200)`)
      }
    } else {
      const result = pageResults.find((p) => p.url === smPath)
      if (result && result.status !== 200) {
        globalErrors.push(`Sitemap URL ${smPath} returned ${result.status} (expected 200)`)
      }
    }
  }

  // Print Readable Summary
  console.log('\n📊 Page Audit Summary:')
  console.log('─'.repeat(96))
  console.log(
    `${'URL'.padEnd(55)} | ${'Status'.padEnd(6)} | ${'Size'.padEnd(8)} | ${'H1'.padEnd(2)} | JSON-LD`,
  )
  console.log('─'.repeat(96))
  for (const p of pageResults) {
    const sizeKb = `${(p.htmlBytes / 1024).toFixed(1)}KB`
    console.log(
      `${p.url.slice(0, 55).padEnd(55)} | ${String(p.status).padEnd(6)} | ${sizeKb.padEnd(8)} | ${String(p.h1Count).padEnd(2)} | ${p.jsonLdTypes.join(', ')}`,
    )
    for (const err of p.errors) {
      console.log(`   ❌ ERROR: ${err}`)
      globalErrors.push(`[${p.url}] ${err}`)
    }
    for (const warn of p.warnings) {
      console.log(`   ⚠️ WARN:  ${warn}`)
    }
  }
  console.log('─'.repeat(96))

  if (globalErrors.length > 0) {
    console.error(`\n❌ SEO Audit failed with ${globalErrors.length} error(s):\n`)
    for (const e of globalErrors) console.error(`  - ${e}`)
    process.exit(1)
  }

  console.log(`\n✅ SEO Audit passed! Audited ${pageResults.length} crawled pages & ${sitemapUrls.size} sitemap URLs with 0 errors.\n`)
}

runAudit().catch((err) => {
  console.error('Fatal audit error:', err)
  process.exit(1)
})
