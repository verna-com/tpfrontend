// @vitest-environment node
import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import {
  canOpenRoute,
  navigation,
  routeFor,
  visibleSections,
  type SectionId,
} from "@/lib/navigation";
import { roles } from "@/lib/permissions";
import { demoUsers } from "@/mocks/seed";

const userFor = (roleId: string) => {
  const user = demoUsers.find((item) => item.roleId === roleId);
  if (!user) throw new Error(`No demo user for ${roleId}`);
  return user;
};

/** docs/REDESIGN-PLAN.md §5, as approved. */
const expectedSections: Record<string, SectionId[]> = {
  "owner-admin": [
    "home",
    "sales",
    "inventory",
    "procurement",
    "finance",
    "reports",
    "group",
    "admin",
  ],
  "company-manager": [
    "home",
    "sales",
    "inventory",
    "procurement",
    "finance",
    "reports",
    "admin",
  ],
  "branch-manager": [
    "home",
    "sales",
    "inventory",
    "procurement",
    "finance",
    "reports",
  ],
  "sales-executive": ["home", "sales", "inventory", "finance", "reports"],
  "billing-clerk": ["home", "sales", "inventory", "finance"],
  "warehouse-staff": ["home", "inventory", "procurement", "reports"],
  "purchase-officer": [
    "home",
    "inventory",
    "procurement",
    "finance",
    "reports",
  ],
  accountant: [
    "home",
    "sales",
    "inventory",
    "procurement",
    "finance",
    "reports",
    "group",
    "admin",
  ],
  viewer: ["home", "inventory", "reports"],
};

describe("sections per role", () => {
  it.each(Object.entries(expectedSections))("%s", (roleId, sections) => {
    expect(visibleSections(userFor(roleId)).map((item) => item.id)).toEqual(
      sections,
    );
  });

  it("gives warehouse staff goods receipt but no other procurement page", () => {
    const procurement = visibleSections(userFor("warehouse-staff")).find(
      (item) => item.id === "procurement",
    );
    expect(procurement?.pages.map((item) => item.id)).toEqual([
      "goods-receipt",
    ]);
  });

  it("never shows an empty page or section", () => {
    for (const roleId of Object.keys(expectedSections))
      for (const section of visibleSections(userFor(roleId))) {
        expect(section.pages.length).toBeGreaterThan(0);
        for (const item of section.pages)
          expect(item.tabs.length).toBeGreaterThan(0);
      }
  });
});

describe("route guard", () => {
  it.each([
    ["viewer", "/receivables"],
    ["viewer", "/invoices"],
    ["warehouse-staff", "/payables"],
    ["warehouse-staff", "/suppliers"],
    ["warehouse-staff", "/reports"],
    ["branch-manager", "/masters/categories"],
    ["branch-manager", "/users-roles"],
    ["branch-manager", "/supplier-bills"],
    ["sales-executive", "/cheques"],
    ["sales-executive", "/billing/counter"],
    ["billing-clerk", "/quotations"],
    ["purchase-officer", "/billing/counter"],
    ["company-manager", "/group"],
    ["accountant", "/group/stock"],
  ])("%s cannot open %s", (roleId, path) => {
    expect(canOpenRoute(userFor(roleId), path)).toBe(false);
  });

  it.each([
    ["warehouse-staff", "/goods-receipt"],
    ["warehouse-staff", "/stock/reports"],
    ["sales-executive", "/crm/pipeline"],
    ["billing-clerk", "/billing/counter"],
    ["accountant", "/group/receivables"],
    ["viewer", "/products/prod-1"],
    ["viewer", "/profile"],
    ["owner-admin", "/settings/system/logs"],
  ])("%s can open %s", (roleId, path) => {
    expect(canOpenRoute(userFor(roleId), path)).toBe(true);
  });

  it("lets nobody in without a session", () => {
    expect(canOpenRoute(null, "/profile")).toBe(false);
    expect(canOpenRoute(null, "/invoices")).toBe(false);
  });

  it("uses the most specific rule", () => {
    expect(routeFor("/products/pricing")?.permission).toBe(
      "products:managePricing",
    );
    expect(routeFor("/products/new")?.permission).toBe("products:create");
    expect(routeFor("/products/prod-1/edit")?.permission).toBe("products:view");
    expect(routeFor("/stock/ledger")?.permission).toBe("stock:view");
    expect(routeFor("/stockroom")).toBeUndefined();
  });
});

describe("command palette", () => {
  // The palette lists every page the route guard allows; it must offer exactly
  // the tabs the role's menus show, no more and no fewer.
  it.each(roles.map((role) => role.id))(
    "offers %s exactly its menu pages",
    (roleId) => {
      const user = userFor(roleId);
      const palette = navigation
        .flatMap((group) => group.items)
        .filter((item) => canOpenRoute(user, item.href))
        .map((item) => item.href);
      const menus = visibleSections(user).flatMap((section) =>
        section.pages.flatMap((navPage) => navPage.tabs.map((tab) => tab.href)),
      );
      expect(palette.sort()).toEqual(menus.sort());
    },
  );
});

describe("coverage", () => {
  const appDir = join(process.cwd(), "src", "app", "(app)");
  function pages(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) return pages(full);
      return name === "page.tsx" ? [relative(appDir, dir)] : [];
    });
  }

  it("has an access rule for every page in the app", () => {
    const routes = pages(appDir)
      .map((dir) => `/${dir.split(sep).join("/")}`)
      .filter((route) => !route.includes("[...slug]"))
      .map((route) => route.replace(/\[[^\]]+\]/g, "sample-id"));
    const uncovered = routes.filter(
      (route) => route !== "/" && !routeFor(route),
    );
    expect(uncovered).toEqual([]);
  });
});
