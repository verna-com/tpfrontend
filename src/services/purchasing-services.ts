import { scopedPage, type MockListParams } from "@/services/mock-list";
import { mockDelay } from "@/services/mock-latency";
import { branches, companies, divisions, seedOrg } from "@/mocks/seed";
import { productMasterSeed } from "@/mocks/product-master-seed";
import {
  convertInventoryQuantity,
  inventorySeed,
  StockPostingService,
} from "@/services/inventory-services";
import type { Scope } from "@/services/ports";
import { calculatePurchaseDocument } from "@/services/purchase-engine";
import type {
  Supplier,
  SupplierItem,
  PurchaseRequisition,
  PurchaseOrder,
  GoodsReceipt,
  GoodsReceiptConfirmRequest,
  GoodsReceiptRequest,
  SupplierBill,
  SupplierBillConfirmRequest,
  SupplierBillRequest,
  PurchaseReturn,
  SupplierPaymentLite,
  PurchasingSeedData,
  PurchaseLine,
} from "@/types/purchasing";
const wait = () => mockDelay(220, 220);
const clone = <T>(value: T): T => structuredClone(value);
const now = new Date("2026-10-23T00:00:00.000Z");
const variant = productMasterSeed.variants[0]!;
// Amounts below are rupees × 100: everything is stored in paise.
const tax =
  productMasterSeed.taxRates.find((item) => item.gstPercent === 18) ??
  productMasterSeed.taxRates[0]!;
const locationId = "branch-klp-main";
function line(index: number): PurchaseLine {
  return {
    variantId: variant.id,
    supplierSku: `SUP-${index + 1}`,
    description:
      productMasterSeed.products.find(
        (product) => product.id === variant.productId,
      )?.name ?? "Demo product",
    hsnCode: "6907",
    purchaseUnit: "pcs",
    orderedQty: 20 + (index % 80),
    receivedQty: index % 5 === 0 ? 80 : 0,
    rejectedQty: 0,
    billedQty: index % 4 === 0 ? 20 : 0,
    rate: (180 + (index % 11) * 15) * 100,
    discount: 0,
    taxId: tax.id,
    expectedDate: new Date(now.getTime() + 14 * 86400000).toISOString(),
  };
}
function seed(): PurchasingSeedData {
  const suppliers: Supplier[] = Array.from({ length: 90 }, (_, index) => ({
    id: `supplier-${index + 1}`,
    code: `SUP-${String(index + 1).padStart(4, "0")}`,
    name:
      index === 0
        ? "Kohler Brand Principal · placeholder"
        : `Demo ${["Kerala Materials", "Southline Distributors", "Coastal Manufacturers", "Prime Traders"][index % 4]} ${index + 1}`,
    type: ["manufacturer", "distributor", "brand-principal", "local-trader"][
      index % 4
    ] as Supplier["type"],
    contactPersons: [`Contact ${index + 1}`],
    phones: [`+91 80000 ${String(index + 1).padStart(5, "0")}`],
    email: `supplier${index + 1}@demo.tpgroup.in`,
    gstin: `32SUPP${String(index + 1).padStart(5, "0")}1Z5`,
    pan: `SUPPL${String(index + 1).padStart(4, "0")}A`,
    billingAddress: `Demo supplier address ${index + 1}, Kerala`,
    state: index % 5 === 0 ? "Tamil Nadu" : "Kerala",
    stateCode: index % 5 === 0 ? "33" : "32",
    bankDetails: {
      accountName: `Demo Supplier ${index + 1}`,
      accountNumber: `XXXXXX${String(index + 1).padStart(4, "0")}`,
      ifsc: "DEMO0000001",
    },
    paymentTerms: [0, 15, 30, 45][index % 4]!,
    creditLimit: (100000 + index * 5000) * 100,
    defaultCurrency: "INR",
    divisionIds: [divisions[index % divisions.length]!.id],
    brandIds: [],
    leadTimeDays: 3 + (index % 15),
    status: index % 17 === 0 ? "on-hold" : "active",
    rating: 3 + (index % 20) / 10,
    notes: "Synthetic supplier record",
    documents: [],
  }));
  const supplierItems: SupplierItem[] = suppliers
    .slice(0, 30)
    .map((supplier, index) => ({
      id: `supplier-item-${index + 1}`,
      supplierId: supplier.id,
      variantId: variant.id,
      supplierSku: `SUPSKU-${index + 1}`,
      purchaseUnit: "pcs",
      lastPurchasePrice: (180 + index) * 100,
      agreedPrice: (175 + index) * 100,
      minOrderQty: 10,
      leadTimeDays: supplier.leadTimeDays,
      validFrom: now.toISOString(),
      preferred: index === 0,
    }));
  const requisitions: PurchaseRequisition[] = Array.from(
    { length: 150 },
    (_, index) => ({
      id: `pr-${index + 1}`,
      prNo: `PR/26-27/${String(index + 1).padStart(4, "0")}`,
      ...seedOrg(index),
      requestedBy: "user-01",
      lines: [line(index)],
      status: ["draft", "submitted", "approved", "converted", "rejected"][
        index % 5
      ] as PurchaseRequisition["status"],
      source: ["manual", "reorder-alert", "sales-backorder"][
        index % 3
      ] as PurchaseRequisition["source"],
      notes: "Synthetic requisition",
    }),
  );
  const purchaseOrders: PurchaseOrder[] = Array.from(
    { length: 150 },
    (_, index) => ({
      id: `po-${index + 1}`,
      poNo: `PO/26-27/${String(index + 1).padStart(4, "0")}`,
      ...seedOrg(index),
      supplierId: suppliers[index % suppliers.length]!.id,
      orderDate: new Date(
        now.getTime() - (index % 90) * 86400000,
      ).toISOString(),
      expectedDate: new Date(
        now.getTime() + ((index % 20) - 5) * 86400000,
      ).toISOString(),
      deliveryLocationId: locationId,
      supplyType: index % 5 === 0 ? "inter-state" : "intra-state",
      status: [
        "draft",
        "pending-approval",
        "approved",
        "sent",
        "partially-received",
        "received",
        "closed",
        "cancelled",
      ][index % 8] as PurchaseOrder["status"],
      lines: [line(index)],
      freight: index % 4 === 0 ? 250000 : 0,
      otherCharges: 0,
      paymentTerms: suppliers[index % suppliers.length]!.paymentTerms,
      terms: "Synthetic purchase terms",
      notes: "Dummy purchase order",
      revision: index % 4 === 0 ? 2 : 1,
      approvalRequired: index % 9 === 0,
    }),
  );
  const goodsReceipts: GoodsReceipt[] = Array.from(
    { length: 220 },
    (_, index) => {
      const purchaseLine = line(index);
      return {
        id: `grn-${index + 1}`,
        grnNo: `GRN/26-27/${String(index + 1).padStart(4, "0")}`,
        ...seedOrg(index),
        poId: purchaseOrders[index % purchaseOrders.length]!.id,
        supplierId: suppliers[index % suppliers.length]!.id,
        locationId,
        receivedAt: new Date(
          now.getTime() - (index % 90) * 86400000,
        ).toISOString(),
        supplierDeliveryNoteNo: `DN-${index + 1}`,
        vehicleNo: `KL-00-DEMO-${index + 1}`,
        status: index % 10 === 0 ? "draft" : "posted",
        lines: [
          {
            ...purchaseLine,
            receivedQty: 80,
            acceptedQty: index % 7 === 0 ? 75 : 80,
            damagedQty: index % 7 === 0 ? 5 : 0,
            rejectedQty: 0,
            shortQty: 0,
            excessQty: 0,
            batchNo: `B-${index + 1}`,
            shadeCode: index % 4 === 0 ? "SHADE-A" : undefined,
            serialNumbers: [],
            actualWeight: index % 6 === 0 ? 790 : undefined,
          },
        ],
        inspection: {
          status: index % 10 === 0 ? "pending" : "passed",
          photos: [],
        },
        landedCost: {
          freight: index % 3 === 0 ? 100000 : 0,
          unloading: 20000,
          insurance: 0,
          other: 0,
          allocationBasis: "value",
        },
      };
    },
  );
  const supplierBills: SupplierBill[] = Array.from(
    { length: 180 },
    (_, index) => {
      const purchaseLine = line(index);
      const totals = calculatePurchaseDocument(
        [purchaseLine],
        productMasterSeed.taxRates,
        index % 5 === 0 ? "inter-state" : "intra-state",
      );
      return {
        id: `supplier-bill-${index + 1}`,
        billNo: `PB/26-27/${String(index + 1).padStart(5, "0")}`,
        supplierInvoiceNo: `SI-${index + 1}`,
        supplierInvoiceDate: new Date(
          now.getTime() - (index % 90) * 86400000,
        ).toISOString(),
        companyId: seedOrg(index).companyId,
        branchId: seedOrg(index).branchId,
        supplierId: suppliers[index % suppliers.length]!.id,
        poIds: [purchaseOrders[index % purchaseOrders.length]!.id],
        grnIds: [goodsReceipts[index % goodsReceipts.length]!.id],
        supplyType: index % 5 === 0 ? "inter-state" : "intra-state",
        placeOfSupply: index % 5 === 0 ? "33" : "32",
        reverseCharge: index % 17 === 0,
        status: index % 12 === 0 ? "draft" : "posted",
        paymentStatus:
          index % 9 === 0 ? "overdue" : index % 4 === 0 ? "partial" : "unpaid",
        dueDate: new Date(now.getTime() + 7 * 86400000).toISOString(),
        lines: [purchaseLine],
        totals,
        itcEligible: [index % 17 !== 0],
        matchStatus:
          index % 7 === 0
            ? "price-variance"
            : index % 11 === 0
              ? "qty-variance"
              : "matched",
        attachments: [],
      };
    },
  );
  const returns: PurchaseReturn[] = Array.from({ length: 25 }, (_, index) => ({
    id: `purchase-return-${index + 1}`,
    debitNoteNo: `DN/26-27/${String(index + 1).padStart(4, "0")}`,
    supplierId: suppliers[index % suppliers.length]!.id,
    grnId: goodsReceipts[index % goodsReceipts.length]!.id,
    reason: [
      "damaged",
      "wrong-item",
      "shade-mismatch",
      "quality",
      "excess",
      "other",
    ][index % 6] as PurchaseReturn["reason"],
    lines: [
      {
        ...line(index),
        receivedQty: 1,
        acceptedQty: 1,
        damagedQty: 0,
        rejectedQty: 0,
        shortQty: 0,
        excessQty: 0,
        serialNumbers: [],
      },
    ],
    status: index % 3 === 0 ? "posted" : "draft",
    settlementMode: "credit-note-expected",
    replacementTracking: index % 2 === 0,
  }));
  return {
    suppliers,
    supplierItems,
    requisitions,
    purchaseOrders,
    goodsReceipts,
    supplierBills,
    returns,
    payments: supplierBills
      .filter((bill) => bill.paymentStatus === "partial")
      .map((bill, index) => ({
        id: `supplier-payment-${index + 1}`,
        billId: bill.id,
        amount: bill.totals.grandTotal / 2,
        mode: "bank",
        reference: `PAY-${index + 1}`,
        paidAt: now.toISOString(),
      })),
    settings: companies.map((company) => ({
      companyId: company.id,
      poApprovalThreshold: 10000000,
      overReceiptTolerancePercent: 5,
      underReceiptAutoCloseDays: 30,
      requirePOForReceipt: true,
      allowDirectPurchase: false,
      threeWayMatch: true,
      priceVarianceTolerancePercent: 3,
      landedCostDefaultBasis: "value",
    })),
  };
}
export const purchasingSeed: PurchasingSeedData = seed();
type Params = MockListParams;
function service<T extends { id: string }>(
  collection: keyof PurchasingSeedData,
) {
  return {
    async list(params: Params) {
      await wait();
      return scopedPage(purchasingSeed[collection] as unknown as T[], params);
    },
    async get(id: string) {
      await wait();
      return clone(
        (purchasingSeed[collection] as unknown as T[]).find(
          (row) => row.id === id,
        ) ?? null,
      );
    },
  };
}
export const supplierService = {
  ...service<Supplier>("suppliers"),
  async create(data: Omit<Supplier, "id">): Promise<Supplier> {
    await wait();
    if (
      purchasingSeed.suppliers.some(
        (x) => x.code.toLowerCase() === data.code.trim().toLowerCase(),
      )
    ) {
      throw new Error(`Supplier code ${data.code} already exists`);
    }
    const created: Supplier = {
      ...data,
      id: `supplier-${Date.now()}-${purchasingSeed.suppliers.length + 1}`,
    };
    purchasingSeed.suppliers.unshift(created);
    return clone(created);
  },
  async update(id: string, patch: Partial<Supplier>): Promise<Supplier> {
    await wait();
    const idx = purchasingSeed.suppliers.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error("Supplier not found");
    if (
      patch.code &&
      purchasingSeed.suppliers.some(
        (x) =>
          x.id !== id &&
          x.code.toLowerCase() === patch.code!.trim().toLowerCase(),
      )
    ) {
      throw new Error(`Supplier code ${patch.code} already exists`);
    }
    const updated: Supplier = {
      ...purchasingSeed.suppliers[idx]!,
      ...patch,
      id,
    };
    purchasingSeed.suppliers[idx] = updated;
    return clone(updated);
  },
};
export const supplierItemService = service<SupplierItem>("supplierItems");
export const requisitionService = service<PurchaseRequisition>("requisitions");
export const purchaseOrderService = {
  ...service<PurchaseOrder>("purchaseOrders"),
  async create(
    data: Omit<PurchaseOrder, "id" | "poNo" | "revision">,
    scope: Scope,
  ): Promise<PurchaseOrder> {
    await wait();
    purchasingScope(scope);
    const created: PurchaseOrder = {
      ...data,
      id: `po-${Date.now()}-${purchasingSeed.purchaseOrders.length + 1}`,
      poNo: nextDocumentNo(scope, "PO", purchasingSeed.purchaseOrders),
      revision: 1,
      companyId: data.companyId || scope.companyId!,
      branchId: data.branchId || scope.branchId!,
    };
    purchasingSeed.purchaseOrders.unshift(created);
    return clone(created);
  },
  async update(
    id: string,
    patch: Partial<PurchaseOrder>,
  ): Promise<PurchaseOrder> {
    await wait();
    const idx = purchasingSeed.purchaseOrders.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error("Purchase order not found");
    const updated: PurchaseOrder = {
      ...purchasingSeed.purchaseOrders[idx]!,
      ...patch,
      id,
    };
    purchasingSeed.purchaseOrders[idx] = updated;
    return clone(updated);
  },
};
export const goodsReceiptService = service<GoodsReceipt>("goodsReceipts");
export const supplierBillService = service<SupplierBill>("supplierBills");
export const purchaseReturnService = {
  ...service<PurchaseReturn>("returns"),
  async create(
    data: Omit<PurchaseReturn, "id" | "debitNoteNo">,
    scope: Scope,
  ): Promise<PurchaseReturn> {
    await wait();
    purchasingScope(scope);
    const created: PurchaseReturn = {
      ...data,
      id: `prn-${Date.now()}-${purchasingSeed.returns.length + 1}`,
      debitNoteNo: nextDocumentNo(scope, "DN", purchasingSeed.returns),
    };
    purchasingSeed.returns.unshift(created);
    return clone(created);
  },
};
export const supplierPaymentService = service<SupplierPaymentLite>("payments");
export const purchaseSettingsService = {
  async get(companyId: string) {
    await wait();
    return clone(
      purchasingSeed.settings.find(
        (setting) => setting.companyId === companyId,
      ) ?? purchasingSeed.settings[0]!,
    );
  },
};

function purchasingScope(scope: Scope) {
  if (!scope.companyId || !scope.branchId)
    throw new Error("Select a company and branch for this workflow");
  return { companyId: scope.companyId, branchId: scope.branchId };
}

function nextDocumentNo(scope: Scope, prefix: string, rows: object[]) {
  const branch = branches.find((item) => item.id === scope.branchId);
  return `${branch?.code ?? "TP"}/${prefix}/26-27/${String(rows.length + 1).padStart(5, "0")}`;
}

export const goodsReceiptWorkflowService = {
  async create(
    request: GoodsReceiptRequest,
    scope: Scope,
  ): Promise<GoodsReceipt> {
    await wait();
    purchasingScope(scope);
    if (!request.lines.length) throw new Error("Add at least one receipt line");
    const po = request.poId
      ? purchasingSeed.purchaseOrders.find((item) => item.id === request.poId)
      : null;
    if (
      request.poId &&
      (!po ||
        po.companyId !== scope.companyId ||
        po.branchId !== scope.branchId)
    )
      throw new Error("Purchase order is outside the current branch scope");
    const supplierId = request.supplierId ?? po?.supplierId;
    if (!supplierId) throw new Error("Select a supplier");
    const supplier = purchasingSeed.suppliers.find(
      (item) => item.id === supplierId,
    );
    if (!supplier) throw new Error("Supplier not found");
    if (supplier.status !== "active") throw new Error("Supplier is inactive");
    const locationId = request.locationId ?? po?.deliveryLocationId;
    if (!locationId) throw new Error("Select a receiving location");
    const location = inventorySeed.locations.find(
      (item) => item.id === locationId,
    );
    if (
      !location ||
      location.companyId !== scope.companyId ||
      location.branchId !== scope.branchId
    )
      throw new Error("Receiving location not found");
    const lines = request.lines.map((input) => {
      const values = [
        input.orderedQty,
        input.receivedQty,
        input.acceptedQty,
        input.damagedQty,
        input.rejectedQty,
        input.rate,
      ];
      if (
        !values.every((value) => Number.isFinite(value)) ||
        values.some((value) => value < 0)
      )
        throw new Error(
          "Receipt quantities and rate must be non-negative finite numbers",
        );
      if (
        Math.abs(
          input.receivedQty -
            input.acceptedQty -
            input.damagedQty -
            input.rejectedQty,
        ) > 0.000001
      )
        throw new Error(
          "Received quantity must equal accepted + damaged + rejected",
        );
      if (
        input.orderedQty > 0 &&
        input.acceptedQty + input.damagedQty > input.orderedQty + 0.000001
      )
        throw new Error(
          "Accepted and damaged quantity exceeds the ordered quantity",
        );
      const variant = productMasterSeed.variants.find(
        (item) => item.id === input.variantId,
      );
      const product = productMasterSeed.products.find(
        (item) => item.id === variant?.productId,
      );
      if (!variant || !product)
        throw new Error(`Variant not found: ${input.variantId}`);
      const batch = input.batchId
        ? inventorySeed.batches.find(
            (item) =>
              item.id === input.batchId && item.variantId === variant.id,
          )
        : input.batchNo
          ? inventorySeed.batches.find(
              (item) =>
                item.batchNo === input.batchNo && item.variantId === variant.id,
            )
          : undefined;
      if (product.trackBatch && !batch)
        throw new Error(`A valid shade batch is required for ${product.name}`);
      return {
        variantId: variant.id,
        supplierSku: input.supplierSku,
        description: input.description ?? product.name,
        hsnCode: input.hsnCode ?? product.hsnCode,
        purchaseUnit: input.purchaseUnit || product.purchaseUnit,
        orderedQty: input.orderedQty,
        receivedQty: input.receivedQty,
        acceptedQty: input.acceptedQty,
        damagedQty: input.damagedQty,
        rejectedQty: input.rejectedQty,
        billedQty: 0,
        rate: input.rate,
        discount: input.discount ?? 0,
        taxId: input.taxId ?? product.taxId,
        shortQty: Math.max(
          0,
          input.receivedQty -
            input.acceptedQty -
            input.damagedQty -
            input.rejectedQty,
        ),
        excessQty: Math.max(
          0,
          input.acceptedQty + input.damagedQty - input.orderedQty,
        ),
        ...(batch ? { batchId: batch.id, batchNo: batch.batchNo } : {}),
        shadeCode: input.shadeCode ?? batch?.shadeCode,
        serialNumbers: [],
      };
    });
    const id = `grn-${Date.now()}-${purchasingSeed.goodsReceipts.length}`;
    const receipt: GoodsReceipt = {
      id,
      grnNo: `DRAFT-${id}`,
      companyId: scope.companyId!,
      branchId: scope.branchId!,
      poId: po?.id,
      supplierId,
      locationId,
      receivedAt: request.receivedAt ?? new Date().toISOString(),
      supplierDeliveryNoteNo: request.supplierDeliveryNoteNo,
      vehicleNo: request.vehicleNo,
      status: "draft",
      lines,
      inspection: request.inspection ?? { status: "pending", photos: [] },
      landedCost: request.landedCost ?? {
        freight: 0,
        unloading: 0,
        insurance: 0,
        other: 0,
        allocationBasis: "value",
      },
    };
    purchasingSeed.goodsReceipts.unshift(receipt);
    return clone(receipt);
  },

  async confirm(
    id: string,
    request: GoodsReceiptConfirmRequest,
    scope: Scope,
  ): Promise<GoodsReceipt> {
    await wait();
    purchasingScope(scope);
    const receipt = purchasingSeed.goodsReceipts.find((item) => item.id === id);
    if (
      !receipt ||
      receipt.companyId !== scope.companyId ||
      receipt.branchId !== scope.branchId
    )
      throw new Error("Goods receipt not found");
    if (receipt.status === "posted") return clone(receipt);
    if (receipt.status !== "draft")
      throw new Error("Only draft goods receipts can be confirmed");
    const damagedLocationId =
      request.damagedLocationId ?? `${scope.branchId}-damaged`;
    const damagedLocation = inventorySeed.locations.find(
      (item) => item.id === damagedLocationId,
    );
    if (!damagedLocation || damagedLocation.branchId !== scope.branchId)
      throw new Error("Damaged location not found");
    const posting = new StockPostingService();
    const movementIds: string[] = [];
    for (const line of receipt.lines) {
      const variant = productMasterSeed.variants.find(
        (item) => item.id === line.variantId,
      );
      const product = productMasterSeed.products.find(
        (item) => item.id === variant?.productId,
      );
      if (!variant || !product)
        throw new Error(`Variant not found: ${line.variantId}`);
      if (product.status !== "active" || variant.status !== "active")
        throw new Error("Cannot receive stock for an inactive variant");
      const batchId = line.batchId ?? line.batchNo;
      if (product.trackBatch && !batchId)
        throw new Error("A batch is required for this product");
      const baseUnit =
        product.unitConversions[0]?.baseUnit ?? line.purchaseUnit;
      const factor = convertInventoryQuantity(
        1,
        line.purchaseUnit,
        baseUnit,
        product.unitConversions,
      );
      const unitCost = line.rate / factor;
      if (line.acceptedQty > 0) {
        const movement = await posting.postGoodsReceipt({
          movement: {
            movementType: "RECEIPT",
            variantId: variant.id,
            ...(batchId ? { batchId } : {}),
            toLocationId: receipt.locationId,
            quantityBase: line.acceptedQty * factor,
            enteredQuantity: line.acceptedQty,
            enteredUnit: line.purchaseUnit,
            unitCost,
            referenceType: "grn",
            referenceId: receipt.id,
            notes: receipt.grnNo,
            createdBy: "user-01",
            companyId: receipt.companyId,
            branchId: receipt.branchId,
          },
          conversion: product.unitConversions,
          trackBatch: product.trackBatch,
          trackSerial: product.trackSerial,
        });
        movementIds.push(movement.id);
      }
      if (line.damagedQty > 0) {
        const movement = await posting.post({
          movement: {
            movementType: "DAMAGE",
            variantId: variant.id,
            ...(batchId ? { batchId } : {}),
            toLocationId: damagedLocationId,
            quantityBase: line.damagedQty * factor,
            enteredQuantity: line.damagedQty,
            enteredUnit: line.purchaseUnit,
            unitCost,
            referenceType: "grn",
            referenceId: receipt.id,
            notes: receipt.grnNo,
            createdBy: "user-01",
            companyId: receipt.companyId,
            branchId: receipt.branchId,
          },
          conversion: product.unitConversions,
          trackBatch: product.trackBatch,
          trackSerial: product.trackSerial,
        });
        movementIds.push(movement.id);
      }
    }
    receipt.grnNo = nextDocumentNo(scope, "GRN", purchasingSeed.goodsReceipts);
    receipt.status = "posted";
    receipt.movementIds = movementIds;
    receipt.postedAt = new Date().toISOString();
    receipt.postedBy = "user-01";
    if (receipt.poId) {
      const po = purchasingSeed.purchaseOrders.find(
        (item) => item.id === receipt.poId,
      );
      if (po) {
        for (const line of receipt.lines) {
          const target = po.lines.find(
            (item) => item.variantId === line.variantId,
          );
          if (target) target.receivedQty += line.acceptedQty;
        }
        po.status = po.lines.every(
          (line) => line.receivedQty >= line.orderedQty,
        )
          ? "received"
          : "partially-received";
      }
    }
    return clone(receipt);
  },
};

export const supplierBillWorkflowService = {
  async create(
    request: SupplierBillRequest,
    scope: Scope,
  ): Promise<SupplierBill> {
    await wait();
    purchasingScope(scope);
    if (!request.grnIds.length)
      throw new Error("Select at least one goods receipt");
    const receipts = request.grnIds.map((id) =>
      purchasingSeed.goodsReceipts.find((item) => item.id === id),
    );
    if (receipts.some((item) => !item))
      throw new Error("Goods receipt not found");
    const grns = receipts as GoodsReceipt[];
    if (
      grns.some(
        (grn) =>
          grn.companyId !== scope.companyId || grn.branchId !== scope.branchId,
      )
    )
      throw new Error("Goods receipt is outside the current branch scope");
    if (grns.some((grn) => grn.status !== "posted"))
      throw new Error("GRNs must be posted and belong to one supplier");
    const supplierId = request.supplierId ?? grns[0]!.supplierId;
    if (grns.some((grn) => grn.supplierId !== supplierId))
      throw new Error("GRNs must belong to one supplier");
    if (
      purchasingSeed.supplierBills.some((bill) =>
        bill.grnIds.some((id) => request.grnIds.includes(id)),
      )
    )
      throw new Error("One or more goods receipts have already been billed");
    const supplier = purchasingSeed.suppliers.find(
      (item) => item.id === supplierId,
    );
    if (!supplier) throw new Error("Supplier not found");
    const branch = branches.find((item) => item.id === scope.branchId);
    const supplyType =
      (branch?.gstin?.slice(0, 2) ?? "32") === supplier.stateCode
        ? "intra-state"
        : "inter-state";
    const lines: PurchaseLine[] = grns.flatMap((grn) =>
      grn.lines.map((line) => ({
        variantId: line.variantId,
        supplierSku: line.supplierSku,
        description: line.description,
        hsnCode: line.hsnCode,
        purchaseUnit: line.purchaseUnit,
        orderedQty: line.acceptedQty,
        receivedQty: line.acceptedQty,
        rejectedQty: 0,
        billedQty: line.acceptedQty,
        rate: line.rate,
        discount: 0,
        taxId: line.taxId,
      })),
    );
    const totals = calculatePurchaseDocument(
      lines,
      productMasterSeed.taxRates,
      supplyType,
    );
    const id = `bill-${Date.now()}-${purchasingSeed.supplierBills.length}`;
    const bill: SupplierBill = {
      id,
      billNo: `DRAFT-${id}`,
      supplierInvoiceNo: request.supplierInvoiceNo,
      supplierInvoiceDate:
        request.supplierInvoiceDate ?? new Date().toISOString(),
      companyId: scope.companyId!,
      branchId: scope.branchId!,
      supplierId,
      poIds: grns
        .map((grn) => grn.poId)
        .filter((id): id is string => Boolean(id)),
      grnIds: request.grnIds,
      supplyType,
      placeOfSupply: supplier.stateCode,
      reverseCharge: false,
      status: "draft",
      paymentStatus: "unpaid",
      dueDate:
        request.dueDate ??
        new Date(Date.now() + supplier.paymentTerms * 86400000).toISOString(),
      lines,
      totals,
      itcEligible: lines.map(() => true),
      matchStatus: "matched",
      attachments: [],
      paidAmount: 0,
      balanceAmount: totals.grandTotal,
    };
    purchasingSeed.supplierBills.unshift(bill);
    return clone(bill);
  },

  async confirm(
    id: string,
    _request: SupplierBillConfirmRequest,
    scope: Scope,
  ): Promise<SupplierBill> {
    await wait();
    purchasingScope(scope);
    const bill = purchasingSeed.supplierBills.find((item) => item.id === id);
    if (
      !bill ||
      bill.companyId !== scope.companyId ||
      bill.branchId !== scope.branchId
    )
      throw new Error("Supplier bill not found");
    if (bill.status === "posted") return clone(bill);
    if (bill.status !== "draft")
      throw new Error("Only draft supplier bills can be confirmed");
    bill.billNo = nextDocumentNo(scope, "BILL", purchasingSeed.supplierBills);
    bill.status = "posted";
    bill.postedAt = new Date().toISOString();
    bill.postedBy = "user-01";
    const { postSupplierBill } = await import("@/services/accounts-services");
    postSupplierBill(bill);
    return clone(bill);
  },
};
