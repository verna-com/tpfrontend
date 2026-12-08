import type { Permission, Role, User } from "@/types/domain";
import { messages } from "@/lib/messages";
/**
 * Role permission sets. Each matches a column of the role table in
 * docs/REDESIGN-PLAN.md section 5: page-level ":view" permissions decide which
 * sections, pages and routes a role can open (src/lib/navigation.ts); action
 * permissions decide what it can do there.
 */

const salesFull: Permission[] = [
  "sales:view",
  "customers:view",
  "customers:edit",
  "invoices:view",
  "invoices:create",
  "invoices:post",
  "invoices:cancel",
  "invoices:approve",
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
];
const inventoryValue: Permission[] = [
  "products:viewCost",
  "stock:viewValue",
  "stock:reverse",
];
const catalogueControls: Permission[] = [
  "products:create",
  "products:edit",
  "products:import",
  "inventorySettings:manage",
];

const procurementFull: Permission[] = [
  "purchase:view",
  "suppliers:view",
  "suppliers:edit",
  "suppliers:viewBank",
  "supplierPrices:manage",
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
  "purchase:viewCost",
  "purchaseSettings:manage",
];

const financeFull: Permission[] = [
  "payments:view",
  "receivables:view",
  "receipts:view",
  "payables:view",
  "supplierPayments:view",
  "supplierPayments:record",
  "receipts:record",
  "payments:record",
];

const reportsFull: Permission[] = [
  "reports:view",
  "stockReports:view",
  "reports:export",
  "reports:viewFinancial",
  "reports:viewCost",
  "reports:viewMargin",
  "reports:viewTax",
  "dashboards:view",
  "dashboards:customise",
];

const companyAdmin: Permission[] = [
  "users:view",
  "settings:view",
  "masters:manage",
  "taxes:manage",
];

/** Attendance PDF: every staff member views attendance and applies for
 * leave/permission/comp-off; managers approve and manage the module. */
const attendanceSelfService: Permission[] = [
  "attendance:view",
  "attendance:apply",
];
const attendanceControls: Permission[] = [
  "attendance:approve",
  "attendance:manage",
];

/** Administration: system-wide controls, security, compliance */
const administrationView: Permission[] = [
  "admin:system:view",
  "admin:security:view",
  "admin:logs:view",
  "admin:license:view",
];
const administrationManage: Permission[] = [
  "admin:system:manage",
  "admin:security:manage",
  "admin:data:manage",
  "admin:integrations:manage",
  "admin:logs:export",
  "admin:diagnostics:run",
];

/** Employee Management: HR, payroll, performance, training */
const employeesView: Permission[] = [
  "employees:view",
  "recruitment:view",
  "training:view",
];
const employeesHR: Permission[] = [
  "employees:create",
  "employees:edit",
  "recruitment:manage",
  "training:manage",
  "employees:compliance",
];
const payrollFull: Permission[] = [
  "payroll:view",
  "payroll:process",
  "payroll:approve",
  "employees:viewSalary",
  "employees:editSensitive",
];
const performanceManage: Permission[] = [
  "performance:view",
  "performance:setGoals",
  "performance:appraise",
];

export const roles: Role[] = [
  { id: "admin", name: messages.roles.admin, permissions: ["*"] },
  {
    id: "company-manager",
    name: messages.roles.companyManager,
    permissions: [
      "dashboard:view",
      ...salesFull,
      ...salesCompanyControls,
      ...inventoryOperations,
      ...inventoryValue,
      ...catalogueControls,
      ...procurementFull,
      ...financeFull,
      ...reportsFull,
      ...companyAdmin,
      ...attendanceSelfService,
      ...attendanceControls,
      ...employeesView,
      ...employeesHR,
      ...performanceManage,
      ...administrationView,
    ],
  },
  {
    id: "sales-executive",
    name: messages.roles.salesExecutive,
    permissions: [
      "dashboard:view",
      ...attendanceSelfService,
      "sales:view",
      "customers:view",
      "customers:edit",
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
      ...attendanceSelfService,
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
      "receipts:record",
    ],
  },
  {
    // Works with quantities only: no costs, values or finance.
    id: "warehouse-staff",
    name: messages.roles.warehouseStaff,
    permissions: [
      "dashboard:view",
      ...attendanceSelfService,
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
      ...attendanceSelfService,
      "invoices:view",
      "invoices:approve",
      "invoices:cancel",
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
      "taxes:manage",
      "employees:view",
      "employees:viewSalary",
      ...payrollFull,
    ],
  },
  {
    id: "hr-manager",
    name: messages.roles.hrManager || "HR Manager",
    permissions: [
      "dashboard:view",
      ...attendanceSelfService,
      ...attendanceControls,
      ...employeesView,
      ...employeesHR,
      ...payrollFull,
      ...performanceManage,
      "performance:approve",
      "recruitment:offer",
      "employees:offboard",
      "employees:settlement",
      ...reportsFull,
    ],
  },
  {
    id: "payroll-admin",
    name: messages.roles.payrollAdmin || "Payroll Admin",
    permissions: [
      "dashboard:view",
      ...attendanceSelfService,
      "employees:view",
      ...payrollFull,
      "reports:view",
      "reports:export",
    ],
  },
  {
    id: "it-admin",
    name: messages.roles.itAdmin || "IT Administrator",
    permissions: [
      "dashboard:view",
      ...attendanceSelfService,
      ...administrationView,
      ...administrationManage,
      "users:view",
      "settings:view",
    ],
  },
];

/**
 * Live grants per role, seeded from the table above. Administration -> User
 * permission edits these, so a saved matrix changes the menus at once.
 */
const grants = new Map<string, Set<Permission>>(
  roles.map((role) => [role.id, new Set(role.permissions)]),
);

/** The permissions a role currently holds. */
export function rolePermissions(roleId: string): Permission[] {
  return [...(grants.get(roleId) ?? [])];
}

/** Replace every grant of a role (the permission matrix saves this way). */
export function setRolePermissions(roleId: string, permissions: Permission[]) {
  grants.set(roleId, new Set(permissions));
}

/** Grant or revoke one permission on a role. */
export function setRolePermission(
  roleId: string,
  permission: Permission,
  granted: boolean,
) {
  if (roleId === "admin") return;
  const current = new Set(grants.get(roleId) ?? []);
  if (granted) current.add(permission);
  else current.delete(permission);
  grants.set(roleId, current);
}

export function getEffectiveRole(user: User | null): Role | null {
  const roleId = user?.roleId;
  const role = roles.find((item) => item.id === roleId);
  if (!role) return null;
  return { ...role, permissions: rolePermissions(role.id) };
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
