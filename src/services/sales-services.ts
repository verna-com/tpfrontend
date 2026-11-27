import { scopedPage, type MockListParams } from "@/services/mock-list";
import { mockDelay } from "@/services/mock-latency";
import { companies, divisions, seedOrg } from "@/mocks/seed";
import { productMasterSeed } from "@/mocks/product-master-seed";
import type {
  CustomerLite,
  DeliveryChallan,
  DebitNote,
  PaymentReceiptLite,
  SalesInvoice,
  SalesLine,
  SalesOrder,
  SalesQuotation,
  SalesReturn,
  SalesSeedData,
} from "@/types/sales";
import { calculateDocument, calculateLine } from "@/services/sales-tax";

const wait = () => mockDelay(220, 220);
const clone = <T>(value: T): T => structuredClone(value);
const now = new Date("2026-10-23T00:00:00.000Z");
const customerTypes: CustomerLite["type"][] = [
  "retail",
  "contractor",
  "dealer",
  "project",
  "institution",
];
const priceList =
  productMasterSeed.priceLists.find((item) => item.isDefault)?.id ??
  "price-retail";
const tax =
  productMasterSeed.taxRates.find((item) => item.gstPercent === 18) ??
  productMasterSeed.taxRates[0]!;
const variant = productMasterSeed.variants[0]!;

function line(index: number): SalesLine {
  return calculateLine(
    {
      variantId: variant.id,
      description:
        productMasterSeed.products.find((item) => item.id === variant.productId)
          ?.name ?? "Demo product",
      hsnCode: "6907",
      quantity: 1 + (index % 5),
      unit: "pcs",
      rate: (250 + (index % 9) * 75) * 100,
      priceListSource: priceList,
      discountType: "percent",
      discountValue: index % 4 === 0 ? 5 : 0,
      taxRate: tax,
      taxInclusive: false,
      taxId: tax.id,
      costAtSale: variant.costPrice,
    },
    index % 3 === 0 ? "inter-state" : "intra-state",
  );
}
function customers(): CustomerLite[] {
  return Array.from({ length: 180 }, (_, index) => ({
    id: `customer-${index + 1}`,
    code: `CUS-${String(index + 1).padStart(4, "0")}`,
    name: `${customerTypes[index % customerTypes.length]!.replace(/^./, (letter) => letter.toUpperCase())} Demo Customer ${index + 1}`,
    type: customerTypes[index % customerTypes.length]!,
    phone: `+91 90000 ${String(10000 + index).slice(-5)}`,
    email: `customer${index + 1}@demo.hhys.in`,
    ...(index % 3 === 0
      ? { gstin: `32DEMO${String(index + 1).padStart(4, "0")}1Z5` }
      : {}),
    billingAddress: `${index + 1}, Demo Market, Kerala`,
    shippingAddresses: [`${index + 1}, Demo Site, Kerala`],
    state: index % 4 === 0 ? "Tamil Nadu" : "Kerala",
    stateCode: index % 4 === 0 ? "33" : "32",
    priceListId: priceList,
    creditLimit: index % 5 === 0 ? 50000000 : 10000000,
    creditDays: index % 5 === 0 ? 30 : 0,
    status: "active",
  }));
}

function seed(): SalesSeedData {
  const customerRows = customers();
  const quotations: SalesQuotation[] = Array.from(
    { length: 120 },
    (_, index) => {
      const status: SalesQuotation["status"][] = [
        "draft",
        "sent",
        "accepted",
        "rejected",
        "expired",
        "converted",
      ];
      const lines = [line(index)];
      return {
        id: `quote-${index + 1}`,
        quoteNo: `QT/26-27/${String(index + 1).padStart(4, "0")}`,
        ...seedOrg(index),
        customerId: customerRows[index % customerRows.length]!.id,
        projectName: `Demo project ${index + 1}`,
        siteAddress: "Synthetic site, Kerala",
        validUntil: new Date(now.getTime() + 15 * 86400000).toISOString(),
        priceListId: priceList,
        status: status[index % status.length]!,
        version: 1,
        lines,
        discount: 0,
        terms: "Synthetic terms",
        notes: "Dummy quotation",
        salespersonId: "user-01",
        createdAt: new Date(
          now.getTime() - (index % 90) * 86400000,
        ).toISOString(),
      };
    },
  );
  const orders: SalesOrder[] = Array.from({ length: 150 }, (_, index) => {
    const salesLine = line(index);
    return {
      id: `order-${index + 1}`,
      orderNo: `SO/26-27/${String(index + 1).padStart(4, "0")}`,
      ...seedOrg(index),
      customerId: customerRows[index % customerRows.length]!.id,
      quoteId: quotations[index % quotations.length]!.id,
      status:
        index % 7 === 0
          ? "partially-delivered"
          : index % 5 === 0
            ? "delivered"
            : "confirmed",
      lines: [
        {
          ...salesLine,
          orderedQty: salesLine.quantity,
          deliveredQty:
            index % 7 === 0
              ? Math.max(0, salesLine.quantity - 1)
              : salesLine.quantity,
          invoicedQty: index % 5 === 0 ? salesLine.quantity : 0,
        },
      ],
      deliveryAddress: "Synthetic delivery site, Kerala",
      salespersonId: "user-01",
      reservationIds: index % 2 === 0 ? [`reservation-${index}`] : [],
      createdAt: new Date(
        now.getTime() - (index % 90) * 86400000,
      ).toISOString(),
    };
  });
  const invoices: SalesInvoice[] = Array.from({ length: 420 }, (_, index) => {
    const salesLine = line(index);
    const totals = calculateDocument([salesLine]);
    const paymentStatus: SalesInvoice["paymentStatus"] =
      index % 9 === 0
        ? "overdue"
        : index % 4 === 0
          ? "partial"
          : index % 3 === 0
            ? "paid"
            : "unpaid";
    return {
      id: `invoice-${index + 1}`,
      invoiceNo: `INV/26-27/${String(index + 1).padStart(5, "0")}`,
      ...seedOrg(index),
      customerId: customerRows[index % customerRows.length]!.id,
      orderId: orders[index % orders.length]!.id,
      challanIds: [],
      invoiceType: index % 11 === 0 ? "bill-of-supply" : "tax-invoice",
      supplyType: index % 3 === 0 ? "inter-state" : "intra-state",
      placeOfSupply: customerRows[index % customerRows.length]!.stateCode,
      status: index % 17 === 0 ? "cancelled" : "posted",
      paymentStatus,
      dueDate: new Date(now.getTime() + 15 * 86400000).toISOString(),
      lines: [salesLine],
      totals,
      paidAmount:
        paymentStatus === "paid"
          ? totals.grandTotal
          : paymentStatus === "partial"
            ? totals.grandTotal / 2
            : 0,
      balanceAmount: paymentStatus === "paid" ? 0 : totals.grandTotal / 2,
      einvoice: { status: "not-applicable" },
      ewayBill: { status: "not-applicable" },
      terms: "Synthetic terms",
      notes: "Dummy invoice",
      createdBy: "user-01",
      postedAt: new Date(now.getTime() - (index % 90) * 86400000).toISOString(),
    };
  });
  const challans: DeliveryChallan[] = Array.from(
    { length: 18 },
    (_, index) => ({
      id: `challan-${index + 1}`,
      challanNo: `DC/26-27/${String(index + 1).padStart(4, "0")}`,
      orderId: orders[index]!.id,
      lines: [line(index)],
      vehicleNo: `KL-00-DEMO-${index + 1}`,
      driverName: "Demo Driver",
      status:
        index % 3 === 0
          ? "draft"
          : index % 3 === 1
            ? "dispatched"
            : "delivered",
    }),
  );
  const returns: SalesReturn[] = Array.from({ length: 40 }, (_, index) => ({
    id: `return-${index + 1}`,
    creditNoteNo: `CN/26-27/${String(index + 1).padStart(4, "0")}`,
    invoiceId: invoices[index]!.id,
    reason: [
      "damaged",
      "wrong-item",
      "shade-mismatch",
      "excess",
      "quality",
      "other",
    ][index % 6] as SalesReturn["reason"],
    lines: [
      {
        ...line(index),
        returnQty: 1,
        restock: index % 2 === 0,
        restockLocationId: "branch-kayamkulam-main",
      },
    ],
    status: index % 3 === 0 ? "posted" : "draft",
    refundMode: "adjust-invoice",
  }));
  return {
    customers: customerRows,
    quotations,
    orders,
    challans,
    invoices,
    returns,
    debitNotes: [],
    payments: invoices
      .filter(
        (invoice) =>
          invoice.paymentStatus === "partial" ||
          invoice.paymentStatus === "paid",
      )
      .map((invoice, index) => ({
        id: `payment-${index + 1}`,
        invoiceId: invoice.id,
        amount: invoice.paidAmount,
        mode: ["cash", "upi", "card", "bank"][
          index % 4
        ] as PaymentReceiptLite["mode"],
        reference: `DEMO-${index + 1}`,
        receivedAt: invoice.postedAt ?? now.toISOString(),
      })),
    numberSeries: companies.flatMap((company) =>
      ["quotation", "order", "invoice", "challan"].map((documentType) => ({
        id: `${company.id}-${documentType}`,
        companyId: company.id,
        documentType,
        financialYear: "26-27",
        prefix: company.invoicePrefix,
        padding: documentType === "invoice" ? 5 : 4,
        nextSequence: 1,
      })),
    ),
    settings: companies.map((company) => ({
      companyId: company.id,
      stockIssueOn: "invoice",
      allowBackdatedInvoices: false,
      roundOffRule: "nearest-rupee",
      defaultTerms: "Synthetic terms",
      discountApprovalThresholdPercent: 10,
      creditLimitPolicy: "warn",
      shadeWarning: true,
      tilesBreakageAllowancePercentDefault: 2,
      quoteValidityDays: 15,
      quotePrefix: `${company.invoicePrefix}/QT`,
    })),
  };
}
export const salesSeed: SalesSeedData = seed();

type Entity =
  | CustomerLite
  | SalesQuotation
  | SalesOrder
  | DeliveryChallan
  | SalesInvoice
  | SalesReturn
  | DebitNote;
type Params = MockListParams;
function service<T extends Entity>(key: keyof SalesSeedData) {
  return {
    async list(params: Params) {
      await wait();
      return scopedPage(salesSeed[key] as T[], params);
    },
    async get(id: string) {
      await wait();
      return clone(
        (salesSeed[key] as T[]).find((row) => row.id === id) ?? null,
      );
    },
  };
}
export const customerService = service<CustomerLite>("customers");
export const quotationService = service<SalesQuotation>("quotations");
export const salesOrderService = service<SalesOrder>("orders");
export const challanService = service<DeliveryChallan>("challans");
export const invoiceService = service<SalesInvoice>("invoices");
export const creditNoteService = service<SalesReturn>("returns");
export const debitNoteService = service<DebitNote>("debitNotes");
export const salesSettingsService = {
  async get(companyId: string) {
    await wait();
    return clone(
      salesSeed.settings.find((setting) => setting.companyId === companyId) ??
        salesSeed.settings[0]!,
    );
  },
};
export const numberSeriesService = {
  async list(params: Params) {
    await wait();
    return scopedPage(salesSeed.numberSeries, params);
  },
};
export function salesDivisions() {
  return clone(divisions);
}
