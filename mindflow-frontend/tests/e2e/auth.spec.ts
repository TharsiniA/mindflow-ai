import { test, expect, type Page } from "@playwright/test";

const password = "MindFlow@Test2026";

async function fillRegistration(
  page: Page,
  email: string,
  pwd = password,
  confirm = pwd,
) {
  await page.getByLabel("Full name").fill("MindFlow QA Tester");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(pwd);
  await page.getByLabel("Confirm password").fill(confirm);
}

async function registerAccount(page: Page, email: string) {
  await page.goto("/register");
  await fillRegistration(page, email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

async function login(page: Page, email: string, pwd = password) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(pwd);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("AUTH-001 Login page rendering", async ({ page }) => {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
});

test("AUTH-002 Registration page rendering", async ({ page }) => {
  await page.goto("/register");
  await expect(
    page.getByRole("heading", { name: "Create your account" }),
  ).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await expect(page.getByLabel("Confirm password")).toBeVisible();
});

test("AUTH-003 Empty login form validation", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page.getByText("Enter your password")).toBeVisible();
});

test("AUTH-004 Invalid email validation", async ({ page }) => {
  await login(page, "invalid-email");
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("AUTH-005 Short password validation", async ({ page }) => {
  await page.goto("/register");
  await fillRegistration(page, "qa@example.com", "123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByText("Use at least 8 characters", { exact: true }),
  ).toBeVisible();
});

test("AUTH-006 Password mismatch validation", async ({ page }) => {
  await page.goto("/register");
  await fillRegistration(page, "qa@example.com", password, "Different@123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Passwords do not match")).toBeVisible();
});

test("AUTH-007 Password visibility toggle", async ({ page }) => {
  await page.goto("/login");
  const input = page.getByLabel("Password", { exact: true });
  await input.fill(password);
  await expect(input).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show", exact: true }).click();
  await expect(input).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide", exact: true }).click();
  await expect(input).toHaveAttribute("type", "password");
});

test.describe("Live backend authentication", () => {
  const email = `qa.${Date.now()}@example.com`;

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await registerAccount(page, email);
    await page.close();
  });

  test("AUTH-008 Successful registration", async ({ page }) => {
    const newEmail = `qa.register.${Date.now()}@example.com`;
    await registerAccount(page, newEmail);
    await expect(page.getByRole("status")).toContainText("Account created");
  });

  test("AUTH-009 Duplicate email registration", async ({ page }) => {
    await page.goto("/register");
    await fillRegistration(page, email);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("AUTH-010 Successful login", async ({ page }) => {
    await login(page, email);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText(email, { exact: true })).toBeVisible();
  });

  test("AUTH-011 Invalid credentials", async ({ page }) => {
    await login(page, email, "WrongPassword@123");
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("AUTH-012 Session persistence after refresh", async ({ page }) => {
    await login(page, email);
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.reload();
    await expect(page.getByText(email, { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("AUTH-014 Logout", async ({ page }) => {
    await login(page, email);
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
  });
});

test("AUTH-013 Protected route without login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});

test("AUTH-015 Mobile responsiveness", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });

  for (const route of ["/login", "/register"]) {
    await page.goto(route);

    await expect(
      page.getByRole("heading", {
        name: route === "/login" ? "Welcome back" : "Create your account",
      }),
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );

    expect(overflow).toBe(false);
  }
});

test("AUTH-016 Light and dark theme rendering", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    await page.goto("/login");
    await page.evaluate(
      (value) => localStorage.setItem("mindflow-theme", value),
      theme,
    );
    await page.reload();
    await expect(page.locator("html")).toHaveClass(
      new RegExp(`\\b${theme}\\b`),
    );
    await expect(
      page.getByRole("heading", { name: "Welcome back" }),
    ).toBeVisible();
  }
});

test("AUTH-017 Cold-start login wait shows status, supports cancel and retry", async ({
  page,
}) => {
  let attempt = 0;
  await page.route("**/api/auth/login", async (route) => {
    attempt++;
    if (attempt === 1) {
      await new Promise((resolve) => setTimeout(resolve, 5500));
      await route.abort();
      return;
    }
    await route.fulfill({
      status: 401,
      json: { message: "Invalid email or password" },
    });
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("slow@example.com");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page.getByRole("button", { name: /Signing in/ })).toBeDisabled();
  await expect(
    page.getByText(/Server is waking up/, { exact: false }),
  ).toBeVisible({ timeout: 7000 });

  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alert")).toContainText("Sign-in cancelled");
  const signInBtn = page.getByRole("button", { name: "Sign in", exact: true });
  await expect(signInBtn).toBeEnabled();

  await signInBtn.click();
  await expect(page.getByRole("alert")).toContainText(
    "Invalid email or password",
  );
  await expect(signInBtn).toBeEnabled();
});

test("AUTH-016 Forgot password shows availability without misleading email delivery", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(page.getByRole("heading", { name: "Forgot password?" })).toBeVisible();
  await expect(page.getByText("Email recovery is not configured yet.", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send reset link" })).toBeDisabled();
  await page.goto("/reset-password");
  await expect(page.getByRole("alert")).toContainText("missing or invalid");
});
