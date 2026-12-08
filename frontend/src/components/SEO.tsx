import { Helmet } from 'react-helmet-async'
import {
  SITE_NAME,
  buildSeoDescription,
  buildSeoTitle,
  getSiteUrl,
  resolveCanonicalUrl,
  resolveOgImageUrl,
  safeJsonLdStringify,
  type JsonLdObject,
} from '@/lib/seo'

export type { JsonLdObject }

interface SEOProps {
  title: string
  description: string
  canonicalPath?: string
  canonicalOverride?: string
  ogImage?: string
  ogType?: 'website' | 'article'
  noindex?: boolean
  jsonLd?: JsonLdObject | readonly JsonLdObject[]
}

export function SEO({
  title,
  description,
  canonicalPath = '/',
  canonicalOverride,
  ogImage,
  ogType = 'website',
  noindex = false,
  jsonLd,
}: SEOProps) {
  const siteUrl = getSiteUrl()
  const fullTitle = buildSeoTitle(title)
  const cleanDescription = buildSeoDescription(description)
  const canonicalUrl = resolveCanonicalUrl(canonicalPath, canonicalOverride, siteUrl)
  const resolvedOgImage = resolveOgImageUrl(ogImage, siteUrl)

  const schemas: readonly JsonLdObject[] = jsonLd
    ? Array.isArray(jsonLd)
      ? jsonLd
      : [jsonLd as JsonLdObject]
    : []

  return (
    <Helmet>
      <html lang="en-IN" />
      <title>{fullTitle}</title>
      <meta name="description" content={cleanDescription} />
      <link rel="canonical" href={canonicalUrl} />
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />

      {/* Open Graph */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={cleanDescription} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={resolvedOgImage} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={cleanDescription} />
      <meta name="twitter:image" content={resolvedOgImage} />

      {schemas.map((schema, index) => (
        <script key={`${schema['@type']}-${index}`} type="application/ld+json">
          {safeJsonLdStringify(schema)}
        </script>
      ))}
    </Helmet>
  )
}
