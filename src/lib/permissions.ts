import type { Permission, Role, User } from "@/types/domain";
import { messages } from "@/lib/messages";
/**
 * Role permission sets. Each matches a column of the role table in
 * docs/REDESIGN-PLAN.md section 5: page-level ":view" permissions decide which
 * sections, pages and routes a role can open (src/lib/navigation.ts); action
 * permissions decide what it can do there.
 */

const inbox: Permission[] = [
  "approvals:view",
  "approvals:request",
  "approvals:approve",
  "approvals:withdrawOwn",
  "delegation:manageOwn",
  "notifications:viewOwn",
  "notifications:managePreferences",
];

const salesFull: Permission[] = [
  "sales:view",
  "customers:view",
  "customers:edit",
  "crm:view",
  "crm:create",
  "crm:edit",
  "quotations:view",
  "quotations:create",
  "quotations:edit",
  "quotations:send",
  "quotations:approve",
  "salesOrders:view",
  "salesOrders:create",
  "orders:create",
  "orders:confirm",
  "orders:cancel",
  "challans:view",
  "challans:create",
  "challans:dispatch",
  "invoices:view",
  "invoices:create",
  "invoices:post",
  "invoices:cancel",
  "invoices:approve",
  "returns:view",
  "returns:create",
  "returns:post",
  "debitNotes:view",
  "pos:use",
  "discounts:apply",
  "sales:viewCost",
  "sales:viewMargin",
];
const salesCompanyControls: Permission[] = [
  "invoices:backdate",
  "discounts:overrideLimit",
  "creditLimit:override",
  "salesSettings:manage",
];

const inventoryOperations: Permission[] = [
  "products:view",
  "products:editInventorySettings",
  "stock:view",
  "stock:post",
  "stock:adjust",
  "transfers:view",
  "transfers:create",
  "transfers:dispatch",
  "transfers:receive",
  "adjustments:view",
  "adjustments:create",
  "batches:view",
  "serials:view",
  "counts:view",
  "counts:create",
  "counts:post",
];
const inventoryValue: Permission[] = [
  "products:viewCost",
  "stock:viewValue",
  "stock:reverse",
  "transfers:approve",
  "adjustments:approve",
  "batches:manage",
  "reorder:manage",
];
const catalogueControls: Permission[] = [
  "products:create",
  "products:edit",
  "products:import",
  "products:managePricing",
  "inventorySettings:manage",
];

const procurementFull: Permission[] = [
  "purchase:view",
  "suppliers:view",
  "suppliers:edit",
  "suppliers:viewBank",
  "supplierPrices:manage",
  "requisitions:view",
  "requisitions:create",
  "requisitions:approve",
  "purchaseOrders:view",
  "purchaseOrders:create",
  "po:view",
  "po:create",
  "po:edit",
  "po:approve",
  "po:send",
  "po:cancel",
  "goodsReceived:view",
  "grn:create",
  "grn:post",
  "grn:cancel",
  "bills:view",
  "bills:create",
  "bills:post",
  "bills:cancel",
  "purchaseReturns:view",
  "purchaseReturns:create",
  "purchaseReturns:post",
  "reorder:view",
  "purchase:viewCost",
  "purchaseSettings:manage",
];

const financeFull: Permission[] = [
  "payments:view",
  "receivables:view",
  "creditControl:view",
  "receipts:view",
  "cheques:view",
  "payables:view",
  "supplierPayments:view",
  "supplierPayments:record",
  "books:view",
];

const reportsFull: Permission[] = [
  "reports:view",
  "stockReports:view",
  "kpis:view",
  "reports:builder",
  "reports:schedule",
  "reports:dataQuality",
  "reports:reconcile",
  "reports:export",
  "reports:manageShared",
  "reports:viewFinancial",
  "reports:viewCost",
  "reports:viewMargin",
  "reports:viewTax",
  "reports:viewCrmTeam",
  "reports:viewPerformanceLeaderboard",
  "dashboards:view",
  "dashboards:customise",
];

const companyAdmin: Permission[] = [
  "users:view",
  "settings:view",
  "masters:manage",
  "taxes:manage",
  "policies:view",
  "policies:manage",
  "policies:test",
  "workflowSettings:manage",
  "automation:view",
  "automation:manage",
  "automation:runTest",
  "automation:viewLogs",
  "audit:view",
  "audit:export",
  "approvals:viewAll",
  "approvals:reassign",
  "approvals:bulkApprove",
  "delegation:manageAll",
];

export const roles: Role[] = [
  { id: "owner-admin", name: messages.roles.ownerAdmin, permissions: ["*"] },
  {
    id: "company-manager",
    name: messages.roles.companyManager,
    permissions: [
      "dashboard:view",
      ...inbox,
      ...salesFull,
      ...salesCompanyControls,
      ...inventoryOperations,
      ...inventoryValue,
      ...catalogueControls,
      ...procurementFull,
      ...financeFull,
      ...reportsFull,
      ...companyAdmin,
    ],
  },
  {
    id: "sales-executive",
    name: messages.roles.salesExecutive,
    permissions: [
      "dashboard:view",
      "notifications:viewOwn",
      "sales:view",
      "customers:view",
      "customers:edit",
      "crm:view",
      "crm:create",
      "crm:edit",
      "quotations:view",
      "quotations:create",
      "quotations:edit",
      "quotations:send",
      "salesOrders:view",
      "salesOrders:create",
      "orders:create",
      "orders:confirm",
      "challans:view",
      "discounts:apply",
      "products:view",
      "stock:view",
      "receivables:view",
      "reports:view",
    ],
  },
  {
    id: "billing-clerk",
    name: messages.roles.billingClerk,
    permissions: [
      "dashboard:view",
      "notifications:viewOwn",
      "pos:use",
      "invoices:view",
      "invoices:create",
      "invoices:post",
      "customers:view",
      "discounts:apply",
      "products:view",
      "stock:view",
      "payments:view",
      "receipts:view",
      "cheques:view",
    ],
  },
  {
    // Works with quantities only: no costs, values or finance.
    id: "warehouse-staff",
    name: messages.roles.warehouseStaff,
    permissions: [
      "dashboard:view",
      "notifications:viewOwn",
      ...inventoryOperations,
      "goodsReceived:view",
      "grn:create",
      "grn:post",
      "stockReports:view",
    ],
  },
  {
    id: "accountant",
    name: messages.roles.accountant,
    permissions: [
      "dashboard:view",
      "notifications:viewOwn",
      "invoices:view",
      "invoices:approve",
      "invoices:cancel",
      "returns:view",
      "returns:post",
      "debitNotes:view",
      "sales:viewCost",
      "sales:viewMargin",
      "customers:view",
      "products:view",
      "products:viewCost",
      "stock:view",
      "stock:viewValue",
      "purchaseOrders:view",
      "po:view",
      "bills:view",
      "bills:create",
      "bills:post",
      "bills:cancel",
      "suppliers:viewBank",
      "purchase:viewCost",
      ...financeFull,
      ...reportsFull,
      "reports:viewGroup",
      "group:viewReceivables",
      "group:viewPayables",
      "taxes:manage",
      "audit:view",
    ],
  },
];

export function getEffectiveRole(user: User | null): Role | null {
  const roleId = user?.roleId;
  return roles.find((role) => role.id === roleId) ?? null;
}

export function hasPermission(
  user: User | null,
  permission: Permission,
): boolean {
  const effectiveRole = getEffectiveRole(user);
  if (!effectiveRole) return false;
  return (
    effectiveRole.permissions.includes("*") ||
    effectiveRole.permissions.includes(permission)
  );
}

export function canViewGroup(user: User | null): boolean {
  return hasPermission(user, "reports:viewGroup");
}
