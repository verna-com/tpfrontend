import { existsSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { expectPageReady, signIn } from "./helpers";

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

test("profile opens as a dialog from the account menu", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: /Profile options/ }).click();
  await page.getByRole("menuitem", { name: "My profile" }).click();

  const dialog = page.getByRole("dialog", { name: "My profile" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Close", exact: true }),
  ).toBeVisible();
  await expectNoSeriousAxeViolations(page);
});

test("product create and edit open as cards over the list", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/products");

  await page.getByRole("button", { name: "New product", exact: true }).click();
  const createDialog = page.getByRole("dialog", { name: "New product" });
  await expect(createDialog).toBeVisible();
  await expect(createDialog.getByLabel("Product name")).toBeVisible();
  await expectNoSeriousAxeViolations(page);
  await page.keyboard.press("Escape");
  await expect(createDialog).toHaveCount(0);

  // On phones the row actions sit behind the sticky product column.
  if ((page.viewportSize()?.width ?? 0) > 640) {
    await page
      .getByRole("button", { name: "Edit product", exact: true })
      .first()
      .click();
    const editDialog = page.getByRole("dialog", { name: "Edit product" });
    await expect(editDialog).toBeVisible();
    await expect(editDialog.getByLabel("Product name")).not.toHaveValue("", {
      timeout: 10_000,
    });
    await expectNoSeriousAxeViolations(page);
    await editDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(editDialog).toHaveCount(0);
  }
  await expect(page).toHaveURL(/\/products$/);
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
  await expect(page.getByRole("button", { name: "New product" })).toHaveCount(
    0,
  );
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

  if (["msw", "http"].includes(testInfo.config.metadata.dataMode)) {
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
  const initialRowCount = await rows.count();
  const firstInvoice = rows.nth(1).getByRole("cell").nth(1);
  await expect(firstInvoice).toHaveText(/\S/);
  const first = (await firstInvoice.textContent())!;

  await page.getByRole("button", { name: "Next page" }).click();
  await expect(firstInvoice).not.toHaveText(first);

  await page.getByRole("textbox", { name: "Search table" }).fill(first);
  await expect(rows).not.toHaveCount(initialRowCount);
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
