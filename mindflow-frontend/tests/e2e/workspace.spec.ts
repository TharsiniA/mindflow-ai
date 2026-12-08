import { test, expect } from '@playwright/test'
const email = `workspace.${Date.now()}@example.com`
const password = 'MindFlow@Test2026'
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage()
  await page.goto('http://localhost:5173/register')
  await page.getByLabel('Full name').fill('Workspace QA')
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
test('WORK-001 desktop navigation and active route', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Workspace navigation' })
  for (const [name, path] of [['Mind Maps','mindmaps'],['Study Notes','notes'],['Quizzes','quizzes'],['Progress','progress'],['Settings','settings']]) {
    const link = nav.getByRole('link', { name, exact: true })
    await link.click()
    await expect(page).toHaveURL(new RegExp('/' + path + '$'))
    await expect(link).toHaveAttribute('aria-current','page')
const pageHeadings: Record<string, string> = {
  progress: 'Learning progress',
  settings: 'Profile & settings',
}

const headingName = pageHeadings[path] ?? name

    await expect(
      page.getByRole('heading', {
        name: headingName,
        exact: true,
      })
    ).toBeVisible()
  }
})
test('WORK-002 sidebar collapse and expand', async ({ page }) => {
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  await page.getByRole('button', { name: 'Expand sidebar' }).click()
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible()
})
test('WORK-003 mobile navigation', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Study Notes' }).click()
  await expect(page).toHaveURL(/\/notes$/)
  await expect(page.getByRole('dialog')).not.toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('WORK-004 profile menu and logout', async ({ page }) => {
  await page.getByRole('button', { name: 'User menu' }).click()
  await expect(page.getByText(email, { exact: true }).last()).toBeVisible()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login$/)
  for (const path of ['/mindmaps','/notes','/quizzes','/progress','/settings']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/login$/)
  }
})

