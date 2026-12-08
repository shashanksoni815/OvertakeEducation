import type { BreadcrumbItem } from '@/components/Breadcrumbs'

export const SITE_NAME = 'Overtake Education'

export function getSiteUrl(): string {
  if (typeof process !== 'undefined' && process.env?.SITE_URL) {
    return process.env.SITE_URL.replace(/\/+$/, '')
  }
  if (typeof document !== 'undefined') {
    const metaSite = document.querySelector('meta[name="overtake-site-url"]')?.getAttribute('content')
    if (metaSite) return metaSite.replace(/\/+$/, '')
    const injected = (window as unknown as { __SITE_URL__?: string }).__SITE_URL__
    if (injected) return injected.replace(/\/+$/, '')
  }
  if (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SITE_URL) {
    return (import.meta as unknown as { env: Record<string, string> }).env.VITE_SITE_URL.replace(/\/+$/, '')
  }
  return 'https://overtakeeducation.in'
}

export function trimOnWordBoundary(text: string, maxLength: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (cleaned.length <= maxLength) return cleaned
  const sliced = cleaned.slice(0, maxLength + 1)
  const lastSpace = sliced.lastIndexOf(' ')
  if (lastSpace > Math.floor(maxLength * 0.5)) {
    return sliced.slice(0, lastSpace).replace(/[,.:;\-–—]+$/, '').trim()
  }
  return cleaned.slice(0, maxLength).trim()
}

export function buildSeoTitle(rawTitle: string): string {
  const cleaned = rawTitle.replace(/\s+/g, ' ').trim()
  if (cleaned.length <= 60) return cleaned
  // Try removing trailing brand suffix if over 60 chars, then trim on word boundary
  const withoutBrand = cleaned
    .replace(/\s*\|\s*Overtake Education$/i, '')
    .replace(/\s*\|\s*Overtake$/i, '')
  if (withoutBrand.length + ' | Overtake'.length <= 60) {
    return `${withoutBrand} | Overtake`
  }
  return trimOnWordBoundary(withoutBrand, 60)
}

export function buildSeoDescription(rawDescription: string): string {
  return trimOnWordBoundary(rawDescription, 160)
}

export function resolveOgImageUrl(rawImage?: string, siteUrl: string = getSiteUrl()): string {
  if (!rawImage || !rawImage.trim()) {
    return `${siteUrl}/og-default.png`
  }
  const trimmed = rawImage.trim()
  if (trimmed.includes('res.cloudinary.com') && trimmed.includes('/upload/')) {
    const parts = trimmed.split('/upload/')
    if (parts.length === 2) {
      return `${parts[0]}/upload/c_fill,w_1200,h_630,f_auto,q_auto/${parts[1]}`
    }
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }
  return `${siteUrl}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`
}

export function resolveCanonicalUrl(
  canonicalPath: string,
  canonicalOverride?: string,
  siteUrl: string = getSiteUrl(),
): string {
  if (canonicalOverride && canonicalOverride.trim()) {
    const override = canonicalOverride.trim()
    if (override.startsWith('http://') || override.startsWith('https://')) {
      return override.replace(/\/+$/, '') || siteUrl
    }
    const norm = override.startsWith('/') ? override : `/${override}`
    return `${siteUrl}${norm === '/' ? '/' : norm.replace(/\/+$/, '')}`
  }
  const normalizedPath = (canonicalPath || '/').split('?')[0].split('#')[0].toLowerCase()
  if (normalizedPath === '' || normalizedPath === '/') {
    return `${siteUrl}/`
  }
  const clean = normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`
  return `${siteUrl}${clean.replace(/\/+$/, '')}`
}

/**
 * Escapes HTML-significant characters inside serialized JSON-LD so stray </script> or & cannot break HTML.
 */
export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export interface JsonLdObject {
  '@context': 'https://schema.org'
  '@type': 'Organization' | 'WebSite' | 'BreadcrumbList' | 'Article'
  [key: string]: unknown
}

export function buildOrganizationSchema(
  siteUrl: string = getSiteUrl(),
  sameAs?: string[],
): JsonLdObject {
  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: `${siteUrl}/`,
    logo: `${siteUrl}/icon-512.png`,
  }
  if (sameAs && sameAs.length > 0) {
    schema.sameAs = sameAs
  }
  return schema
}

export function buildWebSiteSchema(siteUrl: string = getSiteUrl()): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: `${siteUrl}/`,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

export function buildBreadcrumbListSchema(
  items: readonly BreadcrumbItem[],
  currentPath: string,
  siteUrl: string = getSiteUrl(),
): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => {
      const targetPath = item.href ?? currentPath
      const normalized = targetPath === '/' ? '/' : targetPath.replace(/\/+$/, '')
      return {
        '@type': 'ListItem',
        position: idx + 1,
        name: item.label,
        item: `${siteUrl}${normalized.startsWith('/') ? normalized : `/${normalized}`}`,
      }
    }),
  }
}

export function buildArticleSchema(params: {
  headline: string
  description: string
  image?: string
  datePublished?: string
  dateModified?: string
  url: string
  siteUrl?: string
}): JsonLdObject {
  const siteUrl = params.siteUrl || getSiteUrl()
  const publisher = {
    '@type': 'Organization',
    name: SITE_NAME,
    url: `${siteUrl}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${siteUrl}/icon-512.png`,
    },
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: params.headline,
    description: buildSeoDescription(params.description),
    image: resolveOgImageUrl(params.image, siteUrl),
    datePublished: params.datePublished || new Date('2026-11-27T00:00:00.000Z').toISOString(),
    dateModified: params.dateModified || params.datePublished || new Date('2026-11-27T00:00:00.000Z').toISOString(),
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: `${siteUrl}/`,
    },
    publisher,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': params.url,
    },
  }
}

export const SEO_TEMPLATES = {
  home: () => ({
    title: 'Overtake Education — Free NCERT Solutions (Class 6–12)',
    description:
      'Free NCERT Solutions for CBSE & MP Board (Classes 6–12) in English. Step-by-step Maths, Science, Physics & Chemistry answers with formulas & diagrams.',
  }),
  allClasses: () => ({
    title: 'NCERT Solutions Class 6–12 CBSE & MP Board | Overtake',
    description:
      'Explore free chapter-wise NCERT solutions for Class 6 to 12 CBSE and MP Board. Accurate step-by-step answers, KaTeX formulas, and diagrams.',
  }),
  classHub: (level: number, seoTitle?: string, seoDescription?: string) => ({
    title: buildSeoTitle(seoTitle || `Class ${level} NCERT Solutions | Overtake Education`),
    description: buildSeoDescription(
      seoDescription ||
        `Free Class ${level} NCERT solutions for all subjects. Step-by-step CBSE & MP Board textbook answers, formulas, and labelled diagrams.`,
    ),
  }),
  subjectHub: (
    level: number,
    subjectName: string,
    seoTitle?: string,
    seoDescription?: string,
  ) => ({
    title: buildSeoTitle(seoTitle || `Class ${level} ${subjectName} NCERT Solutions | Overtake`),
    description: buildSeoDescription(
      seoDescription ||
        `Chapter-wise Class ${level} ${subjectName} NCERT textbook solutions. Complete step-by-step explanations, key formulas, and exercise answers.`,
    ),
  }),
  chapterPage: (
    level: number,
    subjectName: string,
    chapterNumber: number,
    chapterTitle: string,
    summary?: string,
    seoTitle?: string,
    seoDescription?: string,
  ) => ({
    title: buildSeoTitle(
      seoTitle || `Ch ${chapterNumber} ${chapterTitle} — Class ${level} ${subjectName}`,
    ),
    description: buildSeoDescription(
      seoDescription ||
        `NCERT solutions for Class ${level} ${subjectName} Chapter ${chapterNumber} (${chapterTitle}). ${summary || 'Step-by-step answers for all exercises.'}`,
    ),
  }),
  exercisePage: (
    level: number,
    subjectName: string,
    chapterNumber: number,
    chapterTitle: string,
    exerciseTitle: string,
    seoTitle?: string,
    seoDescription?: string,
  ) => ({
    title: buildSeoTitle(
      seoTitle || `${exerciseTitle} Ch ${chapterNumber} Class ${level} ${subjectName}`,
    ),
    description: buildSeoDescription(
      seoDescription ||
        `Step-by-step NCERT solutions for ${exerciseTitle}, Class ${level} ${subjectName} Chapter ${chapterNumber} (${chapterTitle}) with formulas and diagrams.`,
    ),
  }),
}
