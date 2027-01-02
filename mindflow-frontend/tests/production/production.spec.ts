import { test, expect, type Page } from '@playwright/test'

const backend = 'https://mindflow-ai-atda.onrender.com'
const frontend = 'https://mindflow-ai-fawn.vercel.app'
const email = `production.qa.${Date.now()}@example.com`
const password = `MindFlow@QA${Date.now()}`

async function login(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

async function generate(page: Page, path: string, button: string) {
  const pending = page.waitForResponse(
    response => response.url() === `${backend}/api/${path}` &&
      response.request().method() === 'POST',
    { timeout: 180000 },
  )
  await page.getByRole('button', { name: button, exact: true }).click()
  const response = await pending
  expect(response.ok(), `${path}: HTTP ${response.status()}`).toBe(true)
  return response.json()
}

test('PROD-001 health, security and CORS', async ({ request }) => {
  const health = await request.get(`${backend}/actuator/health`, { timeout: 180000 })
  expect(health.ok()).toBe(true)
  expect((await health.json()).status).toBe('UP')
  expect((await request.get(`${backend}/api/mindmaps`)).status()).toBe(401)
  expect((await request.get(`${backend}/v3/api-docs`)).status()).toBe(404)
  const cors = await request.fetch(`${backend}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      Origin: frontend,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
  })
  expect(cors.ok()).toBe(true)
  expect(cors.headers()['access-control-allow-origin']).toBe(frontend)
})

test('PROD-002 mobile, validation and protected routing', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByText('Enter a valid email address')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('PROD-003 live learning journey', async ({ page }) => {
  await test.step('Register and sign in', async () => {
    await page.goto('/register')
    await page.getByLabel('Full name').fill('Production QA Tester')
    await page.getByLabel('Email address').fill(email)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByLabel('Confirm password').fill(password)
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page).toHaveURL(/\/login$/)
    await login(page)
    await expect(page.getByTestId('stat-Mind maps')).toHaveText('0')
    await page.reload()
    await expect(page).toHaveURL(/\/dashboard$/)
  })

  let mapId: number
  await test.step('Generate and persist mind map', async () => {
    await page.goto('/mindmaps')
    await page.getByLabel('Topic', { exact: true }).fill('Computer networking fundamentals')
    const map = await generate(page, 'ai/mindmaps/generate', 'Generate mind map')
    expect(map.id).toBeGreaterThan(0)
    expect(map.nodes.length).toBeGreaterThanOrEqual(8)
    mapId = map.id
    await page.goto(`/mindmaps/${mapId}`)
    await expect(page.locator('.react-flow__node')).toHaveCount(map.nodes.length)

    // Verify mobile mind map canvas visibility
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(350)
    const mobileVisible = await page.evaluate(() => {
      const pane = document.querySelector('[data-testid="mindmap-canvas-container"]')?.getBoundingClientRect()
      if (!pane) return 0
      return [...document.querySelectorAll('.react-flow__node')].filter((el) => {
        const r = el.getBoundingClientRect()
        return r.right > pane.left && r.left < pane.right && r.bottom > pane.top && r.top < pane.bottom
      }).length
    })
    expect(mobileVisible).toBe(map.nodes.length)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

    await page.setViewportSize({ width: 1280, height: 720 })
    const root = map.nodes.find((node: { positionX: number; positionY: number }) =>
      node.positionX === 0 && node.positionY === 0) ?? map.nodes[0]
    const navigation = page.getByRole('region', { name: 'Mind map navigation' })
    await navigation.getByRole('combobox', { name: 'Concept', exact: true }).selectOption(String(root.id))
    await navigation.getByRole('button', { name: 'Collapse branch' }).click()
    await expect(navigation).toContainText(`1/${map.nodes.length} concepts visible`)
    await navigation.getByRole('button', { name: 'Expand branch' }).click()
    await expect(navigation).toContainText(`${map.nodes.length}/${map.nodes.length} concepts visible`)
    const expansion = await generate(page, `ai/mindmaps/${mapId}/nodes/${root.id}/expand`, 'Explore concept')
    expect(expansion.explanation).toBeTruthy()
    expect(expansion.example).toBeTruthy()
    expect(expansion.children.length).toBeGreaterThan(0)
    const explorer = page.getByRole('region', { name: 'Concept explorer' })
    await expect(explorer.getByText(expansion.explanation, { exact: true })).toBeVisible()
    const choices = explorer.getByRole('checkbox')
    for (let index = 1; index < expansion.children.length; index++) {
      await choices.nth(index).uncheck()
    }
    await explorer.getByRole('button', { name: 'Add 1 selected concepts' }).click()
    await page.getByRole('button', { name: 'Save graph' }).click()
    await expect(page.getByText('Graph saved successfully.')).toBeVisible()
    await page.reload()
    await expect(page.locator('.react-flow__node').getByText(expansion.children[0].label, { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Add node' }).click()
    await page.getByLabel('Node label').fill('Production QA saved node')
    await page.getByRole('button', { name: 'Save graph' }).click()
    await expect(page.getByText('Graph saved successfully.')).toBeVisible()
    await page.reload()
    await expect(page.locator('.react-flow__node').getByText('Production QA saved node', { exact: true })).toBeVisible()
  })

  await test.step('Generate node notes', async () => {
    await page.locator('.react-flow__controls-fitview').click()

    const savedNode = page.locator('.react-flow__node').getByText(
      'Production QA saved node',
      { exact: true }
    )

    await expect(savedNode).toBeVisible()
    await savedNode.click()
    const note = await generate(page, 'notes/generate/from-node', 'Generate node notes')
    expect(note.id).toBeGreaterThan(0)
    expect(note.content.length).toBeGreaterThan(0)
  })

  await test.step('Generate standalone study notes', async () => {
    await page.goto('/notes')
    await page.getByLabel('Topic', { exact: true }).fill('Database normalization')
    const note = await generate(page, 'notes/generate', 'Generate notes')
    expect(note.id).toBeGreaterThan(0)
    expect(note.content.length).toBeGreaterThan(0)
    await page.reload()
    await expect(page.getByRole('button', { name: note.title, exact: false }).first()).toBeVisible()
  })

  await test.step('Generate and submit real quiz', async () => {
    await page.goto('/quizzes')
    await page.getByLabel('Topic', { exact: true }).fill('Java fundamentals')
    await page.getByLabel('Difficulty').selectOption('MEDIUM')
    await page.getByLabel('Question count').selectOption('5')
    const quiz = await generate(page, 'quizzes/generate', 'Generate quiz')
    expect(quiz.id).toBeGreaterThan(0)
    await page.goto(`/quizzes/${quiz.id}`)
    for (let index = 0; index < 5; index++) {
      await page.getByRole('radio').first().check()
      if (index < 4) {
        await page.getByRole('button', { name: 'Next', exact: true }).click()
      }
    }
    const result = await generate(page, `quizzes/${quiz.id}/submit`, 'Submit quiz')
    expect(result.totalQuestions).toBe(5)
    // One of the first four correct answers must be A; the fifth may also be A.
    expect(result.score).toBeGreaterThanOrEqual(1)
    expect(result.score).toBeLessThanOrEqual(2)
    const firstFourLabels = quiz.questions.slice(0, 4).map((question: {
      id: number; options: { id: number; optionLabel: string }[]
    }) => {
      const answer = result.answers.find((item: { questionId: number; correctOptionId: number }) =>
        item.questionId === question.id)
      return question.options.find(option => option.id === answer?.correctOptionId)?.optionLabel
    })
    expect(new Set(firstFourLabels)).toEqual(new Set(['A', 'B', 'C', 'D']))
    await expect(page.getByRole('heading', { name: 'Quiz results' })).toBeVisible()
  })

  await test.step('Progress, theme and logout', async () => {
    await page.goto('/progress')
    await expect(page.getByTestId('progress-Quiz attempts')).toHaveText('1')
    await page.goto('/settings')
    await page.getByRole('radio', { name: 'Light', exact: true }).check()
    await page.reload()
    await expect(page.locator('html')).toHaveClass(/\blight\b/)
    await page.getByRole('button', { name: 'Sign out of this browser' }).click()
    await expect(page).toHaveURL(/\/login$/)
    await page.goto('/mindmaps')
    await expect(page).toHaveURL(/\/login$/)
  })
})

