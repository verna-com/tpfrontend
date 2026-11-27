import { existsSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, role?: string) {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Sign in to your workspace" }),
  ).toBeVisible();

  if (role) {
    await page.getByRole("radio", { name: role }).click();
  }

  await page.getByRole("button", { name: "Sign in to demo workspace" }).click();
  // The first sign-in also compiles the dashboard on the dev server.
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });
  await expectPageReady(page);
}

/** The loading shell is also a <main>; wait until the real page has rendered. */
async function expectPageReady(page: Page) {
  await expect(
    page.getByRole("main", { name: "Loading your workspace…" }),
  ).toHaveCount(0);
  await expect(page.getByRole("main")).toBeVisible();
}

async function expectNoSeriousAxeViolations(page: Page) {
  // Toasts are transient and may be fading behind a dialog overlay.
  const results = await new AxeBuilder({ page })
    .exclude("[data-sonner-toaster]")
    .analyze();
  expect(
    results.violations.filter(
      (violation) =>
        violation.impact === "critical" || violation.impact === "serious",
    ),
  ).toEqual([]);
}

test("login and dashboard meet the accessibility smoke gate", async ({
  page,
}) => {
  await page.goto("/login");
  await expectNoSeriousAxeViolations(page);

  await signIn(page);
  await expect(
    // The greeting follows the time of day, and CI runs in UTC.
    page.getByRole("heading", { name: /^Good (morning|afternoon|evening)/ }),
  ).toBeVisible();
  await expectNoSeriousAxeViolations(page);
});

test("command palette input stays inside its dialog row", async ({ page }) => {
  await signIn(page);
  await page.keyboard.press("Control+k");

  const dialog = page.getByRole("dialog", {
    name: "Search and quick actions",
  });
  const input = dialog.getByPlaceholder("Search pages and actions…");
  const escapeKey = dialog.getByText("ESC", { exact: true });
  await expect(dialog).toBeVisible();
  await expect(input).toBeFocused();

  const [dialogBox, inputBox, escapeBox] = await Promise.all([
    dialog.boundingBox(),
    input.boundingBox(),
    escapeKey.boundingBox(),
  ]);
  expect(dialogBox).not.toBeNull();
  expect(inputBox).not.toBeNull();
  expect(escapeBox).not.toBeNull();
  expect(inputBox!.x).toBeGreaterThanOrEqual(dialogBox!.x);
  expect(inputBox!.x + inputBox!.width).toBeLessThanOrEqual(escapeBox!.x);

  await input.fill("products");
  await expect(dialog.getByText("Products", { exact: true })).toBeVisible();
  await expectNoSeriousAxeViolations(page);
});

test("responsive shell exposes a usable mobile navigation drawer", async ({
  page,
}) => {
  await signIn(page);
  if ((page.viewportSize()?.width ?? 0) > 640) {
    await page.setViewportSize({ width: 390, height: 844 });
  }

  const menuButton = page.getByRole("button", { name: "Open navigation menu" });
  await expect(menuButton).toBeVisible();
  await menuButton.click();
  await expect(
    page.getByRole("dialog", { name: "Main navigation" }),
  ).toBeVisible();
  await expectNoSeriousAxeViolations(page);
});

test("restricted product cost data is absent for a storekeeper", async ({
  page,
}) => {
  await signIn(page, "Storekeeper");
  // Navigate directly: on mobile the sidebar link sits inside the closed drawer.
  await page.goto("/products");
  await expect(page).toHaveURL(/\/products$/);
  await expect(
    page.getByRole("heading", { name: "Product master", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("link", { name: "New product" })).toHaveCount(0);
  await expect(page.getByText("Cost price", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Margin", { exact: true })).toHaveCount(0);
});

test("product rows load through the active data layer", async ({
  page,
}, testInfo) => {
  const apiStatuses: number[] = [];
  page.on("response", (response) => {
    if (new URL(response.url()).pathname.startsWith("/api/v1/"))
      apiStatuses.push(response.status());
  });
  await signIn(page);
  await page.goto("/products");
  const firstRow = page.getByRole("table").getByRole("row").nth(1);
  await expect(firstRow.getByRole("link").first()).toBeVisible();

  if (testInfo.config.metadata.dataMode === "msw") {
    expect(apiStatuses.length).toBeGreaterThan(0);
    expect(apiStatuses.every((status) => status < 400)).toBe(true);
  } else {
    expect(apiStatuses).toEqual([]);
  }
});

test("list pages page and search through the active data layer", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/invoices");
  await expectPageReady(page);
  const rows = page.getByRole("table").getByRole("row");
  const firstInvoice = rows.nth(1).getByRole("cell").nth(1);
  await expect(firstInvoice).toHaveText(/\S/);
  const first = (await firstInvoice.textContent())!;

  await page.getByRole("button", { name: "Next page" }).click();
  await expect(firstInvoice).not.toHaveText(first);

  await page.getByRole("textbox", { name: "Search table" }).fill(first);
  await expect(rows).toHaveCount(2);
  await expect(firstInvoice).toHaveText(first);
});

test("high-use routes load and retain accessible landmarks", async ({
  page,
}) => {
  await signIn(page);
  for (const route of [
    "/stock",
    "/invoices",
    "/purchase-orders",
    "/receivables",
    "/settings",
  ]) {
    await page.goto(route);
    await expectPageReady(page);
  }
});

test("routes cut from scope return the not-found screen", async ({ page }) => {
  await signIn(page);
  for (const route of ["/quotations", "/approvals", "/group", "/payables"]) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  }
});

test("dashboard visual baseline remains stable", async ({ page }, testInfo) => {
  // Baselines are per OS. Generate Linux ones for CI with the command in docs/TESTING.md.
  const updating = ["all", "changed"].includes(testInfo.config.updateSnapshots);
  test.skip(
    !updating && !existsSync(testInfo.snapshotPath("dashboard.png")),
    `No ${process.platform} baseline yet`,
  );
  // The baseline says "Good morning": pin the clock so it matches all day.
  await page.clock.setFixedTime(new Date("2026-10-28T09:00:00"));
  await signIn(page);
  // A half-loaded page can also look stable: wait for the figures, the chart
  // (it loads on its own) and the sign-in toast to go.
  await expect(page.locator(".animate-pulse")).toHaveCount(0);
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  await expect(page).toHaveScreenshot("dashboard.png", {
    fullPage: true,
    animations: "disabled",
    maxDiffPixelRatio: 0.01,
  });
});
