import { expect, type Page } from "@playwright/test";

/** The data mode of this run; playwright.config.ts sets it for every worker. */
export function dataMode(): string {
  return process.env.NEXT_PUBLIC_DATA_MODE ?? "mock";
}

/**
 * Seeded users for sign-in (password "demo", see backend/prisma/seed.ts and
 * src/mocks/seed.ts). Keys are role labels, so specs keep passing the same
 * role name in every mode; the email decides the account in both.
 */
const demoCredentials: Record<string, string> = {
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

/** Signs in through the login page with email + password in every mode. */
export async function signIn(page: Page, role?: string) {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Sign in to your workspace" }),
  ).toBeVisible();
  const email = demoCredentials[role ?? "Super admin"];
  if (!email) throw new Error(`No seeded user for role "${role}"`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("demo");
  await page
    .getByRole("button", {
      name: dataMode() === "http" ? "Sign in" : "Sign in to demo workspace",
    })
    .click();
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
