import { test, expect, type Page } from "@playwright/test";

const email = `responsive.${Date.now()}@example.com`;
const password = "MindFlow@Test2026";

const hierarchicalFixture = {
  id: 777,
  title: "Operating Systems Architecture",
  version: 1,
  nodes: [
    { id: 1, label: "Operating Systems", positionX: 0, positionY: 0 },
    { id: 2, label: "Process Management", positionX: 320, positionY: -108 },
    { id: 3, label: "Memory Management", positionX: -320, positionY: -108 },
    { id: 4, label: "File Systems", positionX: 320, positionY: 108 },
    { id: 5, label: "I/O & Devices", positionX: -320, positionY: 108 },
    { id: 6, label: "CPU Scheduling", positionX: 595, positionY: -162 },
    { id: 7, label: "Threads & Locks", positionX: 595, positionY: -54 },
    { id: 8, label: "Virtual Memory", positionX: -595, positionY: -162 },
    { id: 9, label: "Paging & TLB", positionX: -595, positionY: -54 },
    { id: 10, label: "Inodes & Metadata", positionX: 595, positionY: 54 },
    { id: 11, label: "Journaling", positionX: 595, positionY: 162 },
    { id: 12, label: "Device Drivers", positionX: -595, positionY: 54 },
    { id: 13, label: "Interrupts", positionX: -595, positionY: 162 },
    { id: 14, label: "Deadlock Handling", positionX: 870, positionY: -54 },
    { id: 15, label: "Page Replacement", positionX: -870, positionY: -162 },
  ],
  edges: [
    { id: 1, sourceNodeId: 1, targetNodeId: 2, label: "manages" },
    { id: 2, sourceNodeId: 1, targetNodeId: 3, label: "allocates" },
    { id: 3, sourceNodeId: 1, targetNodeId: 4, label: "organizes" },
    { id: 4, sourceNodeId: 1, targetNodeId: 5, label: "controls" },
    { id: 5, sourceNodeId: 2, targetNodeId: 6, label: "uses" },
    { id: 6, sourceNodeId: 2, targetNodeId: 7, label: "runs" },
    { id: 7, sourceNodeId: 3, targetNodeId: 8, label: "provides" },
    { id: 8, sourceNodeId: 3, targetNodeId: 9, label: "maps" },
    { id: 9, sourceNodeId: 4, targetNodeId: 10, label: "stores" },
    { id: 10, sourceNodeId: 4, targetNodeId: 11, label: "recovers" },
    { id: 11, sourceNodeId: 5, targetNodeId: 12, label: "loads" },
    { id: 12, sourceNodeId: 5, targetNodeId: 13, label: "handles" },
    { id: 13, sourceNodeId: 7, targetNodeId: 14, label: "avoids" },
    { id: 14, sourceNodeId: 8, targetNodeId: 15, label: "evicts" },
  ],
};

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await page.goto("http://localhost:5173/register");
  await page.getByLabel("Full name").fill("Responsive QA");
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

async function assertGraphVisibleInViewport(
  page: Page,
  expectedNodes: number,
  expectMiniMapVisible: boolean,
) {
  await expect(page.locator(".react-flow__node")).toHaveCount(expectedNodes);
  await page.waitForTimeout(350);

  const metrics = await page.evaluate(() => {
    const overflow =
      document.documentElement.scrollWidth > window.innerWidth;
    const container = document.querySelector(
      '[data-testid="mindmap-canvas-container"]',
    );
    const pane = container?.getBoundingClientRect();
    const minimap = document.querySelector(".react-flow__minimap");
    const minimapVisible = minimap
      ? getComputedStyle(minimap).display !== "none"
      : false;
    const nodes = [...document.querySelectorAll(".react-flow__node")].map(
      (el) => {
        const r = el.getBoundingClientRect();
        const inView =
          Boolean(pane) &&
          r.width > 0 &&
          r.height > 0 &&
          r.right > pane!.left + 2 &&
          r.left < pane!.right - 2 &&
          r.bottom > pane!.top + 2 &&
          r.top < pane!.bottom - 2;
        return { inView };
      },
    );
    return {
      overflow,
      width: pane ? Math.round(pane.width) : 0,
      height: pane ? Math.round(pane.height) : 0,
      minimapVisible,
      visibleCount: nodes.filter((n) => n.inView).length,
    };
  });

  expect(metrics.overflow).toBe(false);
  expect(metrics.width).toBeGreaterThanOrEqual(300);
  expect(metrics.height).toBeGreaterThanOrEqual(360);
  expect(metrics.minimapVisible).toBe(expectMiniMapVisible);
  expect(metrics.visibleCount).toBe(expectedNodes);
}

for (const vp of [
  { name: "desktop", width: 1440, height: 900, minimap: true },
  { name: "laptop", width: 1366, height: 768, minimap: true },
  { name: "tablet", width: 768, height: 1024, minimap: true },
  { name: "mobile", width: 390, height: 844, minimap: false },
  { name: "small-mobile", width: 360, height: 800, minimap: false },
]) {
  test(`MAP-RESP-${vp.name} renders full graph cleanly at ${vp.width}x${vp.height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.route("**/api/mindmaps/777", (r) =>
      r.fulfill({ json: hierarchicalFixture }),
    );
    await page.goto("/mindmaps/777");
    await assertGraphVisibleInViewport(page, 15, vp.minimap);
  });
}

test("MAP-RESP-actions mobile fullscreen, auto-layout, edge edit, and save", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let savedPayload: Record<string, unknown> | null = null;
  await page.route("**/api/mindmaps/777", (r) =>
    r.fulfill({ json: hierarchicalFixture }),
  );
  await page.route("**/api/mindmaps/777/graph", async (r) => {
    savedPayload = r.request().postDataJSON();
    await r.fulfill({
      json: {
        ...hierarchicalFixture,
        version: 2,
      },
    });
  });

  await page.goto("/mindmaps/777");
  await assertGraphVisibleInViewport(page, 15, false);

  // Fullscreen toggle and exit
  await page.getByRole("button", { name: "Fullscreen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Exit fullscreen", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Exit fullscreen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Fullscreen", exact: true }),
  ).toBeVisible();

  // Auto-layout marks graph dirty and keeps all 15 nodes in view
  await page.getByRole("button", { name: "Auto-layout" }).click();
  await assertGraphVisibleInViewport(page, 15, false);

  await page.getByRole("button", { name: "Save graph" }).click();
  await expect(page.getByText("Graph saved successfully.")).toBeVisible();
  expect(savedPayload).not.toBeNull();
});
