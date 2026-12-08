import { expect, test } from '@playwright/test'

const email = `settings.${Date.now()}@example.com`
const password = 'MindFlow@Test2026'

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage()
  await page.goto('http://localhost:5173/register')
  await page.getByLabel('Full name').fill('Settings QA')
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
  await page.goto('/settings')
})

test('SETTINGS-001 account details and mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(page.getByRole('heading', { name: 'Account details' })).toBeVisible()
  await expect(page.getByText(email, { exact: true })).toBeVisible()
  await expect(page.getByText('Settings QA', { exact: true }).last()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('SETTINGS-002 theme selection persists after refresh', async ({ page }) => {
  await page.getByRole('radio', { name: 'Light', exact: true }).check()
  await expect(page.locator('html')).toHaveClass(/\blight\b/)
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Light', exact: true })).toBeChecked()
  await page.getByRole('radio', { name: 'Dark', exact: true }).check()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await page.getByRole('radio', { name: 'System', exact: true }).check()
  await expect(page.getByRole('radio', { name: 'System', exact: true })).toBeChecked()
})

test('SETTINGS-003 sign out protects settings', async ({ page }) => {
  await page.getByRole('button', { name: 'Sign out of this browser' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/settings')
  await expect(page).toHaveURL(/\/login$/)
})
