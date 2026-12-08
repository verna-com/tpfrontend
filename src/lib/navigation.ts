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
}

export type SectionId =
  | "home"
  | "sales"
  | "inventory"
  | "procurement"
  | "finance"
  | "reports"
  | "attendance"
  | "people"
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
): NavPage => ({ id, label, icon, tabs, ...(matches ? { matches } : {}) });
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
      single(
        "comp-off",
        p.compOff,
        "Repeat",
        "/attendance/comp-off",
        "attendance:view",
      ),
      single(
        "holidays",
        p.holidays,
        "Sun",
        "/attendance/holidays",
        "attendance:view",
      ),
    ],
  },
  {
    id: "people",
    label: messages.sections.people || "People & HR",
    icon: "Users",
    pages: [
      single(
        "employees",
        p.employees || "Employees",
        "UserCog",
        "/employees",
        "employees:view",
        [{ prefix: "/employees/", permission: "employees:view" }],
      ),
      page("recruitment", p.recruitment || "Recruitment", "Users", [
        tab(
          p.jobRequisitions || "Job Requisitions",
          "/recruitment/requisitions",
          "recruitment:view",
        ),
        tab(
          p.candidates || "Candidates",
          "/recruitment/candidates",
          "recruitment:view",
        ),
        tab(
          p.onboarding || "Onboarding",
          "/recruitment/onboarding",
          "recruitment:view",
        ),
      ]),
      page("payroll-menu", p.payroll || "Payroll", "Wallet", [
        tab(p.payrollCycle || "Run Payroll", "/payroll", "payroll:view"),
        tab(p.payslips || "Payslips", "/payroll/payslips", "payroll:view"),
        tab(
          p.salaryStructures || "Salary Structures",
          "/payroll/structures",
          "payroll:view",
        ),
        tab(
          p.statutory || "Statutory Compliance",
          "/payroll/statutory",
          "payroll:view",
        ),
      ]),
      single(
        "performance",
        p.performance || "Performance",
        "Target",
        "/performance",
        "performance:view",
      ),
      page("training", p.training || "Training", "GraduationCap", [
        tab(
          p.trainingCatalog || "Training Catalog",
          "/training/catalog",
          "training:view",
        ),
        tab(
          p.trainingCalendar || "Training Calendar",
          "/training/calendar",
          "training:view",
        ),
        tab(
          p.certifications || "Certifications",
          "/training/certifications",
          "training:view",
        ),
      ]),
      single(
        "separation",
        p.separation || "Separation",
        "LogOut",
        "/separation",
        "employees:offboard",
      ),
    ],
  },
  {
    id: "administration",
    label: messages.sections.administration || "Administration",
    icon: "ShieldCheck",
    pages: [
      single(
        "administration-overview",
        p.administrationOverview,
        "LayoutDashboard",
        "/administration",
        "admin:system:view",
      ),
      single(
        "audit-log",
        p.auditLog,
        "History",
        "/administration/audit",
        "admin:logs:view",
      ),
      single(
        "system-status",
        p.systemStatus || "System Status",
        "Activity",
        "/administration/system",
        "admin:system:view",
      ),
      single(
        "security-center",
        p.securityCenter || "Security Center",
        "Shield",
        "/administration/security",
        "admin:security:view",
      ),
      page(
        "data-management",
        p.dataManagement || "Data Management",
        "Database",
        [
          tab(
            p.backupRestore || "Backup & Restore",
            "/administration/backup",
            "admin:data:manage",
          ),
          tab(
            p.importExport || "Import/Export",
            "/administration/data",
            "admin:data:manage",
          ),
          tab(
            p.dataQuality || "Data Quality",
            "/administration/quality",
            "admin:data:manage",
          ),
        ],
      ),
      single(
        "integrations",
        p.integrations || "Integrations",
        "Plug",
        "/administration/integrations",
        "admin:integrations:manage",
      ),
      single(
        "logs",
        p.systemLogs || "Logs & Diagnostics",
        "FileText",
        "/administration/logs",
        "admin:logs:view",
      ),
    ],
  },
  {
    id: "admin",
    label: messages.sections.admin,
    icon: "Settings",
    pages: [
      page("masters", p.masters, "Tags", [
        tab(p.categories, "/masters/categories", "masters:manage"),
        tab(p.brands, "/masters/brands", "masters:manage"),
        tab(p.units, "/masters/units", "masters:manage"),
        tab(p.attributes, "/masters/attributes", "masters:manage"),
        tab(p.taxHsn, "/masters/taxes", "taxes:manage"),
        tab(p.priceLists, "/masters/price-lists", "masters:manage"),
        tab(p.divisions, "/masters/divisions", "masters:manage"),
        tab(p.branches, "/masters/branches", "masters:manage"),
        tab(p.locations, "/masters/locations", "masters:manage"),
      ]),
      single("users", p.usersRoles, "UserCog", "/users-roles", "users:view"),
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
];

interface RouteRule {
  prefix: string;
  /** Exact routes match only themselves; prefixes also match child routes. */
  exact: boolean;
  permission: Permission | null;
  section: SectionId | null;
  page: NavPage | null;
}

const routeRules: RouteRule[] = [
  ...sections.flatMap((section) =>
    section.pages.flatMap((navPage) => [
      ...navPage.tabs.map((item) => ({
        prefix: item.href,
        exact: false,
        permission: item.permission,
        section: section.id,
        page: navPage,
      })),
      ...(navPage.matches ?? []).map((match) => ({
        prefix: match.prefix,
        exact: false,
        permission: match.permission,
        section: section.id,
        page: navPage,
      })),
    ]),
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
  return sections
    .map((section) => ({
      ...section,
      pages: section.pages
        .map((navPage) => ({
          ...navPage,
          tabs: navPage.tabs.filter((item) =>
            hasPermission(user, item.permission),
          ),
        }))
        .filter((navPage) => navPage.tabs.length > 0),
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
    navPage.tabs.map((item) => ({
      ...(navPage.tabs.length > 1 && item.label !== navPage.label
        ? { label: item.label, page: navPage.label }
        : { label: navPage.label }),
      href: item.href,
      icon: navPage.icon,
      permission: item.permission,
    })),
  ),
}));
