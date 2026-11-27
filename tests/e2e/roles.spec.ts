import { expect, test, type Page } from "@playwright/test";
import { canOpenRoute, visibleSections } from "@/lib/navigation";
import { roles } from "@/lib/permissions";
import type { User } from "@/types/domain";

/** Mirrors docs/REDESIGN-PLAN.md §5; the unit test checks all six roles. */
const cases = [
  {
    role: "Storekeeper",
    sections: ["Home", "Inventory", "Procurement", "Reports"],
    allowed: "/goods-receipt",
    forbidden: "/invoices",
  },
  {
    role: "Salesperson",
    sections: ["Home", "Sales", "Inventory", "Finance", "Reports"],
    allowed: "/customers",
    forbidden: "/billing/counter",
  },
  {
    role: "Cashier",
    sections: ["Home", "Sales", "Inventory", "Finance"],
    allowed: "/billing/counter",
    forbidden: "/purchase-orders",
  },
];

async function signInAs(page: Page, role: string) {
  await page.goto("/login");
  await page.getByRole("radio", { name: role }).click();
  await page.getByRole("button", { name: "Sign in to demo workspace" }).click();
  // The first sign-in also compiles the dashboard on the dev server.
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });
}

test.describe("role-based workspace", () => {
  test.skip(
    ({ viewport }) => (viewport?.width ?? 0) < 1280,
    "Section tabs show as pills from the xl breakpoint",
  );

  for (const { role, sections, allowed, forbidden } of cases) {
    test(`${role} sees only its sections and cannot open other pages`, async ({
      page,
    }) => {
      await signInAs(page, role);
      const nav = page.getByRole("navigation", { name: "Sections" });
      await expect(nav.getByRole("link")).toHaveText(sections);

      await page.goto(allowed);
      await expect(
        page.getByRole("heading", { name: "Access denied" }),
      ).toHaveCount(0);

      await page.goto(forbidden);
      await expect(
        page.getByRole("heading", { name: "Access denied" }),
      ).toBeVisible();
    });
  }
});

/**
 * Menus list only what a role can open, but links inside pages are written by
 * hand. Visit the first tab of every page a role can reach and check each link
 * in the page body against the rule the route guard uses.
 */
test.describe("links inside pages", () => {
  test.skip(
    ({ viewport }) => (viewport?.width ?? 0) < 1280,
    "Runs once, on desktop",
  );

  // The owner can open everything, so no link can be wrong for it.
  for (const role of roles.filter((item) => item.id !== "owner-admin")) {
    test(`${role.name} is only offered pages it can open`, async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.config.metadata.dataMode !== "mock",
        "Runs once, with mock data",
      );
      test.setTimeout(180_000);
      const user = { roleId: role.id } as User;
      await signInAs(page, role.name);
      const offending: string[] = [];
      for (const section of visibleSections(user)) {
        for (const navPage of section.pages) {
          const href = navPage.tabs[0]!.href;
          await page.goto(href);
          await expect(
            page.getByRole("main", { name: "Loading your workspace…" }),
          ).toHaveCount(0);
          // Lists and widgets render their links once their data arrives.
          await page
            .locator(".animate-pulse")
            .first()
            .waitFor({ state: "detached", timeout: 5000 })
            .catch(() => {});
          const links = await page
            .locator("main a[href^='/']")
            .evaluateAll((items) =>
              items.map((item) => item.getAttribute("href")!),
            );
          for (const link of links)
            if (!canOpenRoute(user, link.split(/[?#]/)[0]!))
              offending.push(`${href} links to ${link}`);
        }
      }
      expect(offending).toEqual([]);
    });
  }
});
