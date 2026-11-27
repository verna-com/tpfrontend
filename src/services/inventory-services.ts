import { multiplyPaise } from "@/lib/money";
import { mockDelay } from "@/services/mock-latency";
import { pageOf } from "@/services/mock-list";
import { branches, companies, divisions } from "@/mocks/seed";
import { productMasterSeed } from "@/mocks/product-master-seed";
import type { Variant } from "@/types/product-master";
import type {
  InventoryListParams,
  InventorySeedData,
  Location,
  StockBalance,
  StockBatch,
  StockMovement,
  StockPostingRequest,
  StockSerial,
} from "@/types/inventory";

const wait = () => mockDelay(220, 220);
const clone = <T>(value: T): T => structuredClone(value);
const today = new Date("2026-10-23T00:00:00.000Z");

function locations(): Location[] {
  return branches.flatMap((branch) => [
    {
      id: `${branch.id}-main`,
      companyId: branch.companyId,
      branchId: branch.id,
      name: `${branch.name} Main Store`,
      code: `${branch.id.slice(-4).toUpperCase()}-MAIN`,
      type: "warehouse" as const,
      isSellable: true,
      status: "active" as const,
    },
    {
      id: `${branch.id}-damaged`,
      companyId: branch.companyId,
      branchId: branch.id,
      name: `${branch.name} Damaged Bay`,
      code: `${branch.id.slice(-4).toUpperCase()}-DMG`,
      type: "damaged-bay" as const,
      isSellable: false,
      status: "active" as const,
    },
    {
      id: `${branch.id}-transit`,
      companyId: branch.companyId,
      branchId: branch.id,
      name: `${branch.name} In Transit`,
      code: `${branch.id.slice(-4).toUpperCase()}-TRANSIT`,
      type: "transit" as const,
      isSellable: false,
      status: "active" as const,
    },
  ]);
}

function seedData(): InventorySeedData {
  const seededLocations = locations();
  const mainLocations = seededLocations.filter(
    (location) => location.type === "warehouse",
  );
  const movements: StockMovement[] = [];
  const batches: StockBatch[] = [];
  const serials: StockSerial[] = [];
  const costByVariant = new Map(
    productMasterSeed.variants.map((variant) => [
      variant.id,
      variant.costPrice,
    ]),
  );
  productMasterSeed.variants.forEach((variant, index) => {
    const location = mainLocations[index % mainLocations.length]!;
    const quantity = 20 + (index % 180);
    const batchId = index % 4 === 0 ? `batch-${variant.id}-a` : undefined;
    if (batchId)
      batches.push({
        id: batchId,
        variantId: variant.id,
        batchNo: `B-${String(index + 1).padStart(5, "0")}`,
        shadeCode: variant.attributeValues.shade as string | undefined,
        lotNo: `LOT-${index % 30}`,
        receivedDate: new Date(
          today.getTime() - (index % 100) * 86400000,
        ).toISOString(),
        expiryDate:
          index % 17 === 0
            ? new Date(today.getTime() + 18 * 86400000).toISOString()
            : null,
        supplierRef: "DEMO-SUPPLIER",
        costPerBaseUnit: costByVariant.get(variant.id) ?? 0,
        status: "active",
      });
    movements.push({
      id: `movement-opening-${index}`,
      movementNo: `OP-${String(index + 1).padStart(6, "0")}`,
      movementType: "OPENING",
      variantId: variant.id,
      ...(batchId ? { batchId } : {}),
      toLocationId: location.id,
      quantityBase: quantity,
      enteredQuantity: quantity,
      enteredUnit: "pcs",
      unitCost: costByVariant.get(variant.id) ?? 0,
      value: multiplyPaise(costByVariant.get(variant.id) ?? 0, quantity),
      createdBy: "user-01",
      createdAt: new Date(
        today.getTime() - 90 * 86400000 + (index % 90) * 86400000,
      ).toISOString(),
      companyId: location.companyId,
      branchId: location.branchId,
      status: "posted",
    });
    movements.push({
      id: `movement-receipt-${index}`,
      movementNo: `RC-${String(index + 1).padStart(6, "0")}`,
      movementType: "RECEIPT",
      variantId: variant.id,
      ...(batchId ? { batchId } : {}),
      toLocationId: location.id,
      quantityBase: 10,
      enteredQuantity: 10,
      enteredUnit: "pcs",
      unitCost: costByVariant.get(variant.id) ?? 0,
      value: multiplyPaise(costByVariant.get(variant.id) ?? 0, 10),
      createdBy: "user-02",
      createdAt: new Date(
        today.getTime() - 30 * 86400000 + (index % 30) * 86400000,
      ).toISOString(),
      companyId: location.companyId,
      branchId: location.branchId,
      status: "posted",
    });
    if (index < 40)
      for (let serialIndex = 0; serialIndex < 2; serialIndex++)
        serials.push({
          id: `serial-${variant.id}-${serialIndex}`,
          variantId: variant.id,
          serialNo: `HHYS-${index + 1}-${serialIndex + 1}`,
          locationId: location.id,
          status: "in-stock",
          warrantyStart: today.toISOString(),
          warrantyEnd: new Date(today.getTime() + 365 * 86400000).toISOString(),
        });
  });
  return {
    locations: seededLocations,
    batches,
    serials,
    movements,
    reservations: [],
    transfers: [],
    adjustments: [],
    counts: [],
    reorderRules: productMasterSeed.variants
      .slice(0, 300)
      .map((variant, index) => ({
        id: `reorder-${variant.id}`,
        variantId: variant.id,
        locationId: mainLocations[index % mainLocations.length]!.id,
        branchId: mainLocations[index % mainLocations.length]!.branchId,
        minQty: 10,
        reorderLevel: 30,
        maxQty: 120,
        leadTimeDays: 7,
        preferredSupplier: "Demo Supplier",
      })),
    settings: companies.map((company) => ({
      companyId: company.id,
      method: "weighted-average" as const,
      allowNegativeStock: false,
      adjustmentApprovalThreshold: 5000000,
      nearExpiryDays: 30,
    })),
  };
}

export const inventorySeed: InventorySeedData = seedData();

export function convertInventoryQuantity(
  quantity: number,
  fromUnit: string,
  baseUnit: string,
  conversions: {
    baseUnit: string;
    alternateUnits: { unit: string; factorToBase: number }[];
  }[],
): number {
  if (fromUnit === baseUnit) return quantity;
  const group = conversions.find(
    (conversion) =>
      conversion.baseUnit === baseUnit ||
      conversion.alternateUnits.some((unit) => unit.unit === fromUnit),
  );
  const factor = group?.alternateUnits.find(
    (unit) => unit.unit === fromUnit,
  )?.factorToBase;
  if (!factor || factor <= 0)
    throw new Error(`No valid conversion from ${fromUnit} to ${baseUnit}`);
  return quantity * factor;
}

function scopeMatches(
  item: { companyId?: string; branchId?: string; variantId?: string },
  params: InventoryListParams,
) {
  if (
    params.companyId &&
    item.companyId &&
    item.companyId !== params.companyId &&
    !params.allowedCompanyIds?.includes(item.companyId)
  )
    return false;
  if (params.branchId && item.branchId && item.branchId !== params.branchId)
    return false;
  return true;
}

const paginate = <T extends object>(rows: T[], params: InventoryListParams) =>
  pageOf(rows, params);

/**
 * On-hand quantity and value per variant and location, from one pass over the
 * ledger. Same result as `balanceFor` for each pair, without rescanning the
 * ledger for every one of them.
 */
function ledgerTotals() {
  const totals = new Map<
    string,
    { onHand: number; value: number; lastMovementAt?: string }
  >();
  const add = (movement: StockMovement, locationId: string, sign: 1 | -1) => {
    const key = `${movement.variantId}|${locationId}`;
    const total = totals.get(key) ?? { onHand: 0, value: 0 };
    total.onHand += sign * movement.quantityBase;
    total.value += sign * movement.value;
    total.lastMovementAt = movement.createdAt;
    totals.set(key, total);
  };
  for (const movement of inventorySeed.movements) {
    // In and out of the same location: no effect, as in balanceFor.
    if (movement.toLocationId === movement.fromLocationId) continue;
    if (movement.toLocationId) add(movement, movement.toLocationId, 1);
    if (movement.fromLocationId) add(movement, movement.fromLocationId, -1);
  }
  return totals;
}

export class StockPostingService {
  async post(request: StockPostingRequest): Promise<StockMovement> {
    const movement = request.movement;
    const settings = inventorySeed.settings.find(
      (item) => item.companyId === movement.companyId,
    );
    const baseQuantity =
      request.conversion && request.conversion.length
        ? convertInventoryQuantity(
            movement.enteredQuantity,
            movement.enteredUnit,
            request.conversion[0]!.baseUnit,
            request.conversion,
          )
        : movement.quantityBase;
    const balance = stockService.balanceFor(
      movement.variantId,
      movement.fromLocationId,
      movement.batchId,
    );
    const outbound =
      [
        "ISSUE",
        "SALE",
        "PURCHASE_RETURN",
        "TRANSFER_OUT",
        "ADJUSTMENT_LOSS",
        "DAMAGE",
        "BREAKAGE",
      ].includes(movement.movementType) ||
      (movement.movementType === "REVERSAL" && !!movement.fromLocationId);
    if (
      outbound &&
      balance.available < baseQuantity &&
      !settings?.allowNegativeStock
    )
      throw new Error("Negative stock is blocked for this company");
    if (request.trackBatch && !movement.batchId)
      throw new Error("A batch is required for this product");
    if (
      request.trackSerial &&
      (!movement.serialIds ||
        movement.serialIds.length !== Math.round(movement.enteredQuantity))
    )
      throw new Error("Serial numbers are required for this movement");
    const posted: StockMovement = {
      ...clone(movement),
      id: `movement-${Date.now()}-${inventorySeed.movements.length}`,
      movementNo: `MV-${String(inventorySeed.movements.length + 1).padStart(6, "0")}`,
      quantityBase: baseQuantity,
      value: multiplyPaise(movement.unitCost, baseQuantity),
      status: "posted",
      createdAt: new Date().toISOString(),
    };
    inventorySeed.movements.push(posted);
    return clone(posted);
  }

  async reverse(
    movementId: string,
    reason: string,
    createdBy: string,
  ): Promise<StockMovement> {
    const original = inventorySeed.movements.find(
      (movement) => movement.id === movementId,
    );
    if (!original || original.status === "reversed")
      throw new Error("Only a posted movement can be reversed");
    const reversible = Object.fromEntries(
      Object.entries(original).filter(
        ([key]) =>
          !["id", "movementNo", "value", "status", "createdAt"].includes(key),
      ),
    ) as Omit<
      StockMovement,
      "id" | "movementNo" | "value" | "status" | "createdAt"
    >;
    const { fromLocationId, toLocationId, ...rest } = reversible;
    // Mark the original only after the reversal posts, so a failed post leaves it untouched.
    const reversal = await this.post({
      movement: {
        ...rest,
        ...(toLocationId ? { fromLocationId: toLocationId } : {}),
        ...(fromLocationId ? { toLocationId: fromLocationId } : {}),
        movementType: "REVERSAL",
        notes: reason,
        createdBy,
      },
    });
    original.status = "reversed";
    return reversal;
  }

  postSale(movement: StockPostingRequest) {
    return this.post({
      ...movement,
      movement: { ...movement.movement, movementType: "SALE" },
    });
  }
  postSaleReturn(movement: StockPostingRequest) {
    return this.post({
      ...movement,
      movement: { ...movement.movement, movementType: "SALE_RETURN" },
    });
  }
  postGoodsReceipt(movement: StockPostingRequest) {
    return this.post({
      ...movement,
      movement: { ...movement.movement, movementType: "RECEIPT" },
    });
  }
  postPurchaseReturn(movement: StockPostingRequest) {
    return this.post({
      ...movement,
      movement: { ...movement.movement, movementType: "PURCHASE_RETURN" },
    });
  }
}

export const stockPostingService = new StockPostingService();

export const stockService = {
  balanceFor(
    variantId: string,
    locationId?: string,
    batchId?: string,
  ): StockBalance {
    // The ledger is append-only: a reversed movement still counts, and its
    // REVERSAL entry (locations swapped) cancels it out.
    const inScope = (location?: string) =>
      location !== undefined && (!locationId || location === locationId);
    const direction = (movement: StockMovement) =>
      (inScope(movement.toLocationId) ? 1 : 0) -
      (inScope(movement.fromLocationId) ? 1 : 0);
    const movements = inventorySeed.movements.filter(
      (movement) =>
        movement.variantId === variantId &&
        (!batchId || movement.batchId === batchId) &&
        direction(movement) !== 0,
    );
    const onHand = movements.reduce(
      (total, movement) => total + direction(movement) * movement.quantityBase,
      0,
    );
    const latest = movements.at(-1);
    return {
      variantId,
      ...(batchId ? { batchId } : {}),
      locationId: locationId ?? "all",
      onHand,
      reserved: 0,
      available: onHand,
      inTransit: 0,
      valueAtCost: movements.reduce(
        (total, movement) => total + direction(movement) * movement.value,
        0,
      ),
      ...(latest ? { lastMovementAt: latest.createdAt } : {}),
    };
  },
  async balances(params: InventoryListParams) {
    await wait();
    const rows: StockBalance[] = [];
    const locationsInScope = inventorySeed.locations.filter(
      (location) =>
        scopeMatches(location, params) &&
        (!params.locationId || location.id === params.locationId),
    );
    const productNames = new Map(
      productMasterSeed.products.map((product) => [product.id, product.name]),
    );
    const totals = ledgerTotals();
    for (const variant of productMasterSeed.variants)
      for (const location of locationsInScope) {
        const total = totals.get(`${variant.id}|${location.id}`);
        const onHand = total?.onHand ?? 0;
        if (onHand || params.filters?.includeZero)
          rows.push({
            variantId: variant.id,
            locationId: location.id,
            onHand,
            reserved: 0,
            available: onHand,
            inTransit: 0,
            valueAtCost: total?.value ?? 0,
            ...(total?.lastMovementAt
              ? { lastMovementAt: total.lastMovementAt }
              : {}),
            sku: variant.sku,
            productName: productNames.get(variant.productId),
          });
      }
    return paginate(rows, params);
  },
  async ledger(params: InventoryListParams) {
    await wait();
    return paginate(
      inventorySeed.movements.filter((movement) =>
        scopeMatches(movement, params),
      ),
      params,
    );
  },
  async post(request: StockPostingRequest) {
    const result = await stockPostingService.post(request);
    return result;
  },
};

export const locationService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(
      inventorySeed.locations.filter(
        (location) =>
          (!params.companyId ||
            location.companyId === params.companyId ||
            params.allowedCompanyIds?.includes(location.companyId)) &&
          (!params.branchId || location.branchId === params.branchId),
      ),
      params,
    );
  },
};
export const batchService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.batches, params);
  },
};
export const serialService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.serials, params);
  },
};
export const transferService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.transfers, params);
  },
};
export const adjustmentService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.adjustments, params);
  },
};
export const stockCountService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.counts, params);
  },
};
export const reorderService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.reorderRules, params);
  },
};
export const costingSettingsService = {
  async get(companyId: string) {
    await wait();
    return clone(
      inventorySeed.settings.find(
        (setting) => setting.companyId === companyId,
      ) ?? inventorySeed.settings[0]!,
    );
  },
};

export function variantsForInventory() {
  return clone(productMasterSeed.variants) as Variant[];
}
export function divisionsForInventory() {
  return clone(divisions);
}
