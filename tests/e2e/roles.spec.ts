import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";
import { canOpenRoute, visibleSections } from "@/lib/navigation";
import { roles } from "@/lib/permissions";
import type { User } from "@/types/domain";

/** Mirrors docs/REDESIGN-PLAN.md §5; the unit test checks all six roles. */
const cases = [
  {
    role: "Storekeeper",
    sections: ["Home", "Inventory", "Procurement", "Reports", "Attendance"],
    allowed: "/goods-receipt",
    forbidden: "/invoices",
  },
  {
    role: "Salesperson",
    sections: [
      "Home",
      "Sales",
      "Inventory",
      "Finance",
      "Reports",
      "Attendance",
    ],
    allowed: "/customers",
    forbidden: "/billing/counter",
  },
  {
    role: "Cashier",
    sections: ["Home", "Sales", "Inventory", "Finance", "Attendance"],
    allowed: "/billing/counter",
    forbidden: "/purchase-orders",
  },
];

test.describe("role-based workspace", () => {
  test.skip(
    ({ viewport }) => (viewport?.width ?? 0) < 1280,
    "The grouped sidebar shows from the md breakpoint",
  );

  for (const { role, sections, allowed, forbidden } of cases) {
    test(`${role} sees only its sections and cannot open other pages`, async ({
      page,
    }) => {
      await signIn(page, role);
      const nav = page.getByRole("navigation", { name: "Main navigation" });
      for (const label of sections)
        await expect(
          nav.getByText(label, { exact: true }).first(),
        ).toBeVisible();
      await expect(nav.getByText("Admin", { exact: true })).toHaveCount(0);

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

  // The admin can open everything, so no link can be wrong for it.
  for (const role of roles.filter((item) => item.id !== "admin")) {
    test(`${role.name} is only offered pages it can open`, async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.config.metadata.dataMode !== "mock",
        "Runs once, with mock data",
      );
      test.setTimeout(180_000);
      const user = { roleId: role.id } as User;
      await signIn(page, role.name);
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
