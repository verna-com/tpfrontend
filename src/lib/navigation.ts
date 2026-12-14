import type { IconName } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { hasPermission } from "@/lib/permissions";
import type { Permission, User } from "@/types/domain";

/**
 * Information architecture: one grouped sidebar (sections -> pages) plus
 * in-page tabs. The same table drives menus, the command palette and the route
 * guard, so a role can only open what it can see. See docs/REDESIGN-PLAN.md.
 */

export interface NavTab {
  label: string;
  href: string;
  permission: Permission;
}

export interface NavPage {
  id: string;
  label: string;
  icon: IconName;
  tabs: NavTab[];
  /** Deeper routes owned by this page (detail and edit screens). */
  matches?: { prefix: string; permission: Permission }[];
  /** Sub-pages listed under this page in the sidebar, e.g. Organisation master. */
  children?: NavPage[];
}

export type SectionId =
  | "home"
  | "sales"
  | "inventory"
  | "procurement"
  | "finance"
  | "reports"
  | "attendance"
  | "employees"
  | "admin"
  | "administration";

export interface NavSection {
  id: SectionId;
  label: string;
  icon: IconName;
  pages: NavPage[];
}

const p = messages.pages;
const tab = (label: string, href: string, permission: Permission): NavTab => ({
  label,
  href,
  permission,
});
const page = (
  id: string,
  label: string,
  icon: IconName,
  tabs: NavTab[],
  matches?: NavPage["matches"],
  children?: NavPage[],
): NavPage => ({
  id,
  label,
  icon,
  tabs,
  ...(matches ? { matches } : {}),
  ...(children ? { children } : {}),
});
const single = (
  id: string,
  label: string,
  icon: IconName,
  href: string,
  permission: Permission,
  matches?: NavPage["matches"],
) => page(id, label, icon, [tab(label, href, permission)], matches);

export const sections: NavSection[] = [
  {
    id: "home",
    label: messages.sections.home,
    icon: "House",
    pages: [single("home", p.home, "House", "/dashboard", "dashboard:view")],
  },
  {
    id: "sales",
    label: messages.sections.sales,
    icon: "ShoppingCart",
    pages: [
      single(
        "customers",
        p.customerOnboarding,
        "Users",
        "/customers",
        "customers:view",
        [
          { prefix: "/customers/", permission: "customers:view" },
          // The invoice list stays routable for the dashboard links, but the
          // Sales menu shows only customer onboarding.
          { prefix: "/invoices", permission: "invoices:view" },
        ],
      ),
    ],
  },
  {
    id: "inventory",
    label: messages.sections.inventory,
    icon: "Boxes",
    pages: [
      single("stock", p.stock, "LayoutDashboard", "/stock", "stock:view"),
      single("products", p.products, "Package", "/products", "products:view", [
        { prefix: "/products/new", permission: "products:create" },
        { prefix: "/products/", permission: "products:view" },
      ]),
      single(
        "stock-ledger",
        p.stockLedger,
        "ArrowLeftRight",
        "/stock/ledger",
        "stock:view",
      ),
      single(
        "alerts",
        p.alerts,
        "AlertTriangle",
        "/stock/alerts",
        "stock:view",
      ),
    ],
  },
  {
    id: "procurement",
    label: messages.sections.procurement,
    icon: "Truck",
    pages: [
      single(
        "suppliers",
        p.suppliers,
        "Contact",
        "/suppliers",
        "suppliers:view",
      ),
      single(
        "purchase-orders",
        p.purchaseOrders,
        "ClipboardList",
        "/purchase-orders",
        "purchaseOrders:view",
      ),
      single(
        "goods-receipt",
        p.goodsReceipt,
        "PackageCheck",
        "/goods-receipt",
        "goodsReceived:view",
      ),
      single(
        "supplier-bills",
        p.supplierBills,
        "Receipt",
        "/supplier-bills",
        "bills:view",
      ),
      single(
        "purchase-returns",
        p.purchaseReturns,
        "Undo2",
        "/purchase-returns",
        "purchaseReturns:view",
      ),
    ],
  },
  {
    id: "finance",
    label: messages.sections.finance,
    icon: "Wallet",
    pages: [
      single(
        "receivables",
        p.receivables,
        "CircleDollarSign",
        "/receivables",
        "receivables:view",
      ),
      single("receipts", p.receipts, "HandCoins", "/receipts", "receipts:view"),
      single(
        "payments",
        p.supplierPayments,
        "Banknote",
        "/payments",
        "supplierPayments:view",
      ),
      single(
        "payment-masters",
        p.paymentMasters,
        "Landmark",
        "/payments/masters",
        "payments:view",
      ),
    ],
  },
  {
    id: "reports",
    label: messages.sections.reports,
    icon: "BarChart3",
    pages: [
      single("reports", p.catalogue, "BarChart3", "/reports", "reports:view", [
        { prefix: "/reports/", permission: "reports:view" },
      ]),
      single(
        "stock-reports",
        p.stockReports,
        "Boxes",
        "/stock/reports",
        "stockReports:view",
      ),
    ],
  },
  {
    id: "attendance",
    label: messages.sections.attendance,
    icon: "CalendarClock",
    pages: [
      single(
        "live-track",
        p.liveTrack,
        "Activity",
        "/attendance/live",
        "attendance:view",
      ),
      single(
        "attendance-details",
        p.attendanceDetails,
        "Clock",
        "/attendance",
        "attendance:view",
        [{ prefix: "/attendance/details/", permission: "attendance:view" }],
      ),
      single(
        "leave",
        p.leave,
        "CalendarClock",
        "/attendance/leave",
        "attendance:view",
      ),
      single(
        "permission",
        p.permissionRequests,
        "Clock",
        "/attendance/permission",
        "attendance:view",
      ),
    ],
  },
  {
    id: "employees",
    label: messages.sections.employees,
    icon: "Users",
    pages: [
      single(
        "employee-list",
        p.employeeList,
        "Users",
        "/employees",
        "employees:view",
      ),
      page("employee-master", p.employeeMaster, "Tags", [
        tab(p.employeeStatus, "/employees/master/status", "employees:view"),
        tab(p.employeeType, "/employees/master/type", "employees:view"),
        tab(p.documentMaster, "/employees/master/documents", "employees:view"),
      ]),
    ],
  },
  {
    id: "administration",
    label: messages.sections.administration || "Administration",
    icon: "ShieldCheck",
    pages: [
      single(
        "user-role",
        p.userRole,
        "ShieldCheck",
        "/administration/roles",
        "users:view",
      ),
      single(
        "user-permission",
        p.userPermission,
        "Shield",
        "/administration/permissions",
        "users:view",
      ),
    ],
  },
  {
    id: "admin",
    label: messages.sections.admin,
    icon: "Settings",
    pages: [
      page(
        "organisation",
        p.organisationMaster,
        "Building2",
        [
          tab(
            p.companyMaster,
            "/masters/organisation/company",
            "masters:manage",
          ),
          tab(p.branchMaster, "/masters/organisation/branch", "masters:manage"),
          tab(
            p.departmentMaster,
            "/masters/organisation/department",
            "masters:manage",
          ),
        ],
        undefined,
        [
          single(
            "organisation-company",
            p.companyMaster,
            "Building2",
            "/masters/organisation/company",
            "masters:manage",
          ),
          single(
            "organisation-branch",
            p.branchMaster,
            "Building2",
            "/masters/organisation/branch",
            "masters:manage",
          ),
          single(
            "organisation-department",
            p.departmentMaster,
            "Building2",
            "/masters/organisation/department",
            "masters:manage",
          ),
        ],
      ),
      page(
        "tax-masters",
        p.productTaxMaster,
        "Receipt",
        [
          tab(
            p.productSubcategoryMaster,
            "/masters/product-subcategories",
            "masters:manage",
          ),
          tab(
            p.productCategoryMaster,
            "/masters/product-categories",
            "masters:manage",
          ),
          tab(p.gstRateMaster, "/masters/gst-rates", "masters:manage"),
          tab(p.hsnMaster, "/masters/hsn", "masters:manage"),
          tab(p.tileSpecMaster, "/masters/tile-specs", "masters:manage"),
          tab(p.uomMaster, "/masters/uoms", "masters:manage"),
          tab(p.productMaster, "/masters/product-master", "masters:manage"),
          tab(p.discountMaster, "/masters/discounts", "masters:manage"),
        ],
        undefined,
        [
          single(
            "tax-subcategories",
            p.productSubcategoryMaster,
            "Tags",
            "/masters/product-subcategories",
            "masters:manage",
          ),
          single(
            "tax-categories",
            p.productCategoryMaster,
            "Tags",
            "/masters/product-categories",
            "masters:manage",
          ),
          single(
            "tax-gst-rates",
            p.gstRateMaster,
            "Receipt",
            "/masters/gst-rates",
            "masters:manage",
          ),
          single(
            "tax-hsn",
            p.hsnMaster,
            "ClipboardList",
            "/masters/hsn",
            "masters:manage",
          ),
          single(
            "tax-tile-specs",
            p.tileSpecMaster,
            "Ruler",
            "/masters/tile-specs",
            "masters:manage",
          ),
          single(
            "tax-uoms",
            p.uomMaster,
            "Scale",
            "/masters/uoms",
            "masters:manage",
          ),
          single(
            "tax-product-master",
            p.productMaster,
            "Package",
            "/masters/product-master",
            "masters:manage",
          ),
          single(
            "tax-discounts",
            p.discountMaster,
            "CircleDollarSign",
            "/masters/discounts",
            "masters:manage",
          ),
        ],
      ),
      page(
        "settings",
        p.settings,
        "Settings",
        [
          tab(p.general, "/settings", "settings:view"),
          tab(p.accounts, "/settings/accounts", "settings:view"),
          tab(p.data, "/settings/data", "settings:view"),
        ],
        [{ prefix: "/settings/", permission: "settings:view" }],
      ),
    ],
  },
];

/** Routes outside the sections. `null` means any signed-in user. */
const globalRoutes: { prefix: string; permission: Permission | null }[] = [
  { prefix: "/profile", permission: null },
  { prefix: "/403", permission: null },
  // The old Masters pages are no longer in the menu, so keep them guarded.
  { prefix: "/masters/categories", permission: "masters:manage" },
  { prefix: "/masters/brands", permission: "masters:manage" },
  { prefix: "/masters/units", permission: "masters:manage" },
  { prefix: "/masters/attributes", permission: "masters:manage" },
  { prefix: "/masters/taxes", permission: "taxes:manage" },
  { prefix: "/masters/price-lists", permission: "masters:manage" },
  { prefix: "/masters/divisions", permission: "masters:manage" },
  { prefix: "/masters/branches", permission: "masters:manage" },
  { prefix: "/masters/locations", permission: "masters:manage" },
];

interface RouteRule {
  prefix: string;
  /** Exact routes match only themselves; prefixes also match child routes. */
  exact: boolean;
  permission: Permission | null;
  section: SectionId | null;
  page: NavPage | null;
}

/** A page and every sub-page below it, in menu order. */
export function pagesOf(navPage: NavPage): NavPage[] {
  return [
    navPage,
    ...(navPage.children ?? []).flatMap((child) => pagesOf(child)),
  ];
}

const routeRules: RouteRule[] = [
  ...sections.flatMap((section) =>
    section.pages.flatMap((navPage) =>
      pagesOf(navPage).flatMap((item) => [
        ...item.tabs.map((tabItem) => ({
          prefix: tabItem.href,
          exact: false,
          permission: tabItem.permission,
          section: section.id,
          page: item,
        })),
        ...(item.matches ?? []).map((match) => ({
          prefix: match.prefix,
          exact: false,
          permission: match.permission,
          section: section.id,
          page: item,
        })),
      ]),
    ),
  ),
  ...globalRoutes.map((route) => ({
    ...route,
    exact: false,
    section: null,
    page: null,
  })),
].sort((a, b) => b.prefix.length - a.prefix.length);

function matches(rule: RouteRule, pathname: string) {
  if (pathname === rule.prefix) return true;
  if (rule.exact) return false;
  const base = rule.prefix.endsWith("/") ? rule.prefix : `${rule.prefix}/`;
  return pathname.startsWith(base);
}

/** The most specific rule for a path, or undefined for unknown routes. */
export function routeFor(pathname: string): RouteRule | undefined {
  return routeRules.find((rule) => matches(rule, pathname));
}

export function canOpenRoute(user: User | null, pathname: string): boolean {
  const rule = routeFor(pathname);
  if (!rule) return true;
  if (rule.permission === null) return Boolean(user);
  return hasPermission(user, rule.permission);
}

/** Sections, pages and tabs this user may open, empty ones removed. */
export function visibleSections(user: User | null): NavSection[] {
  const visiblePage = (navPage: NavPage): NavPage | null => {
    const tabs = navPage.tabs.filter((item) =>
      hasPermission(user, item.permission),
    );
    const children = (navPage.children ?? [])
      .map(visiblePage)
      .filter((child): child is NavPage => child !== null);
    if (tabs.length === 0 && children.length === 0) return null;
    return { ...navPage, tabs, children };
  };
  return sections
    .map((section) => ({
      ...section,
      pages: section.pages
        .map(visiblePage)
        .filter((navPage): navPage is NavPage => navPage !== null),
    }))
    .filter((section) => section.pages.length > 0);
}

/** The section and page a path belongs to, for highlighting and tabs. */
export function locate(pathname: string) {
  const rule = routeFor(pathname);
  return {
    sectionId: rule?.section ?? (pathname === "/dashboard" ? "home" : null),
    pageId: rule?.page?.id ?? null,
  };
}

/** Flat list kept for the command palette and placeholder routes. */
export interface NavItem {
  label: string;
  /** For a tab of a page with several tabs: that page's name. */
  page?: string;
  href: string;
  icon: IconName;
  permission: Permission;
  badge?: number;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = sections.map((section) => ({
  label: section.label,
  items: section.pages.flatMap((navPage) =>
    pagesOf(navPage).flatMap((item) =>
      item.tabs.map((tabItem) => ({
        ...(item.tabs.length > 1 && tabItem.label !== item.label
          ? { label: tabItem.label, page: item.label }
          : { label: item.label }),
        href: tabItem.href,
        icon: item.icon,
        permission: tabItem.permission,
      })),
    ),
  ),
}));
