import { test, expect } from "@playwright/test";
const email = `quiz.${Date.now()}@example.com`;
const password = "MindFlow@Test2026";
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await page.goto("http://localhost:5173/register");
  await page.getByLabel("Full name").fill("Quiz QA");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 15000 });
  await page.close();
});
test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

const quiz = {
  id: 42,
  title: "Database practice",
  description: "Practice normalization",
  difficulty: "MEDIUM",
  sourceType: "TOPIC",
  totalQuestions: 5,
  createdAt: "2026-12-08T12:00:00",
  questions: [],
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/quizzes", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/mindmaps", (route) =>
    route.fulfill({ json: [{ id: 6, title: "Networks" }] }),
  );
});

test("QUIZ-001 empty library and validation", async ({ page }) => {
  await page.goto("/quizzes");
  await expect(page.getByText("No quizzes found.")).toBeVisible();
  await page.getByRole("button", { name: "Generate quiz" }).click();
  await expect(page.getByRole("alert")).toHaveText("Enter a topic.");
});

test("QUIZ-002 topic generation and search", async ({ page }) => {
  await page.route("**/api/quizzes/generate", async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      topic: "Database",
      difficulty: "MEDIUM",
      numberOfQuestions: 5,
    });
    await route.fulfill({ status: 201, json: quiz });
  });
  await page.goto("/quizzes");
  await page.getByLabel("Topic", { exact: true }).fill("Database");
  await page.getByRole("button", { name: "Generate quiz" }).click();
  await expect(
    page.getByRole("heading", { name: "Database practice" }),
  ).toBeVisible();
  await page.getByLabel("Search quizzes").fill("unmatched");
  await expect(page.getByText("No quizzes found.")).toBeVisible();
});

test("QUIZ-003 mind map generation", async ({ page }) => {
  await page.route("**/api/quizzes/generate", async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      mindMapId: 6,
      difficulty: "HARD",
      numberOfQuestions: 10,
    });
    await route.fulfill({
      status: 201,
      json: {
        ...quiz,
        title: "Networks practice",
        sourceType: "MIND_MAP",
        difficulty: "HARD",
        totalQuestions: 10,
      },
    });
  });
  await page.goto("/quizzes");
  await page.getByLabel("Quiz source").selectOption("mindmap");
  await page.getByLabel("Mind map", { exact: true }).selectOption("6");
  await page.getByLabel("Difficulty").selectOption("HARD");
  await page.getByLabel("Question count").selectOption("10");
  await page.getByRole("button", { name: "Generate quiz" }).click();
  await expect(
    page.getByRole("heading", { name: "Networks practice" }),
  ).toBeVisible();
});

test("QUIZ-004 API failure and retry", async ({ page }) => {
  await page.route("**/api/quizzes/generate", (route) =>
    route.fulfill({ status: 500, json: { message: "Generation failed" } }),
  );
  await page.goto("/quizzes");
  await page.getByLabel("Topic", { exact: true }).fill("Database");
  await page.getByRole("button", { name: "Generate quiz" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Generate quiz" }),
  ).toBeEnabled();
});
