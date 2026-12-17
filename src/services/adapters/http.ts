import { ApiError, apiFetch, apiFetchWithMeta } from "@/lib/api/client";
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
  WriteOptions,
} from "@/services/ports";
import type { ListResult, OrgContext } from "@/types/domain";
import type { Employee } from "@/types/employee-management";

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
    getWithMeta: async (id, scope) => {
      try {
        const response = await apiFetchWithMeta<T>(
          itemPath(spec, [id]),
          {},
          { scope },
        );
        return { data: response.data, etag: response.etag };
      } catch (error) {
        if (error instanceof ApiError && error.problem.status === 404)
          return null;
        throw error;
      }
    },
  };
}

function crudHttp<T>(spec: ResourceSpec): CrudPort<T> {
  return {
    ...readHttp<T>(spec),
    create: (data, scope) =>
      apiFetch<T>(spec.path, { method: "POST", body: body(data) }, { scope }),
    update: (id, patch, scope, options) =>
      apiFetch<T>(
        itemPath(spec, [id]),
        { method: "PATCH", body: body(patch) },
        {
          scope,
          ...(options?.etag ? { etag: options.etag } : {}),
        },
      ),
    delete: (id, scope) =>
      apiFetch<void>(itemPath(spec, [id]), { method: "DELETE" }, { scope }),
  };
}

/** A port the hosted API does not serve yet. */
function notOnApi(area: string): never {
  throw new Error(`${area} is available in the demo data only.`);
}

function action<T>(
  id: ActionId,
  scope: Scope | undefined,
  init: {
    params?: Record<string, string>;
    body?: unknown;
    search?: string;
    options?: WriteOptions;
  } = {},
) {
  const path = `${actionPath(id, init.params)}${init.search ? `?${init.search}` : ""}`;
  return apiFetch<T>(
    path,
    init.body === undefined ? {} : { method: "POST", body: body(init.body) },
    scope ? { scope, idempotencyKey: init.options?.idempotencyKey } : {},
  );
}

const { catalog, inventory, sales, purchasing, accounts, attendance } =
  resources;

export const httpServices: Services = {
  identity: { get: (scope) => action<OrgContext>("identity.me", scope) },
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
    balances: {
      ...listHttp(inventory.balances),
      updateThreshold: (variantId, locationId, purchaseThreshold, scope) =>
        apiFetch<void>(
          `${inventory.balances.path}/threshold`,
          {
            method: "PATCH",
            body: body({ variantId, locationId, purchaseThreshold }),
          },
          { scope },
        ),
    },
    batches: listHttp(inventory.batches),
    movements: {
      ...listHttp(inventory.movements),
      post: (request, scope) =>
        action("inventory.movements.post", scope, { body: request }),
    },
    locations: {
      ...listHttp(inventory.locations),
      create: (data, scope) =>
        apiFetch(
          inventory.locations.path,
          { method: "POST", body: body(data) },
          { scope },
        ),
      update: (id, patch, scope) =>
        apiFetch(
          itemPath(inventory.locations, [id]),
          { method: "PATCH", body: body(patch) },
          { scope },
        ),
    },
    settings: { get: (scope) => action("inventory.settings.get", scope) },
  },
  sales: {
    customers: readHttp(sales.customers),
    invoices: {
      ...readHttp(sales.invoices),
      create: (request, scope, options) =>
        action("sales.invoices.counterSale", scope, {
          body: request,
          options,
        }),
      createDraft: (request, scope, options) =>
        action("sales.invoices.createDraft", scope, {
          body: request,
          options,
        }),
      confirm: (id, request, scope, options) =>
        action("sales.invoices.confirm", scope, {
          params: { id },
          body: request,
          options,
        }),
      update: (id, request, scope, options) =>
        action("sales.invoices.update", scope, {
          params: { id },
          body: request,
          options,
        }),
      remove: (id, scope, options) =>
        action("sales.invoices.remove", scope, {
          params: { id },
          body: {},
          options,
        }),
    },
    settings: { get: (scope) => action("sales.settings.get", scope) },
  },
  purchasing: {
    suppliers: {
      ...readHttp(purchasing.suppliers),
      create: (data, scope) =>
        apiFetch(
          purchasing.suppliers.path,
          { method: "POST", body: body(data) },
          { scope },
        ),
      update: (id, patch, scope) =>
        apiFetch(
          itemPath(purchasing.suppliers, [id]),
          { method: "PATCH", body: body(patch) },
          { scope },
        ),
    },
    supplierItems: readHttp(purchasing.supplierItems),
    purchaseOrders: {
      ...readHttp(purchasing.purchaseOrders),
      create: (data, scope) =>
        apiFetch(
          purchasing.purchaseOrders.path,
          { method: "POST", body: body(data) },
          { scope },
        ),
      update: (id, patch, scope) =>
        apiFetch(
          itemPath(purchasing.purchaseOrders, [id]),
          { method: "PATCH", body: body(patch) },
          { scope },
        ),
    },
    goodsReceipts: {
      ...readHttp(purchasing.goodsReceipts),
      create: (request, scope, options) =>
        action("purchasing.goods-receipts.create", scope, {
          body: request,
          options,
        }),
      confirm: (id, request, scope, options) =>
        action("purchasing.goods-receipts.confirm", scope, {
          params: { id },
          body: request,
          options,
        }),
    },
    supplierBills: {
      ...readHttp(purchasing.supplierBills),
      create: (request, scope, options) =>
        action("purchasing.supplier-bills.create", scope, {
          body: request,
          options,
        }),
      confirm: (id, request, scope, options) =>
        action("purchasing.supplier-bills.confirm", scope, {
          params: { id },
          body: request,
          options,
        }),
    },
    returns: {
      ...readHttp(purchasing.returns),
      create: (data, scope) =>
        apiFetch(
          purchasing.returns.path,
          { method: "POST", body: body(data) },
          { scope },
        ),
    },
    payments: readHttp(purchasing.payments),
    settings: { get: (scope) => action("purchasing.settings.get", scope) },
  },
  accounts: {
    customers: {
      ...readHttp(accounts.customers),
      create: (data, scope) =>
        apiFetch(
          accounts.customers.path,
          { method: "POST", body: body(data) },
          { scope },
        ),
      update: (id, patch, scope) =>
        apiFetch(
          itemPath(accounts.customers, [id]),
          { method: "PATCH", body: body(patch) },
          { scope },
        ),
    },
    openItems: listHttp(accounts.openItems),
    ledger: listHttp(accounts.ledger),
    receipts: {
      ...listHttp(accounts.receipts),
      record: (request, scope, options) =>
        action("accounts.receipts.record", scope, {
          body: request,
          options,
        }),
    },
    payments: {
      ...listHttp(accounts.payments),
      record: (request, scope, options) =>
        action("accounts.payments.record", scope, {
          body: request,
          options,
        }),
      allocate: (id, request, scope, options) =>
        action("accounts.payments.allocate", scope, {
          params: { id },
          body: request,
          options,
        }),
    },
    reconcile: (scope) => action("accounts.reconciliation.get", scope),
    bankAccounts: {
      ...listHttp(accounts.bankAccounts),
      create: (data, scope) =>
        apiFetch(
          accounts.bankAccounts.path,
          { method: "POST", body: body(data) },
          { scope },
        ),
      update: (id, patch, scope) =>
        apiFetch(
          itemPath(accounts.bankAccounts, [id]),
          { method: "PATCH", body: body(patch) },
          { scope },
        ),
    },
    paymentModes: {
      ...listHttp(accounts.paymentModes),
      create: (data, scope) =>
        apiFetch(
          accounts.paymentModes.path,
          { method: "POST", body: body(data) },
          { scope },
        ),
      update: (id, patch, scope) =>
        apiFetch(
          itemPath(accounts.paymentModes, [id]),
          { method: "PATCH", body: body(patch) },
          { scope },
        ),
    },
    paymentTerms: {
      ...listHttp(accounts.paymentTerms),
      create: (data, scope) =>
        apiFetch(
          accounts.paymentTerms.path,
          { method: "POST", body: body(data) },
          { scope },
        ),
      update: (id, patch, scope) =>
        apiFetch(
          itemPath(accounts.paymentTerms, [id]),
          { method: "PATCH", body: body(patch) },
          { scope },
        ),
    },
    settings: { get: (scope) => action("accounts.settings.get", scope) },
  },
  attendance: {
    employees: readHttp(attendance.employees),
    days: readHttp(attendance.days),
    punches: {
      ...listHttp(attendance.punches),
      record: (request, scope, options) =>
        action("attendance.punches.record", scope, {
          body: request,
          options,
        }),
    },
    leaves: {
      ...readHttp(attendance.leaves),
      apply: (request, scope, options) =>
        action("attendance.leaves.apply", scope, { body: request, options }),
      decide: (id, request, scope, options) =>
        action("attendance.leaves.decide", scope, {
          params: { id },
          body: request,
          options,
        }),
    },
    permissions: {
      ...readHttp(attendance.permissions),
      apply: (request, scope, options) =>
        action("attendance.permissions.apply", scope, {
          body: request,
          options,
        }),
      decide: (id, request, scope, options) =>
        action("attendance.permissions.decide", scope, {
          params: { id },
          body: request,
          options,
        }),
    },
    compOffs: {
      ...readHttp(attendance.compOffs),
      apply: (request, scope, options) =>
        action("attendance.comp-offs.apply", scope, {
          body: request,
          options,
        }),
      decide: (id, request, scope, options) =>
        action("attendance.comp-offs.decide", scope, {
          params: { id },
          body: request,
          options,
        }),
    },
    holidays: crudHttp(attendance.holidays),
  },
  hr: {
    employees: crudHttp<Employee>(resources.hr.employees),
  },
  administration: {
    auditLogs: listHttp(resources.administration.auditLogs),
  },
  // Employee management runs on the demo store; the API has no endpoints yet.
  employeeMaster: {
    employees: {
      list: async () => notOnApi("Employee management"),
      save: async () => notOnApi("Employee management"),
      remove: async () => notOnApi("Employee management"),
    },
    masters: {
      list: async () => notOnApi("Employee management"),
      save: async () => notOnApi("Employee management"),
      remove: async () => notOnApi("Employee management"),
    },
  },
  // Tax, category, HSN, product and discount masters run on the demo store.
  productTaxMaster: {
    gstRates: {
      list: async () => notOnApi("Product and tax masters"),
      save: async () => notOnApi("Product and tax masters"),
      remove: async () => notOnApi("Product and tax masters"),
    },
    categories: {
      list: async () => notOnApi("Product and tax masters"),
      save: async () => notOnApi("Product and tax masters"),
      remove: async () => notOnApi("Product and tax masters"),
    },
    subcategories: {
      list: async () => notOnApi("Product and tax masters"),
      save: async () => notOnApi("Product and tax masters"),
      remove: async () => notOnApi("Product and tax masters"),
    },
    hsnCodes: {
      list: async () => notOnApi("Product and tax masters"),
      save: async () => notOnApi("Product and tax masters"),
      remove: async () => notOnApi("Product and tax masters"),
    },
    products: {
      list: async () => notOnApi("Product and tax masters"),
      save: async () => notOnApi("Product and tax masters"),
      remove: async () => notOnApi("Product and tax masters"),
    },
    discounts: {
      list: async () => notOnApi("Product and tax masters"),
      save: async () => notOnApi("Product and tax masters"),
      remove: async () => notOnApi("Product and tax masters"),
    },
    tileSpecs: {
      list: async () => notOnApi("Product and tax masters"),
      save: async () => notOnApi("Product and tax masters"),
      remove: async () => notOnApi("Product and tax masters"),
    },
    uoms: {
      list: async () => notOnApi("Product and tax masters"),
      save: async () => notOnApi("Product and tax masters"),
      remove: async () => notOnApi("Product and tax masters"),
    },
  },
  // Organisation master runs on the demo store; the API has no endpoints yet.
  organisationMaster: {
    companies: {
      list: async () => notOnApi("Organisation master"),
      save: async () => notOnApi("Organisation master"),
      remove: async () => notOnApi("Organisation master"),
    },
    branches: {
      list: async () => notOnApi("Organisation master"),
      save: async () => notOnApi("Organisation master"),
      remove: async () => notOnApi("Organisation master"),
    },
    departments: {
      list: async () => notOnApi("Organisation master"),
      save: async () => notOnApi("Organisation master"),
      remove: async () => notOnApi("Organisation master"),
    },
    locations: {
      list: async () => notOnApi("Organisation master"),
      save: async () => notOnApi("Organisation master"),
      remove: async () => notOnApi("Organisation master"),
    },
  },
  reporting: {
    run: (id, params) =>
      action("reporting.run", undefined, { params: { id }, body: params }),
  },
  dashboard: {
    snapshot: (scope) => action("dashboard.snapshot", scope),
    showcaseProducts: listHttp(resources.dashboard.showcaseProducts),
  },
  admin: {
    companies: {
      list: () => apiFetch("/v1/admin/companies"),
      update: (id, patch) =>
        apiFetch(`/v1/admin/companies/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: body(patch),
        }),
    },
    branches: {
      list: () => apiFetch("/v1/admin/branches"),
      create: (data) =>
        apiFetch("/v1/admin/branches", {
          method: "POST",
          body: body(data),
        }),
      update: (id, patch) =>
        apiFetch(`/v1/admin/branches/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: body(patch),
        }),
    },
    users: {
      list: () => apiFetch("/v1/admin/users"),
      create: (data) =>
        apiFetch("/v1/admin/users", {
          method: "POST",
          body: body(data),
        }),
      update: (id, patch) =>
        apiFetch(`/v1/admin/users/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: body(patch),
        }),
    },
  },
};
