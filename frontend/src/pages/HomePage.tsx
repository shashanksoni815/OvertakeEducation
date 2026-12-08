import { useQuery } from '@tanstack/react-query'
import { HeroSection } from '@/components/home/HeroSection'
import HomeBelowFold from '@/components/home/HomeSections'
import { SEO } from '@/components/SEO'
import { fetchApi } from '@/lib/api'
import {
  SEO_TEMPLATES,
  buildOrganizationSchema,
  buildWebSiteSchema,
  getSiteUrl,
} from '@/lib/seo'

interface SitePublicMeta {
  sameAs?: string[]
  ogDefaultImage?: string
}

export function HomePage() {
  const { data: siteConfig } = useQuery({
    queryKey: ['public-site-config'],
    queryFn: async () => {
      const res = await fetchApi<{ data: SitePublicMeta }>('/api/content/site')
      return res.data
    },
    staleTime: 5 * 60 * 1000,
  })

  const siteUrl = getSiteUrl()
  const { title, description } = SEO_TEMPLATES.home()
  const schemas = [
    buildOrganizationSchema(siteUrl, siteConfig?.sameAs),
    buildWebSiteSchema(siteUrl),
  ]

  return (
    <>
      <SEO
        title={title}
        description={description}
        canonicalPath="/"
        ogImage={siteConfig?.ogDefaultImage}
        jsonLd={schemas}
      />

      <HeroSection />
      <HomeBelowFold />
    </>
  )
}
export default HomePage
