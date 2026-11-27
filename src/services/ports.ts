/**
 * Data ports: the only contract the UI depends on. Each data mode supplies an
 * implementation (in-memory mock, or HTTP against /v1 served by MSW or a real
 * backend), chosen once in `src/services/registry.ts`.
 *
 * Ports never take permission lists. The server, or the mock server via
 * `demo-session.ts`, derives permitted companies and branches from the session.
 *
 * Scope: the 7 TP One modules (PDF 2 §1) — Dashboard, Master Data, Inventory,
 * Purchase, Billing/POS, Payment, Reports. Group, workflow, audit and the
 * inventory/sales/accounts extras were removed in the TP One scope cut.
 */
import type {
  AccountsSettings,
  BankAccount,
  Customer,
  LedgerEntry,
  OpenItem,
  Payment,
  PaymentModeMaster,
  PaymentTerm,
  Receipt,
} from "@/types/accounts";
import type {
  DashboardSnapshot,
  Division,
  ListResult,
  DemoProduct,
} from "@/types/domain";
import type {
  CostingSettings,
  Location,
  StockBalance,
  StockBatch,
  StockMovement,
  StockPostingRequest,
} from "@/types/inventory";
import type {
  ActivityLog,
  AttributeDefinition,
  Brand,
  BulkPriceAdjustmentPreview,
  BulkPriceAdjustmentRequest,
  BulkPriceAdjustmentResult,
  Category,
  HSNCode,
  PriceEntry,
  PriceEntryKey,
  PriceList,
  Product,
  TaxRate,
  Unit,
  Variant,
} from "@/types/product-master";
import type {
  GoodsReceipt,
  PurchaseOrder,
  PurchaseReturn,
  PurchaseSettings,
  Supplier,
  SupplierBill,
  SupplierItem,
  SupplierPaymentLite,
} from "@/types/purchasing";
import type { ReportParams, ReportResult } from "@/types/reporting";
import type {
  CounterSaleRequest,
  CustomerLite,
  SalesInvoice,
  SalesSettings,
} from "@/types/sales";

/** Organization scope selected in the switchers. Sent as X-Scope-* headers. */
export interface Scope {
  companyId: string | null;
  branchId?: string | null;
  divisionId?: string | null;
}

export type ListFilters = Record<string, string | number | boolean | undefined>;

export interface ListQuery extends Scope {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { id: string; desc: boolean } | null;
  filters?: ListFilters;
}

export interface InventoryQuery extends ListQuery {
  locationId?: string | null;
}

export interface ListPort<T, Q extends ListQuery = ListQuery> {
  list(query: Q): Promise<ListResult<T>>;
}

export interface ReadPort<T> extends ListPort<T> {
  get(id: string, scope: Scope): Promise<T | null>;
}

export interface CrudPort<T, Create = Omit<T, "id">> extends ReadPort<T> {
  create(data: Create, scope: Scope): Promise<T>;
  update(id: string, patch: Partial<T>, scope: Scope): Promise<T>;
  delete(id: string, scope: Scope): Promise<void>;
}

export interface SettingsPort<T> {
  get(scope: Scope): Promise<T>;
}

export interface CatalogPort {
  products: CrudPort<Product>;
  variants: CrudPort<Variant>;
  categories: CrudPort<Category>;
  divisions: ListPort<Division> & {
    update(
      id: string,
      patch: Partial<Division>,
      scope: Scope,
    ): Promise<Division>;
  };
  brands: CrudPort<Brand>;
  units: CrudPort<Unit>;
  attributes: CrudPort<AttributeDefinition>;
  taxes: CrudPort<TaxRate>;
  hsnCodes: ListPort<HSNCode> & {
    get(code: string, scope: Scope): Promise<HSNCode | null>;
    create(
      data: Omit<HSNCode, "code"> & { code?: string },
      scope: Scope,
    ): Promise<HSNCode>;
    update(
      code: string,
      patch: Partial<HSNCode>,
      scope: Scope,
    ): Promise<HSNCode>;
    delete(code: string, scope: Scope): Promise<void>;
  };
  priceLists: CrudPort<PriceList>;
  prices: ListPort<PriceEntry> & {
    get(key: PriceEntryKey, scope: Scope): Promise<PriceEntry | null>;
    create(data: PriceEntry, scope: Scope): Promise<PriceEntry>;
    update(
      key: PriceEntryKey,
      patch: Partial<PriceEntry>,
      scope: Scope,
    ): Promise<PriceEntry>;
    delete(key: PriceEntryKey, scope: Scope): Promise<void>;
    previewBulkAdjustment(
      request: BulkPriceAdjustmentRequest,
      scope: Scope,
    ): Promise<BulkPriceAdjustmentPreview>;
    confirmBulkAdjustment(
      preview: BulkPriceAdjustmentPreview,
      scope: Scope,
    ): Promise<BulkPriceAdjustmentResult>;
  };
  activityLogs: ListPort<ActivityLog>;
}

export interface InventoryPort {
  balances: ListPort<StockBalance, InventoryQuery>;
  /** Shade lots and other batches, filterable by variantId. */
  batches: ListPort<StockBatch, InventoryQuery>;
  movements: ListPort<StockMovement, InventoryQuery> & {
    post(request: StockPostingRequest, scope: Scope): Promise<StockMovement>;
  };
  locations: ListPort<Location, InventoryQuery>;
  settings: SettingsPort<CostingSettings>;
}

export interface SalesPort {
  customers: ReadPort<CustomerLite>;
  invoices: ReadPort<SalesInvoice> & {
    /**
     * Confirm a counter sale (PDF 2 §5): posts the invoice, the stock OUT
     * movements and, when money is received, the payment receipt atomically.
     * Discounts are capped at the signed-in user's maxDiscount% (PDF 1 §3).
     */
    create(request: CounterSaleRequest, scope: Scope): Promise<SalesInvoice>;
  };
  settings: SettingsPort<SalesSettings>;
}

export interface PurchasingPort {
  suppliers: ReadPort<Supplier>;
  supplierItems: ReadPort<SupplierItem>;
  purchaseOrders: ReadPort<PurchaseOrder>;
  goodsReceipts: ReadPort<GoodsReceipt>;
  supplierBills: ReadPort<SupplierBill>;
  returns: ReadPort<PurchaseReturn>;
  payments: ReadPort<SupplierPaymentLite>;
  settings: SettingsPort<PurchaseSettings>;
}

export interface AccountsPort {
  customers: ReadPort<Customer>;
  openItems: ListPort<OpenItem>;
  ledger: ListPort<LedgerEntry>;
  receipts: ListPort<Receipt>;
  payments: ListPort<Payment>;
  bankAccounts: ListPort<BankAccount>;
  /** PDF 1 §13 payment mode master with UTR/cheque reference rules. */
  paymentModes: ListPort<PaymentModeMaster>;
  /** PDF 1 §13 payment terms master: Advance / Immediate / Net 15 / Net 30. */
  paymentTerms: ListPort<PaymentTerm>;
  settings: SettingsPort<AccountsSettings>;
}

export interface ReportingPort {
  run(id: string, params: ReportParams): Promise<ReportResult>;
}

export interface DashboardPort {
  snapshot(scope: Scope): Promise<DashboardSnapshot>;
  /** Synthetic rows for the /dev/components showcase only. */
  showcaseProducts: ListPort<DemoProduct>;
}

export interface Services {
  catalog: CatalogPort;
  inventory: InventoryPort;
  sales: SalesPort;
  purchasing: PurchasingPort;
  accounts: AccountsPort;
  reporting: ReportingPort;
  dashboard: DashboardPort;
}
