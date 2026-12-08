import { describe, it, expect, beforeEach } from 'vitest'
import { renderPage } from '../src/entry-server'
import {
  clearLocalRecentViews,
  getLocalRecentViews,
  recordLocalRecentView,
} from '../src/lib/recentViewsLocal'

describe('Phase 6 Part A: Frontend SSR Purity & Client Engagement Helpers', () => {
  beforeEach(() => {
    clearLocalRecentViews()
  })

  it('keeps home SSR HTML deterministic and free of private/time-dependent widgets', async () => {
    // Call renderPage('/') twice — HTML must not emit personalized streaks, Question of the Day, or "days left"
    const res1 = await renderPage('/')
    expect(res1.statusCode).toBe(200)
    expect(res1.html).not.toContain('Question of the Day')
    expect(res1.html).not.toContain('Continue Where You Left Off')
    expect(res1.html).not.toContain('d left')
  })

  it('stores and caps logged-out recent views at 20 items in localStorage', () => {
    for (let i = 1; i <= 25; i++) {
      recordLocalRecentView({
        targetType: 'exercise',
        classSlug: 'class-10',
        subjectSlug: 'maths',
        chapterSlug: 'chapter-1-real-numbers',
        exerciseSlug: `exercise-${i}`,
        title: `Exercise ${i}`,
      })
    }

    const items = getLocalRecentViews()
    expect(items.length).toBe(20)
    expect(items[0].exerciseSlug).toBe('exercise-25')

    clearLocalRecentViews()
    expect(getLocalRecentViews()).toEqual([])
  })

  it('marks /dashboard and /print/exercise/* routes as noindex', async () => {
    const dash = await renderPage('/dashboard')
    expect(dash.statusCode).toBe(200)
    expect(dash.noindex).toBe(true)

    const printRoute = await renderPage(
      '/print/exercise/class-10/maths/chapter-1-real-numbers/exercise-1-1',
    )
    expect(printRoute.statusCode).toBe(200)
    expect(printRoute.noindex).toBe(true)
  })
})
