import { ApiError, apiFetch } from "@/lib/api/client";
import {
  actionPath,
  resources,
  type ActionId,
  type ResourceSpec,
} from "@/services/api/resources";
import type {
  CrudPort,
  InventoryQuery,
  ListPort,
  ListQuery,
  ReadPort,
  Scope,
  Services,
} from "@/services/ports";
import type { ListResult } from "@/types/domain";

/** List parameters as query string. Filters travel as JSON so value types survive. */
export function listSearchParams(query: InventoryQuery): URLSearchParams {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  if (query.search) params.set("search", query.search);
  if (query.sort)
    params.set("sort", `${query.sort.desc ? "-" : ""}${query.sort.id}`);
  const filters = Object.fromEntries(
    Object.entries(query.filters ?? {}).filter(
      ([, value]) => value !== undefined,
    ),
  );
  if (Object.keys(filters).length)
    params.set("filter", JSON.stringify(filters));
  if (query.locationId) params.set("locationId", query.locationId);
  return params;
}

function itemPath(spec: ResourceSpec, key: readonly string[]) {
  return `${spec.path}/${key.map(encodeURIComponent).join("/")}`;
}

const body = (value: unknown): RequestInit["body"] => JSON.stringify(value);

async function getOrNull<T>(path: string, scope: Scope): Promise<T | null> {
  try {
    return await apiFetch<T>(path, {}, { scope });
  } catch (error) {
    if (error instanceof ApiError && error.problem.status === 404) return null;
    throw error;
  }
}

function listHttp<T, Q extends ListQuery = ListQuery>(
  spec: ResourceSpec,
): ListPort<T, Q> {
  return {
    list: (query) =>
      apiFetch<ListResult<T>>(
        `${spec.path}?${listSearchParams(query)}`,
        {},
        { scope: query },
      ),
  };
}

function readHttp<T>(spec: ResourceSpec): ReadPort<T> {
  return {
    ...listHttp<T>(spec),
    get: (id, scope) => getOrNull<T>(itemPath(spec, [id]), scope),
  };
}

function crudHttp<T>(spec: ResourceSpec): CrudPort<T> {
  return {
    ...readHttp<T>(spec),
    create: (data, scope) =>
      apiFetch<T>(spec.path, { method: "POST", body: body(data) }, { scope }),
    update: (id, patch, scope) =>
      apiFetch<T>(
        itemPath(spec, [id]),
        { method: "PATCH", body: body(patch) },
        { scope },
      ),
    delete: (id, scope) =>
      apiFetch<void>(itemPath(spec, [id]), { method: "DELETE" }, { scope }),
  };
}

function action<T>(
  id: ActionId,
  scope: Scope | undefined,
  init: {
    params?: Record<string, string>;
    body?: unknown;
    search?: string;
  } = {},
) {
  const path = `${actionPath(id, init.params)}${init.search ? `?${init.search}` : ""}`;
  return apiFetch<T>(
    path,
    init.body === undefined ? {} : { method: "POST", body: body(init.body) },
    scope ? { scope } : {},
  );
}

const { catalog, inventory, sales, purchasing, accounts, group, workflow } =
  resources;
const noScope: Scope = { companyId: null };

export const httpServices: Services = {
  catalog: {
    products: crudHttp(catalog.products),
    variants: crudHttp(catalog.variants),
    categories: crudHttp(catalog.categories),
    divisions: {
      ...listHttp(catalog.divisions),
      update: (id, patch, scope) =>
        apiFetch(
          itemPath(catalog.divisions, [id]),
          { method: "PATCH", body: body(patch) },
          { scope },
        ),
    },
    brands: crudHttp(catalog.brands),
    units: crudHttp(catalog.units),
    attributes: crudHttp(catalog.attributes),
    taxes: crudHttp(catalog.taxes),
    hsnCodes: crudHttp(catalog.hsnCodes),
    priceLists: crudHttp(catalog.priceLists),
    prices: {
      ...listHttp(catalog.prices),
      get: (key, scope) =>
        getOrNull(
          itemPath(catalog.prices, [key.variantId, key.priceListId]),
          scope,
        ),
      create: (data, scope) =>
        apiFetch(
          catalog.prices.path,
          { method: "POST", body: body(data) },
          { scope },
        ),
      update: (key, patch, scope) =>
        apiFetch(
          itemPath(catalog.prices, [key.variantId, key.priceListId]),
          { method: "PATCH", body: body(patch) },
          { scope },
        ),
      delete: (key, scope) =>
        apiFetch(
          itemPath(catalog.prices, [key.variantId, key.priceListId]),
          { method: "DELETE" },
          { scope },
        ),
      previewBulkAdjustment: (request, scope) =>
        action("catalog.prices.previewBulkAdjustment", scope, {
          body: request,
        }),
      confirmBulkAdjustment: (preview, scope) =>
        action("catalog.prices.confirmBulkAdjustment", scope, {
          body: preview,
        }),
    },
    activityLogs: listHttp(catalog.activityLogs),
  },
  inventory: {
    balances: listHttp(inventory.balances),
    movements: {
      ...listHttp(inventory.movements),
      post: (request, scope) =>
        action("inventory.movements.post", scope, { body: request }),
    },
    locations: listHttp(inventory.locations),
    batches: listHttp(inventory.batches),
    serials: listHttp(inventory.serials),
    transfers: listHttp(inventory.transfers),
    adjustments: listHttp(inventory.adjustments),
    counts: listHttp(inventory.counts),
    reorderRules: listHttp(inventory.reorderRules),
    settings: { get: (scope) => action("inventory.settings.get", scope) },
  },
  sales: {
    customers: readHttp(sales.customers),
    quotations: readHttp(sales.quotations),
    orders: readHttp(sales.orders),
    challans: readHttp(sales.challans),
    invoices: readHttp(sales.invoices),
    creditNotes: readHttp(sales.creditNotes),
    debitNotes: readHttp(sales.debitNotes),
    settings: { get: (scope) => action("sales.settings.get", scope) },
  },
  purchasing: {
    suppliers: readHttp(purchasing.suppliers),
    supplierItems: readHttp(purchasing.supplierItems),
    requisitions: readHttp(purchasing.requisitions),
    purchaseOrders: readHttp(purchasing.purchaseOrders),
    goodsReceipts: readHttp(purchasing.goodsReceipts),
    supplierBills: readHttp(purchasing.supplierBills),
    returns: readHttp(purchasing.returns),
    payments: readHttp(purchasing.payments),
    settings: { get: (scope) => action("purchasing.settings.get", scope) },
  },
  accounts: {
    customers: readHttp(accounts.customers),
    openItems: listHttp(accounts.openItems),
    ledger: listHttp(accounts.ledger),
    receipts: listHttp(accounts.receipts),
    payments: listHttp(accounts.payments),
    cheques: listHttp(accounts.cheques),
    reminders: listHttp(accounts.reminders),
    bankAccounts: listHttp(accounts.bankAccounts),
    settings: { get: (scope) => action("accounts.settings.get", scope) },
  },
  group: {
    group: { get: () => action("group.group.get", noScope) },
    companies: readHttp(group.companies),
    branches: listHttp(group.branches),
    assignments: listHttp(group.assignments),
    sharedMasterPolicies: listHttp(group.sharedMasterPolicies),
    partyProfiles: listHttp(group.partyProfiles),
    relationships: listHttp(group.relationships),
    transactions: listHttp(group.transactions),
    settlements: listHttp(group.settlements),
    settings: { get: (scope) => action("group.settings.get", scope) },
  },
  workflow: {
    requests: readHttp(workflow.requests),
    policies: listHttp(workflow.policies),
    actions: listHttp(workflow.actions),
    delegations: listHttp(workflow.delegations),
    rules: listHttp(workflow.rules),
    runs: listHttp(workflow.runs),
    notifications: listHttp(workflow.notifications),
    settings: { get: (scope) => action("workflow.settings.get", scope) },
  },
  reporting: {
    run: (id, params) =>
      action("reporting.run", undefined, { params: { id }, body: params }),
  },
  audit: {
    list: (query) =>
      action("audit.list", undefined, {
        search: query.search
          ? new URLSearchParams({ search: query.search }).toString()
          : "",
      }),
    verify: () => action("audit.verify", undefined),
    record: (input) => action("audit.record", undefined, { body: input }),
  },
  dashboard: {
    snapshot: (scope) => action("dashboard.snapshot", scope),
    showcaseProducts: listHttp(resources.dashboard.showcaseProducts),
  },
};
