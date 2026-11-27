import * as accounts from "@/services/accounts-services";
import { auditService } from "@/services/audit-service";
import { demoGrants } from "@/services/demo-session";
import * as group from "@/services/group-services";
import * as inventory from "@/services/inventory-services";
import { dashboardService, productService } from "@/services/mock-services";
import * as catalog from "@/services/product-master-services";
import * as purchasing from "@/services/purchasing-services";
import { runReport } from "@/services/reporting-service";
import * as sales from "@/services/sales-services";
import * as workflow from "@/services/workflow-services";
import type { ListParams, ListResult } from "@/types/domain";
import type {
  InventoryQuery,
  ListPort,
  ListQuery,
  ReadPort,
  Scope,
  Services,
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
  } as unknown as {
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

export const mockServices: Services = {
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
    },
    movements: {
      list: (query) => inventory.stockService.ledger(withGrants(query)),
      post: (request) => inventory.stockService.post(request),
    },
    locations: inventoryList(inventory.locationService),
    batches: inventoryList(inventory.batchService),
    serials: inventoryList(inventory.serialService),
    transfers: inventoryList(inventory.transferService),
    adjustments: inventoryList(inventory.adjustmentService),
    counts: inventoryList(inventory.stockCountService),
    reorderRules: inventoryList(inventory.reorderService),
    settings: {
      get: (scope) =>
        inventory.costingSettingsService.get(
          scope.companyId ?? inventory.inventorySeed.settings[0]!.companyId,
        ),
    },
  },
  sales: {
    customers: readOf(sales.customerService),
    quotations: readOf(sales.quotationService),
    orders: readOf(sales.salesOrderService),
    challans: readOf(sales.challanService),
    invoices: readOf(sales.invoiceService),
    creditNotes: readOf(sales.creditNoteService),
    debitNotes: readOf(sales.debitNoteService),
    settings: {
      get: (scope) => sales.salesSettingsService.get(companyOf(scope)),
    },
  },
  purchasing: {
    suppliers: readOf(purchasing.supplierService),
    supplierItems: readOf(purchasing.supplierItemService),
    requisitions: readOf(purchasing.requisitionService),
    purchaseOrders: readOf(purchasing.purchaseOrderService),
    goodsReceipts: readOf(purchasing.goodsReceiptService),
    supplierBills: readOf(purchasing.supplierBillService),
    returns: readOf(purchasing.purchaseReturnService),
    payments: readOf(purchasing.supplierPaymentService),
    settings: {
      get: (scope) => purchasing.purchaseSettingsService.get(companyOf(scope)),
    },
  },
  accounts: {
    customers: readOf(accounts.customerService),
    openItems: listOf(accounts.openItemService),
    ledger: listOf(accounts.ledgerService),
    receipts: listOf(accounts.receiptService),
    payments: listOf(accounts.paymentService),
    cheques: listOf(accounts.chequeService),
    reminders: listOf(accounts.reminderService),
    bankAccounts: listOf(accounts.bankAccountService),
    settings: { get: () => accounts.accountsSettingsService.get() },
  },
  group: {
    group: { get: () => group.groupService.get() },
    companies: readOf(group.companyService),
    branches: listOf(group.branchService),
    assignments: listOf(group.divisionAssignmentService),
    sharedMasterPolicies: listOf(group.sharedMasterPolicyService),
    partyProfiles: listOf(group.partyCompanyProfileService),
    relationships: listOf(group.relationshipService),
    transactions: listOf(group.interCompanyTransactionService),
    settlements: listOf(group.settlementService),
    settings: { get: () => group.consolidationSettingsService.get() },
  },
  workflow: {
    requests: readOf(workflow.approvalRequestService),
    policies: listOf(workflow.approvalPolicyService),
    actions: listOf(workflow.approvalActionService),
    delegations: listOf(workflow.delegationService),
    rules: listOf(workflow.automationRuleService),
    runs: listOf(workflow.ruleRunService),
    notifications: listOf(workflow.notificationService),
    settings: { get: () => workflow.workflowSettingsService.get() },
  },
  reporting: {
    run: async (id, params) => runReport(id, params),
  },
  audit: {
    list: (query) => auditService.list(query),
    verify: async () => auditService.verify(),
    record: async (input) => auditService.record(input),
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
};
