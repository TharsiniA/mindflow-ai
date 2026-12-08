import { test, expect } from "@playwright/test";
const email = `notes.${Date.now()}@example.com`;
const password = "MindFlow@Test2026";
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await page.goto("http://localhost:5173/register");
  await page.getByLabel("Full name").fill("Study Notes QA");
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

const note = {
  id: 123,
  topic: "Database",
  title: "Database notes",
  content: "## Normalization\n- Reduce redundancy",
  createdAt: "2026-12-08T12:00:00",
  updatedAt: "2026-12-08T12:00:00",
  mindMapId: null,
  nodeId: null,
};

test("NOTES-001 empty library and validation", async ({ page }) => {
  await page.route("**/api/notes", (route) => route.fulfill({ json: [] }));
  await page.goto("/notes");
  await expect(page.getByText("No notes found.")).toBeVisible();
  await page.getByRole("button", { name: "Generate notes" }).click();
  await expect(page.getByRole("alert")).toHaveText("Enter a topic.");
});

test("NOTES-002 generate, search and render Markdown", async ({ page }) => {
  await page.route("**/api/notes", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/notes/generate", async (route) => {
    expect(route.request().postDataJSON()).toEqual({ topic: "Database" });
    await route.fulfill({ status: 201, json: note });
  });
  await page.goto("/notes");
  await page.getByLabel("Topic", { exact: true }).fill("Database");
  await page.getByRole("button", { name: "Generate notes" }).click();
  await expect(
    page.getByRole("heading", { name: "Normalization" }),
  ).toBeVisible();
  await page.getByLabel("Search notes").fill("unmatched");
  await expect(page.getByText("No notes found.")).toBeVisible();
  await page.getByLabel("Search notes").clear();
  await expect(
    page.getByRole("button", { name: /Database notes/ }),
  ).toBeVisible();
});

test("NOTES-003 edit, download and delete", async ({ page }) => {
  await page.route("**/api/notes", (route) => route.fulfill({ json: [note] }));
  await page.route("**/api/notes/123", async (route) => {
    if (route.request().method() === "PUT") {
      expect(route.request().postDataJSON().title).toBe("Updated notes");
      await route.fulfill({ json: { ...note, title: "Updated notes" } });
    } else if (route.request().method() === "DELETE") {
      await route.fulfill({ status: 204 });
    } else {
      await route.fulfill({ json: note });
    }
  });
  await page.goto("/notes");
  await page.getByRole("button", { name: /Database notes/ }).click();
  await page.getByRole("button", { name: "Edit note" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Updated notes");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(
    page.getByRole("heading", { name: "Updated notes" }),
  ).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Markdown" }).click();
  expect((await downloadPromise).suggestedFilename()).toBe("study-note-123.md");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete note" }).click();
  await expect(page.getByText("Study note deleted.")).toBeVisible();
});

test("NOTES-004 API failure and mobile layout", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route("**/api/notes", (route) =>
    route.fulfill({ status: 500, json: {} }),
  );
  await page.goto("/notes");
  await expect(page.getByRole("alert")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
});
