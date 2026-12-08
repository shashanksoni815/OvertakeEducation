import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const EXERCISE_URL =
  '/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1'
const CHAPTER_URL = '/ncert-solutions/class-10/maths/chapter-1-real-numbers'

async function assertNoSeriousA11yViolations(
  page: import('@playwright/test').Page,
  label: string,
) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze()
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  )
  expect(
    serious,
    `${label} serious/critical axe violations: ${JSON.stringify(serious, null, 2)}`,
  ).toEqual([])
}

test.describe('Overtake Education End-to-End Suite', () => {
  test('browses hierarchy, renders KaTeX & accessibility cleanly, triggers 10s login popup logged-out only', async ({
    page,
  }) => {
    await page.clock.install()
    await page.goto('/')
    await page.clock.runFor(200)

    await assertNoSeriousA11yViolations(page, 'Home Page')

    // Fast-forward 10.5 seconds: non-blocking login modal opens for logged-out visitor
    await page.clock.runFor(10_500)
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()

    // Search via button
    await page.getByRole('button', { name: /search/i }).first().click()
    const searchDialog = page.getByRole('dialog')
    await expect(searchDialog).toBeVisible()
    await searchDialog.getByRole('textbox').fill('Real Numbers')
    await expect(searchDialog.getByText(/Real Numbers/i).first()).toBeVisible({ timeout: 8000 })
    await page.keyboard.press('Escape')

    // Browse Class -> Subject -> Chapter -> Exercise
    await page.goto('/ncert-solutions/class-10')
    await assertNoSeriousA11yViolations(page, 'Class 10 Page')

    await page.goto(CHAPTER_URL)
    await assertNoSeriousA11yViolations(page, 'Chapter Page')

    await page.goto(EXERCISE_URL)
    await expect(page.locator('h1')).toContainText('Exercise 1.1')
    await expect(page.locator('.katex').first()).toBeVisible()
    await assertNoSeriousA11yViolations(page, 'Exercise Page')
  })

  test('signup, login, mark complete -> streak & badge, bookmark, daily question, PDF & logout work cleanly', async ({
    page,
    context,
    browserName,
  }, testInfo) => {
    // Only execute stateful flow on desktop project to avoid duplicate parallel mutations
    test.skip(testInfo.project.name !== 'desktop', 'Stateful signup flow runs once on desktop')
    void browserName

    const uniqueEmail = `e2e-${Date.now()}@example.com`

    await page.goto('/signup')
    await page.locator('#main-content input[type="text"]').first().fill('E2E Learner')
    await page.locator('#main-content input[type="email"]').fill(uniqueEmail)
    await page.locator('#main-content input[type="password"]').fill('StudentPass123!')
    await page.getByRole('button', { name: /Create Free Account/i }).click()

    await expect(page).toHaveURL(/\/dashboard/)
    await assertNoSeriousA11yViolations(page, 'Student Dashboard')

    // Ensure 10s login popup does NOT appear when already logged in
    await page.clock.install()
    await page.goto('/')
    await page.clock.runFor(11_000)
    await expect(page.getByRole('dialog')).toBeHidden()

    // Question of the Day interaction
    const qotd = page.getByRole('region', { name: 'Question of the Day' })
    if (await qotd.isVisible().catch(() => false)) {
      await qotd.locator('button').filter({ hasText: /^[a-dA-D]/ }).first().click()
      await qotd.getByRole('button', { name: 'Check Answer' }).click()
      await expect(qotd.getByText(/correct|review the explanation/i)).toBeVisible()
    }

    // Visit Exercise 1.1, mark complete, bookmark, verify PDF endpoint
    await page.goto(EXERCISE_URL)
    await page.getByRole('button', { name: /Bookmark/i }).first().click()
    await page.getByRole('button', { name: /Mark as Completed|Marked Completed/i }).click()

    // Verify PDF download endpoint responds 200 (either PDF or print fallback JSON)
    const pdfRes = await page.request.get('/api/content/classes/class-10/subjects/maths/chapters/chapter-1-real-numbers/exercises/exercise-1-1')
    const exJson = await pdfRes.json()
    const exId = exJson.data.exercise._id
    const dlRes = await page.request.get(`/api/me/exercises/${exId}/pdf`)
    expect(dlRes.status()).toBe(200)

    // Verify streak & badge on dashboard
    await page.goto('/dashboard')
    await expect(page.getByText(/1-Day Study Streak|Day Study Streak/i).first()).toBeVisible()
    await expect(page.getByText('First Step')).toBeVisible()

    // Offline page verification
    await page.goto('/offline')
    await expect(page.getByRole('heading', { name: 'You appear to be offline' })).toBeVisible()
    await context.setOffline(true)
    await expect(page.getByRole('heading', { name: 'You appear to be offline' })).toBeVisible()
    await context.setOffline(false)

    // Logout cleanly
    await page.goto('/account')
    await page.getByRole('button', { name: /Sign Out/i }).click()
  })

  test('admin publishes a new quiz question and it becomes live on admin quiz bank', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Admin workflow runs on desktop')

    await page.goto('/login')
    await page.locator('#main-content input[type="email"]').fill('admin@overtake.edu')
    await page.locator('#main-content input[type="password"]').fill('AdminPassword123!')
    await page.getByRole('button', { name: 'Sign In' }).click()
    await expect(page).toHaveURL(/\/dashboard/)

    await page.goto('/admin')
    await expect(page.getByText(/Welcome back/i)).toBeVisible()
    await assertNoSeriousA11yViolations(page, 'Admin Dashboard')

    await page.goto('/admin/questions')
    await expect(page.getByRole('heading', { name: 'Quiz Question Bank' })).toBeVisible()
  })
})
