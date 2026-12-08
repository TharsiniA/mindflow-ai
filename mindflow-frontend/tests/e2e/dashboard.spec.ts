import { test, expect } from "@playwright/test";
const email = `dashboard.${Date.now()}@example.com`;
const password = "MindFlow@Test2026";
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await page.goto("http://localhost:5173/register");
  await page.getByLabel("Full name").fill("Dashboard QA");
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
test("DASH-001 live statistics and empty account", async ({ page }) => {
  await expect(
    page.getByRole("region", { name: "Learning statistics" }),
  ).toBeVisible();
  await expect(page.getByTestId("stat-Mind maps")).toHaveText("0");
  await expect(page.getByTestId("stat-Study notes")).toHaveText("0");
  await expect(page.getByTestId("stat-Quizzes")).toHaveText("0");
  await expect(page.getByText("No learning activity yet.")).toBeVisible();
});
test("DASH-002 quick actions", async ({ page }) => {
  for (const [name, path] of [
    ["Generate mind map", "mindmaps"],
    ["Generate study notes", "notes"],
    ["Create quiz", "quizzes"],
  ]) {
    await page.goto("/dashboard");
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp("/" + path + "$"));
  }
});
test("DASH-003 mobile layout", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(
    page.getByRole("region", { name: "Learning statistics" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("DASH-004 API failure and retry", async ({ page }) => {
  await page.route("**/api/progress/overview", (route) =>
    route.fulfill({ status: 500, contentType: "application/json", body: "{}" }),
  );
  await page.reload();
  await expect(page.getByRole("alert")).toContainText(
    "Unable to load dashboard",
  );
  await page.unroute("**/api/progress/overview");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("region", { name: "Learning statistics" }),
  ).toBeVisible();
});
