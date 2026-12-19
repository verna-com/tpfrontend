// @vitest-environment node
import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import {
  canOpenRoute,
  navigation,
  pagesOf,
  routeFor,
  visibleSections,
  type SectionId,
} from "@/lib/navigation";
import { roles } from "@/lib/permissions";
import type { User } from "@/types/domain";

const userFor = (roleId: string): User => ({
  id: `user-${roleId}`,
  name: roleId,
  email: `${roleId}@tpgroup.in`,
  roleId,
  companyAccess: ["company-tp"],
  branchAccess: ["branch-klp"],
});

/** docs/REDESIGN-PLAN.md §5, as approved. */
const expectedSections: Record<string, SectionId[]> = {
  admin: [
    "home",
    "sales",
    "inventory",
    "procurement",
    "finance",
    "reports",
    "attendance",
    "employees",
    "administration",
    "admin",
  ],
  "company-manager": [
    "home",
    "sales",
    "inventory",
    "procurement",
    "finance",
    "reports",
    "attendance",
    "employees",
    "administration",
    "admin",
  ],
  "sales-executive": [
    "home",
    "sales",
    "inventory",
    "finance",
    "reports",
    "attendance",
  ],
  "billing-clerk": ["home", "sales", "inventory", "finance", "attendance"],
  "warehouse-staff": [
    "home",
    "inventory",
    "procurement",
    "reports",
    "attendance",
  ],
  accountant: [
    "home",
    "sales",
    "inventory",
    "procurement",
    "finance",
    "reports",
    "attendance",
    "employees",
  ],
  "hr-manager": ["home", "reports", "attendance", "employees"],
  "payroll-admin": ["home", "reports", "attendance", "employees"],
  "it-admin": ["home", "attendance", "administration", "admin"],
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
    ["billing-clerk", "/receivables"],
    ["warehouse-staff", "/invoices"],
    ["warehouse-staff", "/suppliers"],
    ["warehouse-staff", "/reports"],
    ["sales-executive", "/masters/categories"],
    ["sales-executive", "/administration/roles"],
    ["sales-executive", "/employees"],
    ["sales-executive", "/supplier-bills"],
    ["warehouse-staff", "/customers"],
  ])("%s cannot open %s", (roleId, path) => {
    expect(canOpenRoute(userFor(roleId), path)).toBe(false);
  });

  it.each([
    ["warehouse-staff", "/goods-receipt"],
    ["warehouse-staff", "/stock/reports"],
    ["sales-executive", "/customers"],
    ["billing-clerk", "/customers"],
    ["accountant", "/supplier-bills"],
    ["billing-clerk", "/products/prod-1"],
    ["accountant", "/profile"],
    ["admin", "/settings/accounts"],
  ])("%s can open %s", (roleId, path) => {
    expect(canOpenRoute(userFor(roleId), path)).toBe(true);
  });

  it("lets nobody in without a session", () => {
    expect(canOpenRoute(null, "/profile")).toBe(false);
    expect(canOpenRoute(null, "/invoices")).toBe(false);
  });

  it("uses the most specific rule", () => {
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
        section.pages.flatMap((navPage) =>
          pagesOf(navPage).flatMap((item) =>
            item.tabs.map((tabItem) => tabItem.href),
          ),
        ),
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
