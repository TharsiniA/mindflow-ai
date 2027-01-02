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
const fixture = {
  id: 123,
  title: "Node Learning QA",
  version: 2,
  nodes: [{ id: 10, label: "Root", positionX: 0, positionY: 0 }],
  edges: [],
};

test("NODE-001 generate notes and quiz for a saved node", async ({ page }) => {
  await page.route("**/api/mindmaps/123", (route) =>
    route.fulfill({ json: fixture }),
  );
  await page.route("**/api/notes/mindmaps/123/nodes/10", (route) =>
    route.fulfill({ json: [] }),
  );
  await page.route("**/api/notes/generate/from-node", async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      mindMapId: 123,
      nodeId: 10,
    });
    await route.fulfill({ json: { id: 1, title: "Root notes" } });
  });
  await page.route("**/api/quizzes/generate", async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      mindMapId: 123,
      nodeId: 10,
      difficulty: "MEDIUM",
      numberOfQuestions: 5,
    });
    await route.fulfill({ json: { id: 2 } });
  });
  await page.goto("/mindmaps/123");
  await page.locator(".react-flow__node").getByText("Root", { exact: true }).click();
  await page.getByRole("button", { name: "Generate node notes" }).click();
  await expect(page.getByText("Root notes", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Generate node quiz" }).click();
  await expect(
    page.getByText("Node quiz generated successfully.", { exact: false }),
  ).toBeVisible();
});

test("NODE-002 unsaved nodes cannot generate resources", async ({ page }) => {
  await page.route("**/api/mindmaps/123", (route) =>
    route.fulfill({ json: fixture }),
  );
  await page.goto("/mindmaps/123");
  await page.getByRole("button", { name: "Add node" }).click();
  await expect(
    page.getByText("Save the graph before generating learning resources."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Generate node notes" }),
  ).toHaveCount(0);
});
