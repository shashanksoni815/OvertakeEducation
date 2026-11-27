import { MotionConfig } from 'framer-motion'
import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from '@/layouts/PublicLayout'
import { AllClassesPage } from '@/pages/AllClassesPage'
import { ClassDetailPage } from '@/pages/ClassDetailPage'
import { SubjectDetailPage } from '@/pages/SubjectDetailPage'
import { ChapterDetailPage } from '@/pages/ChapterDetailPage'
import { ExerciseDetailPage } from '@/pages/ExerciseDetailPage'
import { SectionPlaceholderPage } from '@/pages/ComingSoonPage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/ncert-solutions" element={<AllClassesPage />} />
          <Route path="/ncert-solutions/:classSlug" element={<ClassDetailPage />} />
          <Route
            path="/ncert-solutions/:classSlug/:subjectSlug"
            element={<SubjectDetailPage />}
          />
          <Route
            path="/ncert-solutions/:classSlug/:subjectSlug/:chapterSlug"
            element={<ChapterDetailPage />}
          />
          <Route
            path="/ncert-solutions/:classSlug/:subjectSlug/:chapterSlug/:exerciseSlug"
            element={<ExerciseDetailPage />}
          />
          <Route
            path="/search"
            element={
              <SectionPlaceholderPage
                title="Search NCERT Solutions"
                description="Use the search bar (Ctrl+K) in the navigation bar to search chapters and exercises across all classes."
                phaseNote="Active in Navigation"
              />
            }
          />
          <Route
            path="/about"
            element={
              <SectionPlaceholderPage
                title="About Overtake Education"
                description="Our mission is to become India's largest free learning platform starting with CBSE and MP Board NCERT Solutions for Classes 6–12."
                phaseNote="Coming Soon"
              />
            }
          />
          <Route
            path="/contact"
            element={
              <SectionPlaceholderPage
                title="Contact Overtake Education"
                description="Questions or syllabus feedback? The contact form connects to the backend inbox in Phase 2/3."
                phaseNote="Coming Soon"
              />
            }
          />
          <Route
            path="/privacy"
            element={
              <SectionPlaceholderPage
                title="Privacy Policy"
                description="Overtake Education respects student privacy and avoids unnecessary tracking."
                phaseNote="Legal Placeholder"
              />
            }
          />
          <Route
            path="/terms"
            element={
              <SectionPlaceholderPage
                title="Terms of Use"
                description="All NCERT solutions on Overtake Education are free for personal student learning."
                phaseNote="Legal Placeholder"
              />
            }
          />
          <Route
            path="/disclaimer"
            element={
              <SectionPlaceholderPage
                title="NCERT & Board Disclaimer"
                description="Overtake Education is an independent free learning platform aligned with NCERT, CBSE, and MPBSE syllabi."
                phaseNote="Legal Placeholder"
              />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </MotionConfig>
  )
}

export default App
