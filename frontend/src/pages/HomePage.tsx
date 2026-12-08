import { lazy, Suspense, useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { HeroSection } from '@/components/home/HeroSection'
import { ExamCountdownSection } from '@/components/home/ExamCountdownSection'
import HomeBelowFold from '@/components/home/HomeSections'
import { SEO } from '@/components/SEO'
import { fetchApi } from '@/lib/api'
import {
  SEO_TEMPLATES,
  buildOrganizationSchema,
  buildWebSiteSchema,
  getSiteUrl,
} from '@/lib/seo'
import { useAuthStore } from '@/store/authStore'

const QuestionOfTheDayCard = lazy(() => import('@/components/quiz/QuestionOfTheDayCard'))
const ContinueLearningStrip = lazy(() =>
  import('@/components/home/ContinueLearningStrip').then((m) => ({
    default: m.ContinueLearningStrip,
  })),
)

interface SitePublicMeta {
  sameAs?: string[]
  ogDefaultImage?: string
}

export function HomePage() {
  const [mounted, setMounted] = useState(false)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)

  useEffect(() => {
    setMounted(true)
  }, [])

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

  const preferredClass = mounted && isAuthenticated ? user?.preferredClass : undefined
  const preferredBoard = mounted && isAuthenticated ? user?.preferredBoard : undefined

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
      {mounted && (
        <Suspense fallback={null}>
          <ContinueLearningStrip />
        </Suspense>
      )}
      {mounted && (
        <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
          <Suspense fallback={null}>
            <QuestionOfTheDayCard
              classSlug={preferredClass ? `class-${preferredClass}` : undefined}
            />
          </Suspense>
        </div>
      )}
      <ExamCountdownSection classLevel={preferredClass} board={preferredBoard} />
      <HomeBelowFold />
    </>
  )
}
export default HomePage
