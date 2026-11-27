import type { IconName } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { hasPermission } from "@/lib/permissions";
import type { Permission, User } from "@/types/domain";

/**
 * Information architecture: top-bar sections → left-rail pages → in-page tabs.
 * The same table drives menus, the command palette and the route guard, so a
 * role can only open what it can see. See docs/REDESIGN-PLAN.md §4–5.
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
  | "group"
  | "admin";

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
        "sales-overview",
        p.overview,
        "LayoutDashboard",
        "/sales",
        "sales:view",
      ),
      single(
        "customers",
        p.customers,
        "Users",
        "/customers",
        "customers:view",
        [{ prefix: "/customers/", permission: "customers:view" }],
      ),
      page("crm", p.crm, "Kanban", [
        tab(p.leads, "/crm/leads", "crm:view"),
        tab(p.pipeline, "/crm/pipeline", "crm:view"),
        tab(p.followUps, "/crm/follow-ups", "crm:view"),
      ]),
      single(
        "quotations",
        p.quotations,
        "FileText",
        "/quotations",
        "quotations:view",
      ),
      page("orders", p.orders, "ClipboardList", [
        tab(p.salesOrders, "/sales-orders", "salesOrders:view"),
        tab(p.challans, "/challans", "challans:view"),
      ]),
      page("invoices", p.invoices, "Receipt", [
        tab(p.invoices, "/invoices", "invoices:view"),
        tab(p.creditNotes, "/returns", "returns:view"),
        tab(p.debitNotes, "/debit-notes", "debitNotes:view"),
      ]),
      single(
        "counter",
        p.counterBilling,
        "Store",
        "/billing/counter",
        "pos:use",
      ),
    ],
  },
  {
    id: "inventory",
    label: messages.sections.inventory,
    icon: "Boxes",
    pages: [
      single("stock", p.stock, "LayoutDashboard", "/stock", "stock:view"),
      page(
        "products",
        p.products,
        "Package",
        [
          tab(p.products, "/products", "products:view"),
          tab(p.pricing, "/products/pricing", "products:managePricing"),
        ],
        [
          { prefix: "/products/new", permission: "products:create" },
          { prefix: "/products/", permission: "products:view" },
        ],
      ),
      page("movements", p.movements, "ArrowLeftRight", [
        tab(p.stockLedger, "/stock/ledger", "stock:view"),
        tab(p.transfers, "/transfers", "transfers:view"),
        tab(p.adjustments, "/adjustments", "adjustments:view"),
      ]),
      page("batches", p.batchesSerials, "Layers3", [
        tab(p.batches, "/stock/batches", "batches:view"),
        tab(p.serials, "/stock/serials", "serials:view"),
      ]),
      single(
        "counts",
        p.stockCounts,
        "ListChecks",
        "/stock/counts",
        "counts:view",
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
        "purchase-overview",
        p.overview,
        "LayoutDashboard",
        "/purchase",
        "purchase:view",
      ),
      page("suppliers", p.suppliers, "Contact", [
        tab(p.suppliers, "/suppliers", "suppliers:view"),
        tab(
          p.supplierPrices,
          "/suppliers/price-lists",
          "supplierPrices:manage",
        ),
      ]),
      single(
        "requisitions",
        p.requisitions,
        "FilePen",
        "/requisitions",
        "requisitions:view",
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
      single(
        "reorder",
        p.reorder,
        "Repeat",
        "/purchase/reorder",
        "reorder:view",
      ),
    ],
  },
  {
    id: "finance",
    label: messages.sections.finance,
    icon: "Wallet",
    pages: [
      page("receivables", p.receivables, "CircleDollarSign", [
        tab(p.openItems, "/receivables", "receivables:view"),
        tab(p.ageing, "/receivables/ageing", "receivables:view"),
        tab(p.credit, "/receivables/credit", "creditControl:view"),
        tab(p.collections, "/receivables/collections", "receivables:view"),
        tab(p.statements, "/receivables/statements", "receivables:view"),
      ]),
      page("receipts", p.receipts, "HandCoins", [
        tab(p.receipts, "/receipts", "receipts:view"),
        tab(p.advances, "/receivables/advances", "receipts:view"),
        tab(p.cheques, "/cheques", "cheques:view"),
        tab(p.settlements, "/receivables/settlements", "receipts:view"),
      ]),
      page("payables", p.payables, "Banknote", [
        tab(p.billsDue, "/payables", "payables:view"),
        tab(p.supplierPayments, "/payments", "supplierPayments:view"),
      ]),
      single("books", p.books, "Landmark", "/finance/books", "books:view"),
    ],
  },
  {
    id: "reports",
    label: messages.sections.reports,
    icon: "BarChart3",
    pages: [
      single(
        "catalogue",
        p.catalogue,
        "BarChart3",
        "/reports",
        "reports:view",
        [{ prefix: "/reports/", permission: "reports:view" }],
      ),
      single(
        "stock-reports",
        p.stockReports,
        "Boxes",
        "/stock/reports",
        "stockReports:view",
      ),
      single("kpis", p.kpis, "Gauge", "/reports/kpis", "kpis:view"),
      single(
        "builder",
        p.builder,
        "Wand2",
        "/reports/builder",
        "reports:builder",
      ),
      page("saved", p.savedScheduled, "CalendarClock", [
        tab(p.saved, "/reports/saved", "reports:view"),
        tab(p.schedules, "/reports/schedules", "reports:schedule"),
      ]),
      single(
        "data-quality",
        p.dataQuality,
        "CheckCircle2",
        "/reports/data-quality",
        "reports:dataQuality",
      ),
      single(
        "reconciliation",
        p.reconciliation,
        "Scale",
        "/reports/reconciliation",
        "reports:reconcile",
      ),
    ],
  },
  {
    id: "group",
    label: messages.sections.group,
    icon: "Building2",
    pages: [
      single(
        "group-overview",
        p.groupOverview,
        "LayoutDashboard",
        "/group",
        "group:view",
      ),
      page("companies", p.companiesBranches, "Building2", [
        tab(p.companies, "/group/companies", "companies:view"),
        tab(p.branches, "/group/branches", "companies:view"),
      ]),
      page("inter-company", p.interCompany, "ArrowLeftRight", [
        tab(p.matrix, "/group/inter-company", "interCompany:view"),
        tab(
          p.transactions,
          "/group/inter-company/transactions",
          "interCompany:view",
        ),
        tab(
          p.relationships,
          "/group/inter-company/relationships",
          "interCompany:view",
        ),
        tab(
          p.settlements,
          "/group/inter-company/settlements",
          "interCompany:view",
        ),
      ]),
      page("consolidated", p.consolidated, "Layers3", [
        tab(p.receivables, "/group/receivables", "group:viewReceivables"),
        tab(p.payables, "/group/payables", "group:viewPayables"),
        tab(p.stock, "/group/stock", "group:viewStock"),
        tab(p.performance, "/group/performance", "group:viewPerformance"),
      ]),
      single(
        "shared-masters",
        p.sharedMasters,
        "Tags",
        "/group/shared-masters",
        "sharedMasters:manage",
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
      ]),
      single("users", p.usersRoles, "UserCog", "/users-roles", "users:view"),
      page("approval-rules", p.approvalRules, "Workflow", [
        tab(p.policies, "/approvals/policies", "policies:view"),
        tab(p.delegation, "/approvals/delegation", "delegation:manageAll"),
        tab(p.insights, "/approvals/insights", "approvals:viewAll"),
      ]),
      page("automation", p.automation, "Wrench", [
        tab(p.rules, "/automation", "automation:view"),
        tab(p.runs, "/automation/runs", "automation:viewLogs"),
      ]),
      single("audit", p.auditLog, "History", "/audit", "audit:view"),
      page(
        "settings",
        p.settings,
        "Settings",
        [
          tab(p.general, "/settings", "settings:view"),
          tab(p.accounts, "/settings/accounts", "settings:view"),
          tab(p.workflow, "/settings/workflow", "workflowSettings:manage"),
          tab(
            messages.sections.group,
            "/settings/group",
            "groupSettings:manage",
          ),
          tab(p.data, "/settings/data", "settings:view"),
          tab(
            p.notificationHealth,
            "/settings/notifications/health",
            "settings:view",
          ),
          tab(p.system, "/settings/system/config", "settings:view"),
        ],
        [{ prefix: "/settings/", permission: "settings:view" }],
      ),
    ],
  },
];

/** Routes outside the sections. `null` means any signed-in user. */
const globalRoutes: { prefix: string; permission: Permission | null }[] = [
  { prefix: "/approvals", permission: "approvals:view" },
  { prefix: "/notifications", permission: "notifications:viewOwn" },
  { prefix: "/profile", permission: null },
  { prefix: "/help", permission: null },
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
