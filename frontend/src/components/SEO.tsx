import { Helmet } from 'react-helmet-async'

export interface JsonLdObject {
  '@context': 'https://schema.org'
  '@type': string
  [key: string]: unknown
}

interface SEOProps {
  title: string
  description: string
  canonicalPath?: string
  ogImage?: string
  ogType?: 'website' | 'article'
  noindex?: boolean
  jsonLd?: JsonLdObject | readonly JsonLdObject[]
}

const SITE_NAME = 'Overtake Education'
const SITE_ORIGIN = 'https://overtakeeducation.in'
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-default.png`

export function SEO({
  title,
  description,
  canonicalPath = '/',
  ogImage = DEFAULT_OG_IMAGE,
  ogType = 'website',
  noindex = false,
  jsonLd,
}: SEOProps) {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const canonicalUrl = `${SITE_ORIGIN}${normalizedPath}`

  const schemas: readonly JsonLdObject[] = jsonLd
    ? Array.isArray(jsonLd)
      ? jsonLd
      : [jsonLd as JsonLdObject]
    : []

  return (
    <Helmet>
      <html lang="en" />
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      {/* Open Graph */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {schemas.map((schema, index) => (
        <script key={`${schema['@type']}-${index}`} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  )
}
