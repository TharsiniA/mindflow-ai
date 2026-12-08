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
  title: "Practice quiz",
  questions: [1, 2].map((id) => ({
    id,
    questionText: `Question ${id}?`,
    questionOrder: id,
    options: [
      { id: id * 10, optionLabel: "A", optionText: "First option" },
      { id: id * 10 + 1, optionLabel: "B", optionText: "Second option" },
    ],
  })),
};
const result = {
  attemptId: 7,
  quizId: 42,
  score: 1,
  totalQuestions: 2,
  percentage: 50,
  submittedAt: "2026-12-08T12:00:00",
  answers: quiz.questions.map((question) => ({
    questionId: question.id,
    questionText: question.questionText,
    selectedOptionText: "First option",
    correctOptionText: question.id === 1 ? "First option" : "Second option",
    correct: question.id === 1,
  })),
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/quizzes/42", (route) =>
    route.fulfill({ json: quiz }),
  );
  await page.route("**/api/quizzes/42/attempts", (route) =>
    route.fulfill({ json: [result] }),
  );
});

test("PLAYER-001 navigation, submission and retake", async ({ page }) => {
  await page.route("**/api/quizzes/42/submit", async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      answers: [
        { questionId: 1, selectedOptionId: 10 },
        { questionId: 2, selectedOptionId: 20 },
      ],
    });
    await route.fulfill({ json: result });
  });
  await page.goto("/quizzes/42");
  const submit = page.getByRole("button", { name: "Submit quiz" });
  await expect(submit).toBeDisabled();
  await page.getByRole("radio", { name: "A. First option" }).check();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("radio", { name: "A. First option" }).check();
  await page.getByRole("button", { name: "Previous" }).click();
  await expect(
    page.getByRole("radio", { name: "A. First option" }),
  ).toBeChecked();
  await submit.click();
  await expect(
    page.getByRole("heading", { name: "Quiz results" }),
  ).toBeVisible();
  await expect(page.getByText("Incorrect", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Retake quiz" }).click();
  await expect(submit).toBeDisabled();
});

test("PLAYER-002 review previous attempt", async ({ page }) => {
  await page.route("**/api/quizzes/attempts/7", (route) =>
    route.fulfill({ json: result }),
  );
  await page.goto("/quizzes/42");
  await page.getByRole("button", { name: "Review attempt 7" }).click();
  await expect(
    page.getByRole("heading", { name: "Answer review" }),
  ).toBeVisible();
});
