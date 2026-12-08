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
  title: "Editor QA",
  version: 2,
  nodes: [{ id: 10, label: "Root", positionX: 0, positionY: 0 }],
  edges: [],
};
test("EDITOR-001 save preserves database node ID and version", async ({
  page,
}) => {
  await page.route("**/api/mindmaps/123", (r) => r.fulfill({ json: fixture }));
  await page.route("**/api/mindmaps/123/graph", async (r) => {
    const body = r.request().postDataJSON();
    expect(body.expectedVersion).toBe(2);
    expect(body.nodes[0].id).toBe(10);
    expect(body.nodes).toHaveLength(2);
    await r.fulfill({
      json: {
        ...fixture,
        version: 3,
        nodes: [
          ...fixture.nodes,
          { id: 11, label: "New node", positionX: 80, positionY: 80 },
        ],
      },
    });
  });
  await page.goto("/mindmaps/123");
  await page.getByRole("button", { name: "Add node" }).click();
  await page.getByRole("button", { name: "Save graph" }).click();
  await expect(page.getByText("Graph saved successfully.")).toBeVisible();
});
test("EDITOR-002 conflict preserves unsaved changes", async ({ page }) => {
  await page.route("**/api/mindmaps/123", (r) => r.fulfill({ json: fixture }));
  await page.route("**/api/mindmaps/123/graph", (r) =>
    r.fulfill({ status: 409, json: {} }),
  );
  await page.goto("/mindmaps/123");
  await page.getByRole("button", { name: "Add node" }).click();
  await page.getByRole("button", { name: "Save graph" }).click();
  await expect(page.getByRole("alert")).toContainText("Version conflict");
  await expect(page.getByLabel("Node label")).toHaveValue("New node");
});
