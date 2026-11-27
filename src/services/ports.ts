/**
 * Data ports: the only contract the UI depends on. Each data mode supplies an
 * implementation (in-memory mock, or HTTP against /v1 served by MSW or a real
 * backend), chosen once in `src/services/registry.ts`.
 *
 * Ports never take permission lists. The server, or the mock server via
 * `demo-session.ts`, derives permitted companies and branches from the session.
 */
import type {
  AccountsSettings,
  BankAccount,
  Cheque,
  Customer,
  LedgerEntry,
  OpenItem,
  Payment,
  Receipt,
  Reminder,
} from "@/types/accounts";
import type {
  AuditEntry,
  AuditEntryInput,
  AuditVerification,
} from "@/types/audit";
import type {
  DashboardSnapshot,
  Division,
  ListResult,
  DemoProduct,
} from "@/types/domain";
import type {
  BranchProfile,
  CompanyProfile,
  ConsolidationSettings,
  DivisionAssignment,
  Group,
  InterCompanyRelationship,
  InterCompanySettlement,
  InterCompanyTransaction,
  PartyCompanyProfile,
  SharedMasterPolicy,
} from "@/types/group";
import type {
  CostingSettings,
  Location,
  ReorderRule,
  StockAdjustment,
  StockBalance,
  StockBatch,
  StockCount,
  StockMovement,
  StockPostingRequest,
  StockSerial,
  StockTransfer,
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
  PurchaseRequisition,
  PurchaseReturn,
  PurchaseSettings,
  Supplier,
  SupplierBill,
  SupplierItem,
  SupplierPaymentLite,
} from "@/types/purchasing";
import type { ReportParams, ReportResult } from "@/types/reporting";
import type {
  CustomerLite,
  DebitNote,
  DeliveryChallan,
  SalesInvoice,
  SalesOrder,
  SalesQuotation,
  SalesReturn,
  SalesSettings,
} from "@/types/sales";
import type {
  ApprovalAction,
  ApprovalPolicy,
  ApprovalRequest,
  AutomationRule,
  Delegation,
  Notification,
  RuleRun,
  WorkflowSettings,
} from "@/types/workflow";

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
  movements: ListPort<StockMovement, InventoryQuery> & {
    post(request: StockPostingRequest, scope: Scope): Promise<StockMovement>;
  };
  locations: ListPort<Location, InventoryQuery>;
  batches: ListPort<StockBatch, InventoryQuery>;
  serials: ListPort<StockSerial, InventoryQuery>;
  transfers: ListPort<StockTransfer, InventoryQuery>;
  adjustments: ListPort<StockAdjustment, InventoryQuery>;
  counts: ListPort<StockCount, InventoryQuery>;
  reorderRules: ListPort<ReorderRule, InventoryQuery>;
  settings: SettingsPort<CostingSettings>;
}

export interface SalesPort {
  customers: ReadPort<CustomerLite>;
  quotations: ReadPort<SalesQuotation>;
  orders: ReadPort<SalesOrder>;
  challans: ReadPort<DeliveryChallan>;
  invoices: ReadPort<SalesInvoice>;
  creditNotes: ReadPort<SalesReturn>;
  debitNotes: ReadPort<DebitNote>;
  settings: SettingsPort<SalesSettings>;
}

export interface PurchasingPort {
  suppliers: ReadPort<Supplier>;
  supplierItems: ReadPort<SupplierItem>;
  requisitions: ReadPort<PurchaseRequisition>;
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
  cheques: ListPort<Cheque>;
  reminders: ListPort<Reminder>;
  bankAccounts: ListPort<BankAccount>;
  settings: SettingsPort<AccountsSettings>;
}

export interface GroupPort {
  group: { get(): Promise<Group> };
  companies: ReadPort<CompanyProfile>;
  branches: ListPort<BranchProfile>;
  assignments: ListPort<DivisionAssignment>;
  sharedMasterPolicies: ListPort<SharedMasterPolicy>;
  partyProfiles: ListPort<PartyCompanyProfile>;
  relationships: ListPort<InterCompanyRelationship>;
  transactions: ListPort<InterCompanyTransaction>;
  settlements: ListPort<InterCompanySettlement>;
  settings: SettingsPort<ConsolidationSettings>;
}

export interface WorkflowPort {
  requests: ReadPort<ApprovalRequest>;
  policies: ListPort<ApprovalPolicy>;
  actions: ListPort<ApprovalAction>;
  delegations: ListPort<Delegation>;
  rules: ListPort<AutomationRule>;
  runs: ListPort<RuleRun>;
  notifications: ListPort<Notification>;
  settings: SettingsPort<WorkflowSettings>;
}

export interface ReportingPort {
  run(id: string, params: ReportParams): Promise<ReportResult>;
}

export interface AuditPort {
  list(query: {
    search?: string;
  }): Promise<{ rows: AuditEntry[]; total: number }>;
  verify(): Promise<AuditVerification>;
  record(input: AuditEntryInput): Promise<AuditEntry>;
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
  group: GroupPort;
  workflow: WorkflowPort;
  reporting: ReportingPort;
  audit: AuditPort;
  dashboard: DashboardPort;
}
