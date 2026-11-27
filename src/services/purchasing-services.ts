import { scopedPage, type MockListParams } from "@/services/mock-list";
import { mockDelay } from "@/services/mock-latency";
import { companies, divisions, seedOrg } from "@/mocks/seed";
import { productMasterSeed } from "@/mocks/product-master-seed";
import { calculatePurchaseDocument } from "@/services/purchase-engine";
import type {
  Supplier,
  SupplierItem,
  PurchaseRequisition,
  PurchaseOrder,
  GoodsReceipt,
  SupplierBill,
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
const locationId = "branch-kayamkulam-main";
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
    email: `supplier${index + 1}@demo.hhys.in`,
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
export const supplierService = service<Supplier>("suppliers");
export const supplierItemService = service<SupplierItem>("supplierItems");
export const requisitionService = service<PurchaseRequisition>("requisitions");
export const purchaseOrderService = service<PurchaseOrder>("purchaseOrders");
export const goodsReceiptService = service<GoodsReceipt>("goodsReceipts");
export const supplierBillService = service<SupplierBill>("supplierBills");
export const purchaseReturnService = service<PurchaseReturn>("returns");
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
