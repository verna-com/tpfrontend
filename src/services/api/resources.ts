/**
 * Every /v1 endpoint the frontend uses. The HTTP adapter and the generated
 * OpenAPI document (scripts/generate-openapi.ts) both read this table, so they
 * cannot drift apart. `schema` names a type exported from
 * src/types.
 */
export type Operation = "list" | "get" | "create" | "update" | "delete";

export interface ResourceSpec {
  path: string;
  schema: string;
  ops: readonly Operation[];
  /** Path parameters identifying one item, in order. Defaults to ["id"]. */
  key?: readonly string[];
  /** Inventory lists also accept a locationId query parameter. */
  inventoryQuery?: boolean;
}

const crud = ["list", "get", "create", "update", "delete"] as const;
const read = ["list", "get"] as const;
const list = ["list"] as const;

const inventory = (path: string, schema: string): ResourceSpec => ({
  path: `/v1/inventory/${path}`,
  schema,
  ops: list,
  inventoryQuery: true,
});

export const resources = {
  catalog: {
    products: { path: "/v1/catalog/products", schema: "Product", ops: crud },
    variants: { path: "/v1/catalog/variants", schema: "Variant", ops: crud },
    categories: {
      path: "/v1/catalog/categories",
      schema: "Category",
      ops: crud,
    },
    divisions: {
      path: "/v1/catalog/divisions",
      schema: "Division",
      ops: ["list", "update"],
    },
    brands: { path: "/v1/catalog/brands", schema: "Brand", ops: crud },
    units: { path: "/v1/catalog/units", schema: "Unit", ops: crud },
    attributes: {
      path: "/v1/catalog/attributes",
      schema: "AttributeDefinition",
      ops: crud,
    },
    taxes: { path: "/v1/catalog/tax-rates", schema: "TaxRate", ops: crud },
    hsnCodes: {
      path: "/v1/catalog/hsn-codes",
      schema: "HSNCode",
      ops: crud,
      key: ["code"],
    },
    priceLists: {
      path: "/v1/catalog/price-lists",
      schema: "PriceList",
      ops: crud,
    },
    prices: {
      path: "/v1/catalog/prices",
      schema: "PriceEntry",
      ops: crud,
      key: ["variantId", "priceListId"],
    },
    activityLogs: {
      path: "/v1/catalog/activity-logs",
      schema: "ActivityLog",
      ops: list,
    },
  },
  inventory: {
    balances: inventory("balances", "StockBalance"),
    batches: inventory("batches", "StockBatch"),
    movements: inventory("movements", "StockMovement"),
    locations: inventory("locations", "Location"),
  },
  sales: {
    customers: {
      path: "/v1/sales/customers",
      schema: "CustomerLite",
      ops: read,
    },
    invoices: { path: "/v1/sales/invoices", schema: "SalesInvoice", ops: read },
  },
  purchasing: {
    suppliers: {
      path: "/v1/purchasing/suppliers",
      schema: "Supplier",
      ops: read,
    },
    supplierItems: {
      path: "/v1/purchasing/supplier-items",
      schema: "SupplierItem",
      ops: read,
    },
    purchaseOrders: {
      path: "/v1/purchasing/purchase-orders",
      schema: "PurchaseOrder",
      ops: read,
    },
    goodsReceipts: {
      path: "/v1/purchasing/goods-receipts",
      schema: "GoodsReceipt",
      ops: read,
    },
    supplierBills: {
      path: "/v1/purchasing/supplier-bills",
      schema: "SupplierBill",
      ops: read,
    },
    returns: {
      path: "/v1/purchasing/returns",
      schema: "PurchaseReturn",
      ops: read,
    },
    payments: {
      path: "/v1/purchasing/payments",
      schema: "SupplierPaymentLite",
      ops: read,
    },
  },
  accounts: {
    customers: {
      path: "/v1/accounts/customers",
      schema: "Customer",
      ops: read,
    },
    openItems: {
      path: "/v1/accounts/open-items",
      schema: "OpenItem",
      ops: list,
    },
    ledger: { path: "/v1/accounts/ledger", schema: "LedgerEntry", ops: list },
    receipts: { path: "/v1/accounts/receipts", schema: "Receipt", ops: list },
    payments: { path: "/v1/accounts/payments", schema: "Payment", ops: list },
    bankAccounts: {
      path: "/v1/accounts/bank-accounts",
      schema: "BankAccount",
      ops: list,
    },
    paymentModes: {
      path: "/v1/accounts/payment-modes",
      schema: "PaymentModeMaster",
      ops: list,
    },
    paymentTerms: {
      path: "/v1/accounts/payment-terms",
      schema: "PaymentTerm",
      ops: list,
    },
  },
  attendance: {
    employees: {
      path: "/v1/attendance/employees",
      schema: "AttendanceEmployee",
      ops: read,
    },
    days: {
      path: "/v1/attendance/days",
      schema: "AttendanceDay",
      ops: read,
    },
    punches: {
      path: "/v1/attendance/punches",
      schema: "AttendancePunch",
      ops: list,
    },
    leaves: {
      path: "/v1/attendance/leaves",
      schema: "LeaveRequest",
      ops: read,
    },
    permissions: {
      path: "/v1/attendance/permissions",
      schema: "PermissionRequest",
      ops: read,
    },
    compOffs: {
      path: "/v1/attendance/comp-offs",
      schema: "CompOffRequest",
      ops: read,
    },
    holidays: {
      path: "/v1/attendance/holidays",
      schema: "Holiday",
      ops: crud,
    },
  },
  hr: {
    employees: {
      path: "/v1/hr/employees",
      schema: "Employee",
      // No delete: an employee is never hard-deleted, only deactivated
      // through an update patch.
      ops: ["list", "get", "create", "update"],
    },
  },
  administration: {
    auditLogs: {
      path: "/v1/administration/audit-logs",
      schema: "AuditEntry",
      ops: list,
    },
  },
  productTaxMaster: {
    gstRates: {
      path: "/v1/product-tax-master/gst-rates",
      schema: "GstRate",
      ops: crud,
    },
    categories: {
      path: "/v1/product-tax-master/categories",
      schema: "ProductCategory",
      ops: crud,
    },
    subcategories: {
      path: "/v1/product-tax-master/subcategories",
      schema: "ProductSubcategory",
      ops: crud,
    },
    hsnCodes: {
      path: "/v1/product-tax-master/hsn-codes",
      schema: "HsnCode",
      ops: crud,
    },
    products: {
      path: "/v1/product-tax-master/products",
      schema: "ProductRecord",
      ops: crud,
    },
    discounts: {
      path: "/v1/product-tax-master/discounts",
      schema: "DiscountRecord",
      ops: crud,
    },
    tileSpecs: {
      path: "/v1/product-tax-master/tile-specs",
      schema: "TileSpec",
      ops: crud,
    },
    uoms: {
      path: "/v1/product-tax-master/uoms",
      schema: "UomRecord",
      ops: crud,
    },
  },
  organisationMaster: {
    companies: {
      path: "/v1/organisation-master/companies",
      schema: "OrganisationCompany",
      ops: crud,
    },
    branches: {
      path: "/v1/organisation-master/branches",
      schema: "OrganisationBranch",
      ops: crud,
    },
    departments: {
      path: "/v1/organisation-master/departments",
      schema: "OrganisationDepartment",
      ops: crud,
    },
  },
  employeeMaster: {
    employees: {
      path: "/v1/employee-master/employees",
      schema: "EmployeeRecord",
      ops: crud,
    },
    statuses: {
      path: "/v1/employee-master/statuses",
      schema: "MasterRecord",
      ops: crud,
    },
    types: {
      path: "/v1/employee-master/types",
      schema: "MasterRecord",
      ops: crud,
    },
    documents: {
      path: "/v1/employee-master/documents",
      schema: "MasterRecord",
      ops: crud,
    },
  },
  dashboard: {
    showcaseProducts: {
      path: "/v1/dev/showcase-products",
      schema: "DemoProduct",
      ops: list,
    },
  },
} as const satisfies Record<string, Record<string, ResourceSpec>>;

export interface ActionSpec {
  method: "get" | "post";
  path: string;
  summary: string;
  request?: string;
  response: string;
  /** Response is `{ rows, total }` of `response` items. */
  listResponse?: boolean;
  successStatus?: 200 | 201;
}

/** Endpoints that are not plain collection operations. */
export const actions = {
  "identity.me": {
    method: "get",
    path: "/v1/me",
    summary:
      "The signed-in user and the companies, branches and divisions they may use",
    response: "OrgContext",
  },
  "catalog.prices.previewBulkAdjustment": {
    method: "post",
    path: "/v1/catalog/price-adjustments/previews",
    summary: "Preview a bulk price change without saving it",
    request: "BulkPriceAdjustmentRequest",
    response: "BulkPriceAdjustmentPreview",
  },
  "catalog.prices.confirmBulkAdjustment": {
    method: "post",
    path: "/v1/catalog/price-adjustments",
    summary: "Apply a previously previewed bulk price change",
    request: "BulkPriceAdjustmentPreview",
    response: "BulkPriceAdjustmentResult",
  },
  "inventory.movements.post": {
    method: "post",
    path: "/v1/inventory/movements",
    summary: "Post a stock movement",
    request: "StockPostingRequest",
    response: "StockMovement",
  },
  "inventory.settings.get": {
    method: "get",
    path: "/v1/inventory/settings",
    summary: "Costing and stock policy for the selected company",
    response: "CostingSettings",
  },
  "sales.settings.get": {
    method: "get",
    path: "/v1/sales/settings",
    summary: "Sales settings for the selected company",
    response: "SalesSettings",
  },
  "sales.invoices.counterSale": {
    method: "post",
    path: "/v1/sales/invoices/counter-sales",
    summary:
      "Confirm a counter sale: invoice, stock OUT and payment in one step",
    request: "CounterSaleRequest",
    response: "SalesInvoice",
    successStatus: 201,
  },
  "sales.invoices.createDraft": {
    method: "post",
    path: "/v1/sales/invoices",
    summary: "Create a draft credit invoice",
    request: "SalesInvoiceRequest",
    response: "SalesInvoice",
    successStatus: 201,
  },
  "sales.invoices.confirm": {
    method: "post",
    path: "/v1/sales/invoices/{id}/confirm",
    summary: "Post a draft invoice and its stock and ledger effects",
    request: "SalesInvoiceConfirmRequest",
    response: "SalesInvoice",
  },
  "sales.invoices.update": {
    method: "post",
    path: "/v1/sales/invoices/{id}",
    summary: "Correct the product quantities on a bill",
    request: "SalesInvoiceUpdateRequest",
    response: "SalesInvoice",
  },
  "sales.invoices.remove": {
    method: "post",
    path: "/v1/sales/invoices/{id}/removal",
    summary: "Delete a bill and the receipts that paid it",
    response: "SalesInvoice",
  },
  "purchasing.settings.get": {
    method: "get",
    path: "/v1/purchasing/settings",
    summary: "Purchasing settings for the selected company",
    response: "PurchaseSettings",
  },
  "purchasing.goods-receipts.create": {
    method: "post",
    path: "/v1/purchasing/goods-receipts",
    summary: "Create a draft goods receipt",
    request: "GoodsReceiptRequest",
    response: "GoodsReceipt",
    successStatus: 201,
  },
  "purchasing.goods-receipts.confirm": {
    method: "post",
    path: "/v1/purchasing/goods-receipts/{id}/confirm",
    summary: "Confirm a goods receipt and post accepted and damaged stock",
    request: "GoodsReceiptConfirmRequest",
    response: "GoodsReceipt",
  },
  "purchasing.supplier-bills.create": {
    method: "post",
    path: "/v1/purchasing/supplier-bills",
    summary: "Create a draft supplier bill from posted goods receipts",
    request: "SupplierBillRequest",
    response: "SupplierBill",
    successStatus: 201,
  },
  "purchasing.supplier-bills.confirm": {
    method: "post",
    path: "/v1/purchasing/supplier-bills/{id}/confirm",
    summary: "Post a supplier bill and its payable open item",
    request: "SupplierBillConfirmRequest",
    response: "SupplierBill",
  },
  "accounts.settings.get": {
    method: "get",
    path: "/v1/accounts/settings",
    summary: "Receivables and payables settings",
    response: "AccountsSettings",
  },
  "accounts.receipts.record": {
    method: "post",
    path: "/v1/accounts/receipts",
    summary: "Record a customer receipt and allocate open items",
    request: "ReceiptRequest",
    response: "Receipt",
    successStatus: 201,
  },
  "accounts.payments.record": {
    method: "post",
    path: "/v1/accounts/payments",
    summary: "Record a supplier payment and allocate payables",
    request: "SupplierPaymentRequest",
    response: "Payment",
    successStatus: 201,
  },
  "accounts.payments.allocate": {
    method: "post",
    path: "/v1/accounts/payments/{id}/allocate",
    summary: "Allocate an unallocated supplier payment to open items",
    request: "PaymentAllocationRequest",
    response: "Payment",
  },
  "accounts.reconciliation.get": {
    method: "get",
    path: "/v1/accounts/reconciliation",
    summary: "Reconcile stock, party balances, open items and payments",
    response: "ReconciliationResult",
  },
  "attendance.punches.record": {
    method: "post",
    path: "/v1/attendance/punches",
    summary: "Record a biometric punch: first in, next out",
    request: "PunchRequest",
    response: "AttendanceDay",
    successStatus: 201,
  },
  "attendance.leaves.apply": {
    method: "post",
    path: "/v1/attendance/leaves",
    summary: "Apply for leave; holidays and weekly offs are not counted",
    request: "LeaveApplyRequest",
    response: "LeaveRequest",
    successStatus: 201,
  },
  "attendance.leaves.decide": {
    method: "post",
    path: "/v1/attendance/leaves/{id}/decision",
    summary: "Approve, reject or cancel a leave request",
    request: "AttendanceDecisionRequest",
    response: "LeaveRequest",
  },
  "attendance.permissions.apply": {
    method: "post",
    path: "/v1/attendance/permissions",
    summary: "Apply for short-time permission during working hours",
    request: "PermissionApplyRequest",
    response: "PermissionRequest",
    successStatus: 201,
  },
  "attendance.permissions.decide": {
    method: "post",
    path: "/v1/attendance/permissions/{id}/decision",
    summary: "Approve or reject a permission request",
    request: "AttendanceDecisionRequest",
    response: "PermissionRequest",
  },
  "attendance.comp-offs.apply": {
    method: "post",
    path: "/v1/attendance/comp-offs",
    summary: "Apply for compensatory off, separate from leave",
    request: "CompOffApplyRequest",
    response: "CompOffRequest",
    successStatus: 201,
  },
  "attendance.comp-offs.decide": {
    method: "post",
    path: "/v1/attendance/comp-offs/{id}/decision",
    summary: "Approve or reject a comp-off request",
    request: "AttendanceDecisionRequest",
    response: "CompOffRequest",
  },
  "reporting.run": {
    method: "post",
    path: "/v1/reports/{id}/runs",
    summary: "Run a report for the selected scope",
    request: "ReportParams",
    response: "ReportResult",
  },
  "dashboard.snapshot": {
    method: "get",
    path: "/v1/dashboard",
    summary: "Dashboard figures for the selected scope",
    response: "DashboardSnapshot",
  },
} as const satisfies Record<string, ActionSpec>;

export type ActionId = keyof typeof actions;

/** Fills `{name}` placeholders in an action path. */
export function actionPath(id: ActionId, params: Record<string, string> = {}) {
  return actions[id].path.replace(/\{(\w+)\}/g, (_, name: string) =>
    encodeURIComponent(params[name] ?? ""),
  );
}
