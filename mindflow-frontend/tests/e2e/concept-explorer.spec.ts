import { test, expect } from "@playwright/test";

const graph = {
  id: 123, title: "Computer Networks", version: 2,
  nodes: [
    { id: 1, label: "Networks", positionX: 0, positionY: 0 },
    { id: 2, label: "Transport layer", positionX: 320, positionY: 0 },
    { id: 3, label: "TCP", positionX: 595, positionY: 0 },
    { id: 4, label: "Routing", positionX: -320, positionY: 0 },
  ],
  edges: [
    { id: 11, sourceNodeId: 1, targetNodeId: 2, label: "includes" },
    { id: 12, sourceNodeId: 2, targetNodeId: 3, label: "uses" },
    { id: 13, sourceNodeId: 1, targetNodeId: 4, label: "includes" },
  ],
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("mindflow-token", "mock-session"));
  await page.route("**/api/auth/me", (r) => r.fulfill({ json: { id: 1, fullName: "QA", email: "qa@example.com", role: "USER" } }));
  await page.route("**/api/mindmaps/123", (r) => r.fulfill({ json: graph }));
  await page.route("**/api/notes/mindmaps/123/nodes/*", (r) => r.fulfill({ json: [] }));
});

test("EXPLORE-001 collapse and expand without deleting graph data", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/mindmaps/123");
  const navigation = page.getByRole("region", { name: "Mind map navigation" });
  await navigation.getByRole("combobox", { name: "Concept", exact: true }).selectOption("2");
  await navigation.getByRole("button", { name: "Collapse branch" }).click();
  await expect(navigation).toContainText("3/4 concepts visible");
  await expect(page.getByTestId("rf__node-3")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Save graph" })).toBeDisabled();
  await navigation.getByRole("button", { name: "Expand branch" }).click();
  await expect(page.getByTestId("rf__node-3")).toBeVisible();
  await expect(navigation).toContainText("4/4 concepts visible");
  await navigation.getByRole("button", { name: "Focus branch" }).click();
  await expect(navigation).toContainText("2/4 concepts visible");
  await expect(page.getByTestId("rf__node-4")).not.toBeVisible();
  await navigation.getByRole("button", { name: "Show all" }).click();
  await expect(navigation).toContainText("4/4 concepts visible");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("EXPLORE-002 preview suggestions, add selected child and save versioned graph", async ({ page }) => {
  await page.route("**/api/ai/mindmaps/123/nodes/3/expand", async (r) => {
    expect(r.request().postDataJSON()).toEqual({ expectedVersion: 2 });
    await r.fulfill({ json: { explanation: "TCP provides reliable ordered delivery.", example: "A file download uses acknowledgements.", children: [{ label: "Sequence numbers", relationship: "uses" }, { label: "Flow control", relationship: "includes" }] } });
  });
  await page.route("**/api/mindmaps/123/graph", async (r) => {
    const body = r.request().postDataJSON();
    expect(body.expectedVersion).toBe(2);
    expect(body.nodes).toHaveLength(5);
    expect(body.nodes.some((n: { label: string }) => n.label === "Flow control")).toBe(false);
    expect(body.edges.some((e: { source: string; label: string }) => e.source === "3" && e.label === "uses")).toBe(true);
    const added = body.nodes.find((n: { label: string }) => n.label === "Sequence numbers");
    await r.fulfill({ json: { ...graph, version: 3, nodes: [...graph.nodes, { id: 5, label: added.label, positionX: added.positionX, positionY: added.positionY }], edges: [...graph.edges, { id: 14, sourceNodeId: 3, targetNodeId: 5, label: "uses" }] } });
  });
  await page.goto("/mindmaps/123");
  await page.getByRole("region", { name: "Mind map navigation" }).getByRole("combobox", { name: "Concept", exact: true }).selectOption("3");
  const explorer = page.getByRole("region", { name: "Concept explorer" });
  await explorer.getByRole("button", { name: "Explore concept" }).click();
  await expect(explorer.getByText("TCP provides reliable ordered delivery.")).toBeVisible();
  await explorer.getByRole("checkbox", { name: /Flow control/ }).uncheck();
  await explorer.getByRole("button", { name: "Add 1 selected concepts" }).click();
  await expect(page.getByText("Added 1 concepts. Save graph to keep your new branches.")).toBeVisible();
  await page.getByRole("button", { name: "Save graph" }).click();
  await expect(page.getByText("Graph saved successfully.")).toBeVisible();
  await expect(page.getByTestId("rf__node-5")).toBeVisible();
});

test("EXPLORE-003 failed generation leaves saved graph intact and supports retry", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/ai/mindmaps/123/nodes/3/expand", (r) => {
    calls++;
    return calls === 1 ? r.fulfill({ status: 502, json: { message: "AI temporarily unavailable" } }) : r.fulfill({ json: { explanation: "TCP is reliable.", example: "File transfer.", children: [] } });
  });
  await page.goto("/mindmaps/123");
  await page.getByRole("region", { name: "Mind map navigation" }).getByRole("combobox", { name: "Concept", exact: true }).selectOption("3");
  const explorer = page.getByRole("region", { name: "Concept explorer" });
  await explorer.getByRole("button", { name: "Explore concept" }).click();
  await expect(explorer.getByRole("alert")).toContainText("AI temporarily unavailable");
  await expect(page.getByRole("button", { name: "Save graph" })).toBeDisabled();
  await explorer.getByRole("button", { name: "Explore concept" }).click();
  await expect(explorer.getByText("TCP is reliable.")).toBeVisible();
});
