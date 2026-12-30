import { Fragment, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { HeroSection } from '@/components/home/HeroSection'
import { ExamCountdownSection } from '@/components/home/ExamCountdownSection'
import {
  BoardSpecialStripSection,
  ClassSelectorSection,
  FaqAccordionSection,
  NewsletterCtaSection,
  PopularChaptersSection,
  StatsCountersSection,
  SubjectsGridSection,
  TestimonialsCarouselSection,
  WhyOvertakeSection,
} from '@/components/home/HomeSections'
import { SEO } from '@/components/SEO'
import {
  SEO_TEMPLATES,
  buildOrganizationSchema,
  buildWebSiteSchema,
  getSiteUrl,
} from '@/lib/seo'
import { useAuthStore } from '@/store/authStore'
import {
  useHomepage,
  usePublicSiteConfig,
  type HomepageSection,
  type HomepageSectionId,
} from '@/hooks/useHomepage'

const QuestionOfTheDayCard = lazy(() => import('@/components/quiz/QuestionOfTheDayCard'))
const ContinueLearningStrip = lazy(() =>
  import('@/components/home/ContinueLearningStrip').then((m) => ({
    default: m.ContinueLearningStrip,
  })),
)

export function HomePage() {
  const [mounted, setMounted] = useState(false)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)

  useEffect(() => {
    setMounted(true)
  }, [])

  const { data: siteConfig } = usePublicSiteConfig()
  const homepage = useHomepage()

  const siteUrl = getSiteUrl()
  const { title, description } = SEO_TEMPLATES.home()
  const schemas = [
    buildOrganizationSchema(siteUrl, siteConfig?.sameAs),
    buildWebSiteSchema(siteUrl),
  ]

  const preferredClass = mounted && isAuthenticated ? user?.preferredClass : undefined
  const preferredBoard = mounted && isAuthenticated ? user?.preferredBoard : undefined

  // Each admin-orderable section id maps to its renderer
  const renderers: Record<HomepageSectionId, (section: HomepageSection) => ReactNode> = {
    hero: () => <HeroSection hero={homepage.hero} />,
    continue: () =>
      mounted ? (
        <Suspense fallback={null}>
          <ContinueLearningStrip />
        </Suspense>
      ) : null,
    qotd: () =>
      mounted ? (
        <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
          <Suspense fallback={null}>
            <QuestionOfTheDayCard
              classSlug={preferredClass ? `class-${preferredClass}` : undefined}
            />
          </Suspense>
        </div>
      ) : null,
    examCountdown: () => (
      <ExamCountdownSection classLevel={preferredClass} board={preferredBoard} />
    ),
    classes: (s) => <ClassSelectorSection section={s} classes={homepage.classes} />,
    subjects: (s) => <SubjectsGridSection section={s} />,
    boardSpecial: (s) => <BoardSpecialStripSection section={s} />,
    popular: (s) => <PopularChaptersSection section={s} />,
    why: (s) => <WhyOvertakeSection section={s} features={homepage.features} />,
    stats: (s) => <StatsCountersSection section={s} stats={homepage.stats} />,
    testimonials: (s) => (
      <TestimonialsCarouselSection section={s} testimonials={homepage.testimonials} />
    ),
    faqs: (s) => <FaqAccordionSection section={s} faqs={homepage.faqs} />,
    newsletter: (s) => <NewsletterCtaSection section={s} />,
  }

  const visibleSections = [...homepage.sections]
    .filter((s) => s.enabled && s.id in renderers)
    .sort((a, b) => a.order - b.order)

  return (
    <>
      <SEO
        title={title}
        description={description}
        canonicalPath="/"
        ogImage={siteConfig?.ogDefaultImage}
        jsonLd={schemas}
      />

      {visibleSections.map((section) => (
        <Fragment key={section.id}>{renderers[section.id](section)}</Fragment>
      ))}
    </>
  )
}
export default HomePage
