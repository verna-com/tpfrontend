/**
 * Every /v1 endpoint the frontend uses. The HTTP adapter, the MSW mock API and
 * the generated OpenAPI document (scripts/generate-openapi.ts) all read this
 * table, so they cannot drift apart. `schema` names a type exported from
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
}

/** Endpoints that are not plain collection operations. */
export const actions = {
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
  },
  "purchasing.settings.get": {
    method: "get",
    path: "/v1/purchasing/settings",
    summary: "Purchasing settings for the selected company",
    response: "PurchaseSettings",
  },
  "accounts.settings.get": {
    method: "get",
    path: "/v1/accounts/settings",
    summary: "Receivables and payables settings",
    response: "AccountsSettings",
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
