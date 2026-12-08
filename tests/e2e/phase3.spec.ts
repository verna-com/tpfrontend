import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("customer onboarding follows the PDF accordions and posts a bill", async ({
  page,
}) => {
  await signIn(page, "Cashier");
  await page.goto("/customers");
  await expect(
    page.getByRole("heading", { name: "Customer onboarding", level: 1 }),
  ).toBeVisible();
  // PDF 1 §3: the user's maxDiscount% is shown and enforced in the bill.
  await expect(page.getByText(/capped at 5%/)).toBeVisible();
  await page.getByRole("button", { name: "New bill" }).click();

  // Accordion 1 — Billed by: auto from the logged-in user and their branch.
  await expect(page.getByLabel("Employee name")).toHaveValue("Shahina M");
  await expect(page.getByLabel("Employee ID")).not.toHaveValue("");
  await expect(page.getByLabel("Location (branch)")).not.toHaveValue("");
  // …and the customer details below it: name and phone required.
  await page.getByLabel("Customer name *").fill("E2E Onboarding Customer");
  await page.getByLabel("Phone number *").fill("9876500011");
  await page.getByRole("button", { name: "Next", exact: true }).click();

  // Accordion 2 — Billing: the product drives price, HSN, GST and discount.
  const product = page.getByLabel("Product name *").first();
  await expect.poll(() => product.locator("option").count()).toBeGreaterThan(1);
  const tile = (await product.locator("option").allTextContents()).find(
    (text) => /tile/i.test(text),
  );
  expect(tile).toBeTruthy();
  await product.selectOption({ label: tile! });
  await expect(page.getByLabel("HSN number").first()).toHaveValue(/\d{4}/);
  await expect(page.getByLabel("GST").first()).toHaveValue(/\d+%/);
  await expect(page.getByLabel("Discount").first()).toHaveValue(/\d+%/);
  // "Add product" appends another billing row.
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByLabel("Product name *")).toHaveCount(2);

  const next = page.getByRole("button", { name: "Next", exact: true });
  await expect(next).toBeEnabled({ timeout: 10000 });
  await next.click();

  // Accordion 3 — Billing address: employee address is auto, customer is typed.
  await expect(page.getByLabel("Employee billing address")).not.toHaveValue("");
  await page
    .getByLabel("Customer billing address *")
    .fill("12/345, Main Road, Kalpetta");
  await page.getByRole("button", { name: "Create invoice" }).click();

  // Create invoice posts atomically: invoice, stock OUT and the cash receipt.
  await expect(page.getByText("Invoice created")).toBeVisible();
  await expect(page.getByText(/KLP\/INV\/26-27\/\d{5}/)).toBeVisible();
  await expect(page.getByText("Paid in full.")).toBeVisible();
});

test("dashboard exposes the PDF sales filters: view, period, month, year", async ({
  page,
}) => {
  await signIn(page);
  const view = page.getByLabel("View", { exact: true });
  const period = page.getByLabel("Period", { exact: true });
  const year = page.getByLabel("Year", { exact: true });
  await expect(view).toHaveValue("sales");
  await expect(period).toHaveValue("year");
  await expect(year).toHaveValue(String(new Date().getFullYear()));
  // Month only appears when the period is a month.
  await expect(page.getByLabel("Month", { exact: true })).toHaveCount(0);
  await period.selectOption("month");
  await expect(page.getByLabel("Month", { exact: true })).toBeVisible();
  await view.selectOption("product");
  await expect(page.getByText("Product-wise sales")).toBeVisible();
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
