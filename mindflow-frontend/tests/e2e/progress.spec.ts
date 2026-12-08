import { test, expect } from '@playwright/test'
const email = `progress.${Date.now()}@example.com`
const password = 'MindFlow@Test2026'
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage()
  await page.goto('http://localhost:5173/register')
  await page.getByLabel('Full name').fill('Progress QA')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/login$/, { timeout: 15000 })
  await page.close()
})
test.beforeEach(async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
})

const emptyOverview = {
  totalMindMaps: 0,
  totalStudyNotes: 0,
  totalQuizzes: 0,
  completedQuizzes: 0,
  totalQuizAttempts: 0,
  totalQuestionsAnswered: 0,
  totalCorrectAnswers: 0,
  averageScore: 0,
  bestScore: 0,
  accuracy: 0,
}

test('PROGRESS-001 empty account', async ({ page }) => {
  await page.goto('/progress')
  await expect(page.getByTestId('progress-Quiz attempts')).toHaveText('0')
  await expect(page.getByText('No quiz attempts yet.')).toBeVisible()
  await expect(page.getByText('No learning activity yet.')).toBeVisible()
})

test('PROGRESS-002 populated analytics and mobile layout', async ({ page }) => {
  await page.route('**/api/progress/overview', route => route.fulfill({
    json: { ...emptyOverview, totalQuizzes: 1, completedQuizzes: 1, totalQuizAttempts: 1, totalQuestionsAnswered: 5, totalCorrectAnswers: 4, averageScore: 80, bestScore: 80, accuracy: 80 },
  }))
  await page.route('**/api/progress/quiz-performance', route => route.fulfill({
    json: [{ attemptId: 1, quizId: 42, quizTitle: 'Java practice', difficulty: 'EASY', score: 4, totalQuestions: 5, percentage: 80, submittedAt: '2026-12-08T12:00:00' }],
  }))
  await page.route('**/api/progress/activity', route => route.fulfill({
    json: [{ referenceId: 1, activityType: 'QUIZ_COMPLETED', title: 'Java completed', description: '4 correct answers', activityTime: '2026-12-08T12:00:00' }],
  }))
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/progress')
  await expect(page.getByTestId('progress-Accuracy')).toHaveText('80%')
  await expect(page.getByRole('link', { name: 'Java practice' })).toBeVisible()
  await expect(page.getByText('Java completed')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('PROGRESS-003 API error and retry', async ({ page }) => {
  await page.route('**/api/progress/overview', route => route.fulfill({ status: 500, json: {} }))
  await page.goto('/progress')
  await expect(page.getByRole('alert')).toContainText('Unable to load learning progress')
  await page.unroute('**/api/progress/overview')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('region', { name: 'Progress statistics' })).toBeVisible()
})
