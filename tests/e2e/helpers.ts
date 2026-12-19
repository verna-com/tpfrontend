import { expect, type Page } from "@playwright/test";

/**
 * Seeded users for sign-in (see the backend seed command). Keys are role
 * labels, so specs keep passing the same role name.
 */
const credentials: Record<string, string> = {
  "Super admin": "admin@tpgroup.in",
  Manager: "manager@tpgroup.in",
  Salesperson: "sales@tpgroup.in",
  Storekeeper: "store@tpgroup.in",
  Cashier: "cashier@tpgroup.in",
  Accountant: "accounts@tpgroup.in",
  "HR Manager": "hr@tpgroup.in",
  "Payroll Admin": "payroll@tpgroup.in",
  "IT Administrator": "it@tpgroup.in",
};

/** Signs in through the login page with email + password. */
export async function signIn(page: Page, role?: string) {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Sign in to your workspace" }),
  ).toBeVisible();
  const email = credentials[role ?? "Super admin"];
  if (!email) throw new Error(`No seeded user for role "${role}"`);
  await page.getByLabel("Work email").fill(email);
  await page
    .getByLabel("Password")
    .fill(process.env.TP_DEMO_PASSWORD ?? "tpgroup123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  // The first sign-in also compiles the dashboard on the dev server.
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });
}

/** The loading shell is also a <main>; wait until the real page has rendered. */
export async function expectPageReady(page: Page) {
  await expect(
    page.getByRole("main", { name: "Loading your workspace…" }),
  ).toHaveCount(0);
  await expect(page.getByRole("main")).toBeVisible();
}
