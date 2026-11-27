import { Suspense, lazy } from 'react'
import { HeroSection } from '@/components/home/HeroSection'
import { SEO, type JsonLdObject } from '@/components/SEO'
import { HomeFoldSkeleton } from '@/components/SkeletonLoader'
import { FAQS } from '@/data/homeContent'

const HomeBelowFold = lazy(() => import('@/components/home/HomeSections'))

const HOME_JSON_LD: readonly JsonLdObject[] = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Overtake Education',
    url: 'https://overtakeeducation.in',
    description:
      'Free NCERT Solutions for CBSE and MP Board students from Class 6 to Class 12.',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://overtakeeducation.in/search?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  },
] as const

export function HomePage() {
  return (
    <>
      <SEO
        title="Overtake Education — Free NCERT Solutions for CBSE & MP Board (Class 6–12)"
        description="India's free learning platform for CBSE and MP Board NCERT Solutions (Classes 6–12). Step-by-step Maths, Science, Physics, and Chemistry solutions in English."
        canonicalPath="/"
        jsonLd={HOME_JSON_LD}
      />

      <HeroSection />

      <Suspense fallback={<HomeFoldSkeleton />}>
        <HomeBelowFold />
      </Suspense>
    </>
  )
}
