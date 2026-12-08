import { test, expect } from "@playwright/test";
const email = `mindmaps.${Date.now()}@example.com`;
const password = "MindFlow@Test2026";
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await page.goto("http://localhost:5173/register");
  await page.getByLabel("Full name").fill("Mind Maps QA");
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
test("MAP-001 empty library and validation", async ({ page }) => {
  await page.goto("/mindmaps");
  await expect(
    page.getByText("No mind maps yet. Generate your first map above."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Generate mind map" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a topic");
});
test("MAP-002 generation, search and deletion UI with mocked API", async ({
  page,
}) => {
  const map = {
    id: 123,
    title: "Networks QA",
    description: "Test fixture",
    nodes: [{ id: 1, label: "Routing" }],
  };
  await page.route("**/api/mindmaps", (r) => r.fulfill({ json: [] }));
  await page.route("**/api/ai/mindmaps/generate", (r) =>
    r.fulfill({ status: 201, json: map }),
  );
  await page.route("**/api/mindmaps/123", (r) => r.fulfill({ status: 204 }));
  await page.goto("/mindmaps");
  await page.getByLabel("Topic", { exact: true }).fill("Networks QA");
  await page.getByRole("button", { name: "Generate mind map" }).click();
  await expect(
    page.getByText("Mind map generated successfully."),
  ).toBeVisible();
  await page.getByLabel("Search mind maps").fill("unmatched");
  await expect(page.getByText("No matching mind maps.")).toBeVisible();
  await page.getByLabel("Search mind maps").clear();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByText("Mind map deleted.")).toBeVisible();
});
test("MAP-003 generation failure", async ({ page }) => {
  await page.route("**/api/ai/mindmaps/generate", (r) =>
    r.fulfill({ status: 500, json: {} }),
  );
  await page.goto("/mindmaps");
  await page.getByLabel("Topic", { exact: true }).fill("Networks");
  await page.getByRole("button", { name: "Generate mind map" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
});
test("MAP-004 mobile layout", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/mindmaps");
  await expect(
    page.getByRole("heading", { name: "Mind Maps", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
