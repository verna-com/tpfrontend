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
  PaymentAllocationRequest,
  PaymentModeMaster,
  PaymentTerm,
  Receipt,
  ReceiptRequest,
  ReconciliationResult,
  SupplierPaymentRequest,
} from "@/types/accounts";
import type { AuditEntry } from "@/types/administration";
import type {
  BranchInput,
  CompanyInput,
  DepartmentInput,
  LocationInput,
  OrganisationBranch,
  OrganisationCompany,
  OrganisationDepartment,
} from "@/types/organisation-master";
import type {
  DiscountRecord,
  DiscountRecordInput,
  GstRate,
  GstRateInput,
  HsnCode,
  HsnCodeInput,
  ProductCategory,
  ProductCategoryInput,
  ProductRecord,
  ProductRecordInput,
  ProductSubcategory,
  ProductSubcategoryInput,
  TileSpec,
  TileSpecInput,
  UomInput,
  UomRecord,
} from "@/types/product-tax-master";
import type {
  EmployeeInput,
  EmployeeRecord,
  MasterKind,
  MasterRecord,
} from "@/types/employee-master";
import type {
  AttendanceDay,
  AttendanceDecisionRequest,
  AttendanceEmployee,
  AttendancePunch,
  CompOffApplyRequest,
  CompOffRequest,
  Holiday,
  LeaveApplyRequest,
  LeaveRequest,
  PermissionApplyRequest,
  PermissionRequest,
  PunchRequest,
} from "@/types/attendance";
import type {
  Branch,
  Company,
  DashboardSnapshot,
  Division,
  ListResult,
  DemoProduct,
  OrgContext,
  User,
} from "@/types/domain";
import type {
  CostingSettings,
  Location,
  StockBalance,
  StockBatch,
  StockMovement,
  StockPostingRequest,
} from "@/types/inventory";
import type { Employee, NewEmployeeInput } from "@/types/employee-management";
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
  GoodsReceiptConfirmRequest,
  GoodsReceiptRequest,
  PurchaseOrder,
  PurchaseReturn,
  PurchaseSettings,
  Supplier,
  SupplierBill,
  SupplierBillConfirmRequest,
  SupplierBillRequest,
  SupplierItem,
  SupplierPaymentLite,
} from "@/types/purchasing";
import type { ReportParams, ReportResult } from "@/types/reporting";
import type {
  CounterSaleRequest,
  CustomerLite,
  SalesInvoice,
  SalesInvoiceConfirmRequest,
  SalesInvoiceRequest,
  SalesInvoiceUpdateRequest,
  SalesSettings,
} from "@/types/sales";

/** Organization scope selected in the switchers. Sent as X-Scope-* headers. */
export interface Scope {
  companyId: string | null;
  branchId?: string | null;
  divisionId?: string | null;
}

export type ListFilters = Record<string, string | number | boolean | undefined>;

export interface WriteOptions {
  idempotencyKey?: string;
  /** `ETag` from the last read, sent as `If-Match` so a stale write fails with 412. */
  etag?: string;
}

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
  /** `get` plus the record's `ETag`, so an edit form can detect a concurrent write. */
  getWithMeta?(
    id: string,
    scope: Scope,
  ): Promise<{ data: T; etag: string | null } | null>;
}

export interface CrudPort<T, Create = Omit<T, "id">> extends ReadPort<T> {
  create(data: Create, scope: Scope): Promise<T>;
  update(
    id: string,
    patch: Partial<T>,
    scope: Scope,
    options?: WriteOptions,
  ): Promise<T>;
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
  balances: ListPort<StockBalance, InventoryQuery> & {
    updateThreshold(
      variantId: string,
      locationId: string,
      purchaseThreshold: number,
      scope: Scope,
    ): Promise<void>;
  };
  /** Shade lots and other batches, filterable by variantId. */
  batches: ListPort<StockBatch, InventoryQuery>;
  movements: ListPort<StockMovement, InventoryQuery> & {
    post(request: StockPostingRequest, scope: Scope): Promise<StockMovement>;
  };
  locations: ListPort<Location, InventoryQuery> & {
    create(data: Omit<Location, "id">, scope: Scope): Promise<Location>;
    update(
      id: string,
      patch: Partial<Location>,
      scope: Scope,
    ): Promise<Location>;
  };
  settings: SettingsPort<CostingSettings>;
}

export interface SalesPort {
  customers: ReadPort<CustomerLite>;
  invoices: ReadPort<SalesInvoice> & {
    /** Confirm a counter sale and its stock/payment effects atomically. */
    create(
      request: CounterSaleRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<SalesInvoice>;
    createDraft(
      request: SalesInvoiceRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<SalesInvoice>;
    confirm(
      id: string,
      request: SalesInvoiceConfirmRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<SalesInvoice>;
    /** Correct the product quantities on a bill from the bill list. */
    update(
      id: string,
      request: SalesInvoiceUpdateRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<SalesInvoice>;
    /** Delete a bill from the list, with the receipts it was paid with. */
    remove(
      id: string,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<SalesInvoice>;
  };
  settings: SettingsPort<SalesSettings>;
}

export interface PurchasingPort {
  suppliers: ReadPort<Supplier> & {
    create(data: Omit<Supplier, "id">, scope: Scope): Promise<Supplier>;
    update(
      id: string,
      patch: Partial<Supplier>,
      scope: Scope,
    ): Promise<Supplier>;
  };
  supplierItems: ReadPort<SupplierItem>;
  purchaseOrders: ReadPort<PurchaseOrder> & {
    create(
      data: Omit<PurchaseOrder, "id" | "poNo" | "revision">,
      scope: Scope,
    ): Promise<PurchaseOrder>;
    update(
      id: string,
      patch: Partial<PurchaseOrder>,
      scope: Scope,
    ): Promise<PurchaseOrder>;
  };
  goodsReceipts: ReadPort<GoodsReceipt> & {
    create(
      request: GoodsReceiptRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<GoodsReceipt>;
    confirm(
      id: string,
      request: GoodsReceiptConfirmRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<GoodsReceipt>;
  };
  supplierBills: ReadPort<SupplierBill> & {
    create(
      request: SupplierBillRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<SupplierBill>;
    confirm(
      id: string,
      request: SupplierBillConfirmRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<SupplierBill>;
  };
  returns: ReadPort<PurchaseReturn> & {
    create(
      data: Omit<PurchaseReturn, "id" | "debitNoteNo">,
      scope: Scope,
    ): Promise<PurchaseReturn>;
  };
  payments: ReadPort<SupplierPaymentLite>;
  settings: SettingsPort<PurchaseSettings>;
}

export interface AccountsPort {
  customers: ReadPort<Customer> & {
    create(data: Omit<Customer, "id">, scope: Scope): Promise<Customer>;
    update(
      id: string,
      patch: Partial<Customer>,
      scope: Scope,
    ): Promise<Customer>;
  };
  openItems: ListPort<OpenItem>;
  ledger: ListPort<LedgerEntry>;
  receipts: ListPort<Receipt> & {
    record(
      request: ReceiptRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<Receipt>;
  };
  payments: ListPort<Payment> & {
    record(
      request: SupplierPaymentRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<Payment>;
    allocate(
      id: string,
      request: PaymentAllocationRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<Payment>;
  };
  reconcile(scope: Scope): Promise<ReconciliationResult>;
  bankAccounts: ListPort<BankAccount> & {
    create(data: Omit<BankAccount, "id">, scope: Scope): Promise<BankAccount>;
    update(
      id: string,
      patch: Partial<BankAccount>,
      scope: Scope,
    ): Promise<BankAccount>;
  };
  /** PDF 1 §13 payment mode master with UTR/cheque reference rules. */
  paymentModes: ListPort<PaymentModeMaster> & {
    create(
      data: Omit<PaymentModeMaster, "id">,
      scope: Scope,
    ): Promise<PaymentModeMaster>;
    update(
      id: string,
      patch: Partial<PaymentModeMaster>,
      scope: Scope,
    ): Promise<PaymentModeMaster>;
  };
  /** PDF 1 §13 payment terms master: Advance / Immediate / Net 15 / Net 30. */
  paymentTerms: ListPort<PaymentTerm> & {
    create(data: Omit<PaymentTerm, "id">, scope: Scope): Promise<PaymentTerm>;
    update(
      id: string,
      patch: Partial<PaymentTerm>,
      scope: Scope,
    ): Promise<PaymentTerm>;
  };
  settings: SettingsPort<AccountsSettings>;
}

/** Attendance Management (Attendance PDF): six sub-divisions, no payroll. */
export interface AttendancePort {
  employees: ReadPort<AttendanceEmployee>;
  /** One record per employee per day; filter by employeeId, date or month. */
  days: ReadPort<AttendanceDay>;
  punches: ListPort<AttendancePunch> & {
    record(
      request: PunchRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<AttendanceDay>;
  };
  leaves: ReadPort<LeaveRequest> & {
    apply(
      request: LeaveApplyRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<LeaveRequest>;
    decide(
      id: string,
      request: AttendanceDecisionRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<LeaveRequest>;
  };
  permissions: ReadPort<PermissionRequest> & {
    apply(
      request: PermissionApplyRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<PermissionRequest>;
    decide(
      id: string,
      request: AttendanceDecisionRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<PermissionRequest>;
  };
  compOffs: ReadPort<CompOffRequest> & {
    apply(
      request: CompOffApplyRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<CompOffRequest>;
    decide(
      id: string,
      request: AttendanceDecisionRequest,
      scope: Scope,
      options?: WriteOptions,
    ): Promise<CompOffRequest>;
  };
  holidays: CrudPort<Holiday>;
}

export interface ReportingPort {
  run(id: string, params: ReportParams): Promise<ReportResult>;
}

export interface DashboardPort {
  snapshot(scope: Scope): Promise<DashboardSnapshot>;
  /** Synthetic rows for the /dev/components showcase only. */
  showcaseProducts: ListPort<DemoProduct>;
}

/** Employee Management (People & HR): the employee master through the chain. */
export interface HrPort {
  employees: ListPort<Employee> & {
    get(id: string, scope: Scope): Promise<Employee | null>;
    create(data: NewEmployeeInput, scope: Scope): Promise<Employee>;
    update(
      id: string,
      patch: Partial<Employee>,
      scope: Scope,
    ): Promise<Employee>;
  };
}

export interface AdministrationPort {
  auditLogs: ListPort<AuditEntry>;
}

/** Employee management: the three masters and the flat employee list. */
export interface EmployeeMasterPort {
  employees: {
    list(): Promise<EmployeeRecord[]>;
    save(input: EmployeeInput): Promise<EmployeeRecord>;
    remove(id: string): Promise<void>;
  };
  masters: {
    list(kind: MasterKind): Promise<MasterRecord[]>;
    save(
      kind: MasterKind,
      input: { id?: string; name: string; active: boolean },
    ): Promise<MasterRecord>;
    remove(kind: MasterKind, id: string): Promise<void>;
  };
}

/** Organisation master: company, branch, department and location records. */
export interface OrganisationMasterPort {
  companies: {
    list(): Promise<OrganisationCompany[]>;
    save(input: CompanyInput): Promise<OrganisationCompany>;
    remove(id: string): Promise<void>;
  };
  branches: {
    list(): Promise<OrganisationBranch[]>;
    save(input: BranchInput): Promise<OrganisationBranch>;
    remove(id: string): Promise<void>;
  };
  departments: {
    list(): Promise<OrganisationDepartment[]>;
    save(input: DepartmentInput): Promise<OrganisationDepartment>;
    remove(id: string): Promise<void>;
  };
  locations: {
    list(): Promise<Location[]>;
    save(input: LocationInput): Promise<Location>;
    remove(id: string): Promise<void>;
  };
}

/** Tax, category, HSN, product and discount masters. */
export interface ProductTaxMasterPort {
  gstRates: {
    list(): Promise<GstRate[]>;
    save(input: GstRateInput): Promise<GstRate>;
    remove(id: string): Promise<void>;
  };
  categories: {
    list(): Promise<ProductCategory[]>;
    save(input: ProductCategoryInput): Promise<ProductCategory>;
    remove(id: string): Promise<void>;
  };
  subcategories: {
    list(): Promise<ProductSubcategory[]>;
    save(input: ProductSubcategoryInput): Promise<ProductSubcategory>;
    remove(id: string): Promise<void>;
  };
  hsnCodes: {
    list(): Promise<HsnCode[]>;
    save(input: HsnCodeInput): Promise<HsnCode>;
    remove(id: string): Promise<void>;
  };
  products: {
    list(): Promise<ProductRecord[]>;
    save(input: ProductRecordInput): Promise<ProductRecord>;
    remove(id: string): Promise<void>;
  };
  discounts: {
    list(): Promise<DiscountRecord[]>;
    save(input: DiscountRecordInput): Promise<DiscountRecord>;
    remove(id: string): Promise<void>;
  };
  tileSpecs: {
    list(): Promise<TileSpec[]>;
    save(input: TileSpecInput): Promise<TileSpec>;
    remove(id: string): Promise<void>;
  };
  uoms: {
    list(): Promise<UomRecord[]>;
    save(input: UomInput): Promise<UomRecord>;
    remove(id: string): Promise<void>;
  };
}

export interface AdminPort {
  companies: {
    list(): Promise<Company[]>;
    update(id: string, patch: Partial<Company>): Promise<Company>;
  };
  branches: {
    list(): Promise<Branch[]>;
    create(data: Omit<Branch, "id">): Promise<Branch>;
    update(id: string, patch: Partial<Branch>): Promise<Branch>;
  };
  users: {
    list(): Promise<User[]>;
    create(data: Omit<User, "id">): Promise<User>;
    update(id: string, patch: Partial<User>): Promise<User>;
  };
}

/** The bootstrap every screen needs before it can render organization scope. */
export interface IdentityPort {
  get(scope: Scope): Promise<OrgContext>;
}

export interface Services {
  identity: IdentityPort;
  catalog: CatalogPort;
  inventory: InventoryPort;
  sales: SalesPort;
  purchasing: PurchasingPort;
  accounts: AccountsPort;
  attendance: AttendancePort;
  hr: HrPort;
  administration: AdministrationPort;
  employeeMaster: EmployeeMasterPort;
  organisationMaster: OrganisationMasterPort;
  productTaxMaster: ProductTaxMasterPort;
  reporting: ReportingPort;
  dashboard: DashboardPort;
  admin: AdminPort;
}
