import * as accounts from "@/services/accounts-services";
import * as attendance from "@/services/attendance-services";
import { auditLogService } from "@/services/administration-services";
import { employeeMasterService } from "@/services/employee-master-store";
import { organisationMasterService } from "@/services/organisation-master-store";
import { productTaxMasterService } from "@/services/product-tax-master-store";
import { hrService } from "@/services/hr-services";
import { demoGrants, resolveDemoIdentity } from "@/services/demo-session";
import { useAppStore } from "@/store/use-app-store";
import * as inventory from "@/services/inventory-services";
import { dashboardService, productService } from "@/services/mock-services";
import * as catalog from "@/services/product-master-services";
import * as purchasing from "@/services/purchasing-services";
import { runReport } from "@/services/reporting-service";
import * as sales from "@/services/sales-services";
import type { ListParams, ListResult } from "@/types/domain";
import { branches, companies, demoUsers, divisions, group } from "@/mocks/seed";
import { ApiError, newRequestId } from "@/lib/api/client";
import type { Employee } from "@/types/employee-management";
import type {
  InventoryQuery,
  ListPort,
  ListQuery,
  ReadPort,
  Scope,
  Services,
  WriteOptions,
} from "@/services/ports";

/** Adds the permissions a server would derive from the session. */
function withGrants<Q extends Scope>(query: Q): Q & ListParams {
  return {
    page: 1,
    pageSize: 50,
    ...query,
    ...demoGrants(query.companyId),
  };
}

type MockList<T> = { list(params: ListParams): Promise<ListResult<T>> };
type MockRead<T> = MockList<T> & {
  get(id: string, scope?: ListParams): Promise<T | null | undefined>;
};

function listOf<T, Q extends ListQuery = ListQuery>(
  service: MockList<T>,
): ListPort<T, Q> {
  return { list: (query) => service.list(withGrants(query)) };
}

function inventoryList<T>(service: MockList<T>): ListPort<T, InventoryQuery> {
  return listOf<T, InventoryQuery>(service);
}

function readOf<T>(service: MockRead<T>): ReadPort<T> {
  return {
    ...listOf<T>(service),
    get: async (id, scope) =>
      (await service.get(id, withGrants(scope))) ?? null,
    // The in-memory store has no version token; a backend would send an ETag.
    getWithMeta: async (id, scope) => {
      const data = (await service.get(id, withGrants(scope))) ?? null;
      return data === null ? null : { data, etag: null };
    },
  };
}

/** CRUD services already take a scope argument; only grants are added. */
function crudOf<
  S extends {
    list(params: ListParams): Promise<ListResult<unknown>>;
    get(id: string, scope: ListParams): Promise<unknown>;
    create(data: never, scope: ListParams): Promise<unknown>;
    update(id: string, patch: never, scope: ListParams): Promise<unknown>;
    delete(id: string, scope: ListParams): Promise<void>;
  },
>(service: S) {
  return {
    list: (query: ListQuery) => service.list(withGrants(query)),
    get: (id: string, scope: Scope) => service.get(id, withGrants(scope)),
    create: (data: Parameters<S["create"]>[0], scope: Scope) =>
      service.create(data, withGrants(scope)),
    update: (id: string, patch: Parameters<S["update"]>[1], scope: Scope) =>
      service.update(id, patch, withGrants(scope)),
    delete: (id: string, scope: Scope) => service.delete(id, withGrants(scope)),
    getWithMeta: async (id: string, scope: Scope) => {
      const data = (await service.get(id, withGrants(scope))) ?? null;
      return data === null ? null : { data, etag: null };
    },
  } as unknown as {
    getWithMeta(
      id: string,
      scope: Scope,
    ): Promise<{
      data: NonNullable<Awaited<ReturnType<S["get"]>>>;
      etag: null;
    } | null>;
    list(query: ListQuery): ReturnType<S["list"]>;
    get(id: string, scope: Scope): ReturnType<S["get"]>;
    create(
      data: Parameters<S["create"]>[0],
      scope: Scope,
    ): ReturnType<S["create"]>;
    update(
      id: string,
      patch: Parameters<S["update"]>[1],
      scope: Scope,
    ): ReturnType<S["update"]>;
    delete(id: string, scope: Scope): Promise<void>;
  };
}

const companyOf = (scope: Scope) => scope.companyId ?? "";

interface Replay {
  fingerprint: string;
  promise: Promise<unknown>;
}
const replays = new Map<string, Replay>();

/** Explicit keys replay one committed result; requests without a key always execute. */
async function idempotent<T>(
  operation: string,
  options: WriteOptions | undefined,
  scope: Scope,
  payload: unknown,
  run: () => Promise<T>,
): Promise<T> {
  const key = options?.idempotencyKey;
  if (!key) return run();
  const actorId =
    resolveDemoIdentity(useAppStore.getState()).user?.id ?? "anonymous";
  const fingerprint = JSON.stringify({ operation, actorId, scope, payload });
  const existing = replays.get(key);
  if (existing) {
    if (existing.fingerprint !== fingerprint)
      throw new Error(
        "Idempotency key was already used with a different payload",
      );
    return structuredClone(await existing.promise) as T;
  }
  const promise = run();
  replays.set(key, { fingerprint, promise });
  try {
    return structuredClone(await promise);
  } catch (error) {
    replays.delete(key);
    throw error;
  }
}

export const mockServices: Services = {
  identity: {
    get: async () => {
      const user = resolveDemoIdentity(useAppStore.getState()).user;
      if (!user)
        throw new ApiError({
          status: 401,
          code: "UNAUTHENTICATED",
          title: "Not signed in",
          correlationId: newRequestId(),
        });
      const allowed = companies.filter((item) =>
        user.companyAccess.includes(item.id),
      );
      return {
        user,
        group,
        companies: allowed,
        branches: branches.filter(
          (branch) =>
            user.branchAccess.includes(branch.id) &&
            allowed.some((company) => company.id === branch.companyId),
        ),
        divisions: divisions.filter(
          (division) =>
            division.sharedAcrossGroup ||
            division.companyId === undefined ||
            allowed.some((company) => company.id === division.companyId),
        ),
      };
    },
  },
  catalog: {
    products: crudOf(catalog.productMasterProductService),
    variants: crudOf(catalog.productMasterVariantService),
    categories: crudOf(catalog.categoryService),
    divisions: {
      list: (query) => catalog.divisionService.list(withGrants(query)),
      update: (id, patch, scope) =>
        catalog.divisionService.update(id, patch, withGrants(scope)),
    },
    brands: crudOf(catalog.brandService),
    units: crudOf(catalog.unitService),
    attributes: crudOf(catalog.attributeService),
    taxes: crudOf(catalog.taxService),
    hsnCodes: {
      list: (query) => catalog.hsnService.list(withGrants(query)),
      get: (code, scope) => catalog.hsnService.get(code, withGrants(scope)),
      create: (data, scope) =>
        catalog.hsnService.create(data, withGrants(scope)),
      update: (code, patch, scope) =>
        catalog.hsnService.update(code, patch, withGrants(scope)),
      delete: (code, scope) =>
        catalog.hsnService.delete(code, withGrants(scope)),
    },
    priceLists: crudOf(catalog.priceListService),
    prices: {
      list: (query) => catalog.priceService.list(withGrants(query)),
      get: (key, scope) => catalog.priceService.get(key, withGrants(scope)),
      create: (data, scope) =>
        catalog.priceService.create(data, withGrants(scope)),
      update: (key, patch, scope) =>
        catalog.priceService.update(key, patch, withGrants(scope)),
      delete: (key, scope) =>
        catalog.priceService.delete(key, withGrants(scope)),
      previewBulkAdjustment: (request, scope) =>
        catalog.priceService.previewBulkAdjustment(request, withGrants(scope)),
      confirmBulkAdjustment: (preview, scope) =>
        catalog.priceService.confirmBulkAdjustment(preview, withGrants(scope)),
    },
    activityLogs: listOf(catalog.activityLogService),
  },
  inventory: {
    balances: {
      list: (query) => inventory.stockService.balances(withGrants(query)),
      updateThreshold: async (variantId, locationId, purchaseThreshold) => {
        inventory.updatePurchaseThreshold(
          variantId,
          locationId,
          purchaseThreshold,
        );
      },
    },
    batches: inventoryList(inventory.batchService),
    movements: {
      list: (query) => inventory.stockService.ledger(withGrants(query)),
      post: (request) => inventory.stockService.post(request),
    },
    locations: {
      ...inventoryList(inventory.locationService),
      create: (data, scope) =>
        inventory.locationService.create(data, withGrants(scope)),
      update: (id, patch) => inventory.locationService.update(id, patch),
    },
    settings: {
      get: (scope) =>
        inventory.costingSettingsService.get(
          scope.companyId ?? inventory.inventorySeed.settings[0]!.companyId,
        ),
    },
  },
  sales: {
    customers: readOf(sales.customerService),
    invoices: {
      ...readOf(sales.invoiceService),
      create: (request, scope, options) =>
        idempotent("sales.invoices.create", options, scope, request, () =>
          sales.counterSaleService.create(request, withGrants(scope)),
        ),
      createDraft: (request, scope, options) =>
        idempotent("sales.invoices.createDraft", options, scope, request, () =>
          sales.invoiceWorkflowService.createDraft(request, withGrants(scope)),
        ),
      confirm: (id, request, scope, options) =>
        idempotent(
          "sales.invoices.confirm",
          options,
          scope,
          { id, request },
          () =>
            sales.invoiceWorkflowService.confirm(
              id,
              request,
              withGrants(scope),
            ),
        ),
      update: (id, request, scope, options) =>
        idempotent(
          "sales.invoices.update",
          options,
          scope,
          { id, request },
          () =>
            sales.billMaintenanceService.update(id, request, withGrants(scope)),
        ),
      remove: (id, scope, options) =>
        idempotent("sales.invoices.remove", options, scope, { id }, () =>
          sales.billMaintenanceService.remove(id, withGrants(scope)),
        ),
    },
    settings: {
      get: (scope) => sales.salesSettingsService.get(companyOf(scope)),
    },
  },
  purchasing: {
    suppliers: {
      ...readOf(purchasing.supplierService),
      create: (data) => purchasing.supplierService.create(data),
      update: (id, patch) => purchasing.supplierService.update(id, patch),
    },
    supplierItems: readOf(purchasing.supplierItemService),
    purchaseOrders: {
      ...readOf(purchasing.purchaseOrderService),
      create: (data, scope) =>
        purchasing.purchaseOrderService.create(data, withGrants(scope)),
      update: (id, patch) => purchasing.purchaseOrderService.update(id, patch),
    },
    goodsReceipts: {
      ...readOf(purchasing.goodsReceiptService),
      create: (request, scope, options) =>
        idempotent(
          "purchasing.goods-receipts.create",
          options,
          scope,
          request,
          () =>
            purchasing.goodsReceiptWorkflowService.create(
              request,
              withGrants(scope),
            ),
        ),
      confirm: (id, request, scope, options) =>
        idempotent(
          "purchasing.goods-receipts.confirm",
          options,
          scope,
          { id, request },
          () =>
            purchasing.goodsReceiptWorkflowService.confirm(
              id,
              request,
              withGrants(scope),
            ),
        ),
    },
    supplierBills: {
      ...readOf(purchasing.supplierBillService),
      create: (request, scope, options) =>
        idempotent(
          "purchasing.supplier-bills.create",
          options,
          scope,
          request,
          () =>
            purchasing.supplierBillWorkflowService.create(
              request,
              withGrants(scope),
            ),
        ),
      confirm: (id, request, scope, options) =>
        idempotent(
          "purchasing.supplier-bills.confirm",
          options,
          scope,
          { id, request },
          () =>
            purchasing.supplierBillWorkflowService.confirm(
              id,
              request,
              withGrants(scope),
            ),
        ),
    },
    returns: {
      ...readOf(purchasing.purchaseReturnService),
      create: (data, scope) =>
        purchasing.purchaseReturnService.create(data, withGrants(scope)),
    },
    payments: readOf(purchasing.supplierPaymentService),
    settings: {
      get: (scope) => purchasing.purchaseSettingsService.get(companyOf(scope)),
    },
  },
  accounts: {
    customers: {
      ...readOf(accounts.customerService),
      create: (data, scope) =>
        accounts.customerService.create(data, withGrants(scope)),
      update: (id, patch) => accounts.customerService.update(id, patch),
    },
    openItems: listOf(accounts.openItemService),
    ledger: listOf(accounts.ledgerService),
    receipts: {
      ...listOf(accounts.receiptService),
      record: (request, scope, options) =>
        idempotent("accounts.receipts.record", options, scope, request, () =>
          accounts.accountWorkflowService.recordReceipt(
            request,
            withGrants(scope),
          ),
        ),
    },
    payments: {
      ...listOf(accounts.paymentService),
      record: (request, scope, options) =>
        idempotent("accounts.payments.record", options, scope, request, () =>
          accounts.accountWorkflowService.recordPayment(
            request,
            withGrants(scope),
          ),
        ),
      allocate: (id, request, scope, options) =>
        idempotent(
          "accounts.payments.allocate",
          options,
          scope,
          { id, request },
          () =>
            accounts.accountWorkflowService.allocatePayment(
              id,
              request,
              withGrants(scope),
            ),
        ),
    },
    reconcile: (scope) =>
      accounts.accountWorkflowService.reconcile(withGrants(scope)),
    bankAccounts: {
      ...listOf(accounts.bankAccountService),
      create: (data, scope) =>
        accounts.bankAccountService.create(data, withGrants(scope)),
      update: (id, patch) => accounts.bankAccountService.update(id, patch),
    },
    paymentModes: {
      ...listOf(accounts.paymentModeService),
      create: (data) => accounts.paymentModeService.create(data),
      update: (id, patch) => accounts.paymentModeService.update(id, patch),
    },
    paymentTerms: {
      ...listOf(accounts.paymentTermService),
      create: (data) => accounts.paymentTermService.create(data),
      update: (id, patch) => accounts.paymentTermService.update(id, patch),
    },
    settings: { get: () => accounts.accountsSettingsService.get() },
  },
  attendance: {
    employees: readOf(attendance.employeeService),
    days: readOf(attendance.dayService),
    punches: {
      ...listOf(attendance.punchService),
      record: (request, scope, options) =>
        idempotent("attendance.punches.record", options, scope, request, () =>
          attendance.punchService.record(request, withGrants(scope)),
        ),
    },
    leaves: {
      ...readOf(attendance.leaveService),
      apply: (request, scope, options) =>
        idempotent("attendance.leaves.apply", options, scope, request, () =>
          attendance.leaveService.apply(request, withGrants(scope)),
        ),
      decide: (id, request, scope, options) =>
        idempotent(
          "attendance.leaves.decide",
          options,
          scope,
          { id, request },
          () => attendance.leaveService.decide(id, request, withGrants(scope)),
        ),
    },
    permissions: {
      ...readOf(attendance.permissionService),
      apply: (request, scope, options) =>
        idempotent(
          "attendance.permissions.apply",
          options,
          scope,
          request,
          () => attendance.permissionService.apply(request, withGrants(scope)),
        ),
      decide: (id, request, scope, options) =>
        idempotent(
          "attendance.permissions.decide",
          options,
          scope,
          { id, request },
          () =>
            attendance.permissionService.decide(id, request, withGrants(scope)),
        ),
    },
    compOffs: {
      ...readOf(attendance.compOffService),
      apply: (request, scope, options) =>
        idempotent("attendance.comp-offs.apply", options, scope, request, () =>
          attendance.compOffService.apply(request, withGrants(scope)),
        ),
      decide: (id, request, scope, options) =>
        idempotent(
          "attendance.comp-offs.decide",
          options,
          scope,
          { id, request },
          () =>
            attendance.compOffService.decide(id, request, withGrants(scope)),
        ),
    },
    holidays: crudOf(attendance.holidayService),
  },
  hr: {
    employees: {
      ...listOf<Employee>(hrService.employees),
      get: async (id, scope) =>
        (await hrService.employees.get(id, withGrants(scope))) ?? null,
      create: (data, scope) =>
        hrService.employees.create(data, withGrants(scope)),
      update: (id, patch, scope) =>
        hrService.employees.update(id, patch, withGrants(scope)),
    },
  },
  administration: {
    auditLogs: listOf(auditLogService),
  },
  employeeMaster: {
    employees: {
      list: () => employeeMasterService.listEmployees(),
      save: (input) => employeeMasterService.saveEmployee(input),
      remove: (id) => employeeMasterService.removeEmployee(id),
    },
    masters: {
      list: (kind) => employeeMasterService.listMasters(kind),
      save: (kind, input) => employeeMasterService.saveMaster(kind, input),
      remove: (kind, id) => employeeMasterService.removeMaster(kind, id),
    },
  },
  organisationMaster: {
    companies: {
      list: () => organisationMasterService.listCompanies(),
      save: (input) => organisationMasterService.saveCompany(input),
      remove: (id) => organisationMasterService.removeCompany(id),
    },
    branches: {
      list: () => organisationMasterService.listBranches(),
      save: (input) => organisationMasterService.saveBranch(input),
      remove: (id) => organisationMasterService.removeBranch(id),
    },
    departments: {
      list: () => organisationMasterService.listDepartments(),
      save: (input) => organisationMasterService.saveDepartment(input),
      remove: (id) => organisationMasterService.removeDepartment(id),
    },
    locations: {
      list: () => organisationMasterService.listLocations(),
      save: (input) => organisationMasterService.saveLocation(input),
      remove: (id) => organisationMasterService.removeLocation(id),
    },
  },
  productTaxMaster: {
    gstRates: {
      list: () => productTaxMasterService.listGstRates(),
      save: (input) => productTaxMasterService.saveGstRate(input),
      remove: (id) => productTaxMasterService.removeGstRate(id),
    },
    categories: {
      list: () => productTaxMasterService.listCategories(),
      save: (input) => productTaxMasterService.saveCategory(input),
      remove: (id) => productTaxMasterService.removeCategory(id),
    },
    subcategories: {
      list: () => productTaxMasterService.listSubcategories(),
      save: (input) => productTaxMasterService.saveSubcategory(input),
      remove: (id) => productTaxMasterService.removeSubcategory(id),
    },
    hsnCodes: {
      list: () => productTaxMasterService.listHsnCodes(),
      save: (input) => productTaxMasterService.saveHsnCode(input),
      remove: (id) => productTaxMasterService.removeHsnCode(id),
    },
    products: {
      list: () => productTaxMasterService.listProducts(),
      save: (input) => productTaxMasterService.saveProduct(input),
      remove: (id) => productTaxMasterService.removeProduct(id),
    },
    discounts: {
      list: () => productTaxMasterService.listDiscounts(),
      save: (input) => productTaxMasterService.saveDiscount(input),
      remove: (id) => productTaxMasterService.removeDiscount(id),
    },
    tileSpecs: {
      list: () => productTaxMasterService.listTileSpecs(),
      save: (input) => productTaxMasterService.saveTileSpec(input),
      remove: (id) => productTaxMasterService.removeTileSpec(id),
    },
    uoms: {
      list: () => productTaxMasterService.listUoms(),
      save: (input) => productTaxMasterService.saveUom(input),
      remove: (id) => productTaxMasterService.removeUom(id),
    },
  },
  reporting: {
    run: async (id, params) => runReport(id, params),
  },
  dashboard: {
    snapshot: (scope) =>
      dashboardService.getSnapshot({
        companyId: scope.companyId,
        branchId: scope.branchId ?? null,
        divisionId: scope.divisionId ?? null,
        ...demoGrants(scope.companyId),
      }),
    showcaseProducts: listOf(productService),
  },
  admin: {
    companies: {
      list: async () => structuredClone(companies),
      update: async (id, patch) => {
        const idx = companies.findIndex((c) => c.id === id);
        if (idx === -1) throw new Error("Company not found");
        companies[idx] = { ...companies[idx]!, ...patch, id };
        return structuredClone(companies[idx]!);
      },
    },
    branches: {
      list: async () => structuredClone(branches),
      create: async (data) => {
        const created = {
          ...data,
          id: `branch-${Date.now()}-${branches.length + 1}`,
        };
        branches.push(created);
        // A new branch must be able to hold stock and sell on day one: give it
        // the same default locations the seeded branches got at boot.
        inventory.inventorySeed.locations.push(
          ...inventory.defaultLocationsFor(created),
        );
        return structuredClone(created);
      },
      update: async (id, patch) => {
        const idx = branches.findIndex((b) => b.id === id);
        if (idx === -1) throw new Error("Branch not found");
        branches[idx] = { ...branches[idx]!, ...patch, id };
        return structuredClone(branches[idx]!);
      },
    },
    users: {
      list: async () => structuredClone(demoUsers),
      create: async (data) => {
        const created = {
          ...data,
          id: `user-${Date.now()}-${demoUsers.length + 1}`,
        };
        demoUsers.push(created);
        return structuredClone(created);
      },
      update: async (id, patch) => {
        const idx = demoUsers.findIndex((u) => u.id === id);
        if (idx === -1) throw new Error("User not found");
        demoUsers[idx] = { ...demoUsers[idx]!, ...patch, id };
        return structuredClone(demoUsers[idx]!);
      },
    },
  },
};
