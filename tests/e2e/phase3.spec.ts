import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, role?: string) {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Sign in to your workspace" }),
  ).toBeVisible();
  if (role) await page.getByRole("radio", { name: role }).click();
  await page.getByRole("button", { name: "Sign in to demo workspace" }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });
  await expect(
    page.getByRole("main", { name: "Loading your workspace…" }),
  ).toHaveCount(0);
  await expect(page.getByRole("main")).toBeVisible();
}

test("counter billing hard-caps the discount at the cashier's maxDiscount%", async ({
  page,
}) => {
  await signIn(page, "Cashier");
  await page.goto("/billing/counter");
  await expect(
    page.getByRole("heading", { name: "Counter billing", level: 1 }),
  ).toBeVisible();
  // PDF 1 §3: the user's maxDiscount% is shown and enforced in the bill.
  await expect(page.getByText(/capped at 5%/)).toBeVisible();

  await page.getByLabel("Search products").fill("tile");
  const add = page.getByRole("button", { name: "Add" }).first();
  await expect(add).toBeVisible();
  await add.click();
  await expect(page.getByText("Bill (1)")).toBeVisible();

  // 6% is typed, the input clamps to the 5% cap.
  const discount = page.getByLabel(/Discount for/);
  await discount.fill("6");
  await expect(discount).toHaveValue("5");

  await page.getByRole("button", { name: "Exact" }).click();
  await page.getByRole("button", { name: "Confirm sale" }).click();

  // Atomic post: invoice, stock OUT and the cash receipt land together.
  await expect(page.getByText("Sale posted")).toBeVisible();
  await expect(page.getByText(/TP\/26-27\/\d{5}/)).toBeVisible();
  await expect(page.getByText("Paid in full.")).toBeVisible();
});

test("stock overview shows the simplified In/Out/threshold/status view", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/stock");
  await expect(
    page.getByRole("heading", { name: "Stock overview", level: 1 }),
  ).toBeVisible();
  // PDF 2 §4 columns: product, In qty / Out qty / purchase threshold /
  // last updated; current stock = In − Out; status In/Low/Out.
  for (const header of [
    "Product",
    "In qty",
    "Out qty",
    "Current stock",
    "Purchase threshold",
    "Last updated",
    "Status",
  ]) {
    await expect(
      page.getByRole("columnheader", { name: header }),
    ).toBeVisible();
  }
  await expect(page.getByText("Low-stock items")).toBeVisible();
  await expect(page.getByText("At or below purchase threshold")).toBeVisible();
  await expect(page.getByRole("table").getByRole("row").nth(1)).toBeVisible();

  await page.goto("/stock/alerts");
  await expect(
    page.getByRole("heading", { name: "Low-stock alerts", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Low and out-of-stock items" }),
  ).toBeVisible();
});

test("dashboard raises a low-stock alert that links to the alerts screen", async ({
  page,
}) => {
  await signIn(page);
  const alert = page.getByRole("alert").filter({ hasText: "Low-stock alert" });
  await expect(alert).toBeVisible();
  await alert.getByRole("link", { name: "Review stock" }).click();
  await expect(page).toHaveURL(/\/stock\/alerts$/);
  await expect(
    page.getByRole("heading", { name: "Low-stock alerts", level: 1 }),
  ).toBeVisible();
});

test("payment masters list modes, terms and bank/cash accounts", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/payments/masters");
  await expect(
    page.getByRole("heading", { name: "Payment masters", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Payment modes" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Payment terms" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Bank & cash accounts" }),
  ).toBeVisible();
  // PDF 1 §13: UTR/cheque references are required per mode (UPI and NEFT both use UTR).
  await expect(page.getByText("Required — UTR number").first()).toBeVisible();
  await expect(
    page.getByText("Required — Cheque number").first(),
  ).toBeVisible();
  // PDF 1 §13: terms Advance / Immediate / Net 15 / Net 30.
  for (const term of ["Advance", "Immediate", "Net 15", "Net 30"]) {
    await expect(page.getByText(term, { exact: true })).toBeVisible();
  }
  // Bank and cash accounts carry an opening balance.
  await expect(page.getByText("Cash in hand — KLP")).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: "Opening balance" }),
  ).toBeVisible();
});
