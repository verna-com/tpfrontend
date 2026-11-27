import { mockDelay } from "@/services/mock-latency";
import { stockAlertSummary } from "@/services/inventory-services";
import type {
  DashboardSnapshot,
  ListParams,
  MockErrorState,
  DemoProduct,
} from "@/types/domain";
import { makeDemoProducts } from "@/mocks/generators";
import { messages } from "@/lib/messages";
import type {
  EntityService,
  MockServiceControls,
  ServiceScope,
} from "@/services/contracts";

const wait = mockDelay;

export type ProductService = EntityService<DemoProduct>;
export interface DashboardService {
  getSnapshot(
    context: ServiceScope & {
      companyId: string | null;
      branchId: string | null;
      divisionId: string | null;
      allowedCompanyIds: string[];
      allowedBranchIds: string[];
    },
  ): Promise<DashboardSnapshot>;
}

const productRows = makeDemoProducts(500);
let productError: MockErrorState = { enabled: false };
let dashboardError: MockErrorState = { enabled: false };

function inScope(item: DemoProduct, scope: ServiceScope): boolean {
  return (
    (!scope.companyId || item.companyId === scope.companyId) &&
    (!scope.allowedCompanyIds ||
      scope.allowedCompanyIds.includes(item.companyId)) &&
    (!scope.branchId || item.branchId === scope.branchId) &&
    (!scope.allowedBranchIds ||
      scope.allowedBranchIds.includes(item.branchId)) &&
    (!scope.divisionId || item.divisionId === scope.divisionId)
  );
}

function applyContext<T extends DemoProduct>(
  items: T[],
  params: ListParams,
): T[] {
  return items.filter((item) => inScope(item, params));
}

function assertProductScope(product: DemoProduct, scope: ServiceScope) {
  if (!inScope(product, scope))
    throw new Error("Product is outside the current organization scope.");
}

export const productService: ProductService & MockServiceControls = {
  setErrorState: (state) => {
    productError = state;
  },
  async list(params) {
    await wait();
    if (productError.enabled)
      throw new Error(productError.message ?? "Mock product service error");
    let rows = applyContext(productRows, params);
    const query = params.search?.trim().toLowerCase();
    if (query)
      rows = rows.filter((row) =>
        `${row.name} ${row.sku} ${row.brand}`.toLowerCase().includes(query),
      );
    if (params.sort) {
      const { id, desc } = params.sort;
      rows = [...rows].sort((a, b) => {
        const first = a[id as keyof DemoProduct];
        const second = b[id as keyof DemoProduct];
        const comparison =
          typeof first === "number" && typeof second === "number"
            ? first - second
            : String(first ?? "").localeCompare(String(second ?? ""));
        return desc ? -comparison : comparison;
      });
    }
    const offset = (params.page - 1) * params.pageSize;
    return {
      rows: rows.slice(offset, offset + params.pageSize),
      page: params.page,
      pageSize: params.pageSize,
      total: rows.length,
    };
  },
  async get(id, scope) {
    await wait();
    if (productError.enabled)
      throw new Error(productError.message ?? "Mock product service error");
    const product = productRows.find((item) => item.id === id);
    return product && inScope(product, scope) ? product : null;
  },
  async create(data, scope) {
    await wait();
    if (productError.enabled)
      throw new Error(productError.message ?? "Mock product service error");
    const product = { ...data, id: `sku-new-${Date.now()}` };
    assertProductScope(product, scope);
    productRows.unshift(product);
    return product;
  },
  async update(id, patch, scope) {
    await wait();
    if (productError.enabled)
      throw new Error(productError.message ?? "Mock product service error");
    const index = productRows.findIndex((item) => item.id === id);
    const current = productRows[index];
    if (!current || !inScope(current, scope))
      throw new Error("Product not found in the current organization scope.");
    const updated = { ...current, ...patch };
    assertProductScope(updated, scope);
    productRows[index] = updated;
    return updated;
  },
  async delete(id, scope) {
    await wait();
    if (productError.enabled)
      throw new Error(productError.message ?? "Mock product service error");
    const index = productRows.findIndex((item) => item.id === id);
    const current = productRows[index];
    if (!current || !inScope(current, scope))
      throw new Error("Product not found in the current organization scope.");
    productRows.splice(index, 1);
  },
};

export const dashboardService: DashboardService & MockServiceControls = {
  setErrorState: (state) => {
    dashboardError = state;
  },
  async getSnapshot(context) {
    await wait();
    if (dashboardError.enabled)
      throw new Error(dashboardError.message ?? "Mock dashboard service error");
    const companyId =
      context.companyId && context.allowedCompanyIds.includes(context.companyId)
        ? context.companyId
        : null;
    const branchId =
      context.branchId && context.allowedBranchIds.includes(context.branchId)
        ? context.branchId
        : null;
    const seed =
      [
        companyId,
        branchId,
        context.divisionId,
        ...[...context.allowedCompanyIds].sort(),
        ...[...context.allowedBranchIds].sort(),
      ]
        .filter(Boolean)
        .join(":") || "group";
    const hash = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const factor = 0.86 + (hash % 31) / 100;
    const months = ["Nov", "Dec", "Jan", "Feb", "Mar", "Apr"];
    // Whole-rupee demo figures, stored as paise.
    const rupees = (value: number) => Math.round(value * factor) * 100;
    const { low: lowStock, out: outOfStock } = stockAlertSummary(
      companyId,
      branchId,
    );
    return {
      sales: rupees(1842500),
      receivables: rupees(968400),
      payables: rupees(642800),
      stockValue: rupees(8235000),
      lowStock,
      outOfStock,
      chart: months.map((month, index) => ({
        month,
        income: rupees(1260000 + index * 112000 + (hash % 37000)),
        expense: rupees(792000 + index * 65000 + (hash % 19000)),
      })),
      activity: [
        {
          icon: "FileText",
          title: messages.dashboard.activityQuotation,
          meta: messages.dashboard.activityQuotationMeta,
          kind: "money",
          value: 2480000,
          prefix: "+",
        },
        {
          icon: "PackageCheck",
          title: messages.dashboard.activityGoodsReceived,
          meta: messages.dashboard.activityGoodsReceivedMeta,
          kind: "quantity",
          value: 12,
          unit: "items",
        },
        {
          icon: "Contact",
          title: messages.dashboard.activityCustomer,
          meta: messages.dashboard.activityCustomerMeta,
          kind: "label",
          value: messages.dashboard.activityRetail,
        },
      ],
    };
  },
};
