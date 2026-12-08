import { expect, test } from '@playwright/test'

test('UI-001 branded page metadata', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('MindFlow AI | Learning Workspace')
  const favicon = page.locator('link[rel="icon"]')
  await expect(favicon).toHaveAttribute('href', '/mindflow-brand.svg')
  const response = await page.request.get('/mindflow-brand.svg')
  expect(response.ok()).toBe(true)
})

test('UI-002 mobile authentication layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/login')
  await expect(page.getByLabel('Email address')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})

test('UI-003 keyboard focus', async ({ page }) => {
  await page.goto('/login')
  await page.keyboard.press('Tab')
  await expect(page.locator(':focus-visible')).toBeVisible()
})
