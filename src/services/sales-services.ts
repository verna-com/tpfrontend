import { scopedPage, type MockListParams } from "@/services/mock-list";
import { mockDelay } from "@/services/mock-latency";
import { branches, companies, divisions, seedOrg } from "@/mocks/seed";
import { productMasterSeed } from "@/mocks/product-master-seed";
import {
  accessibleBranchesFor,
  resolveDemoIdentity,
} from "@/services/demo-session";
import {
  convertInventoryQuantity,
  inventorySeed,
  stockService,
  StockPostingService,
} from "@/services/inventory-services";
import type { Scope } from "@/services/ports";
import { useAppStore } from "@/store/use-app-store";
import type {
  CounterSaleRequest,
  CustomerLite,
  DeliveryChallan,
  DebitNote,
  PaymentReceiptLite,
  SalesInvoice,
  SalesInvoiceConfirmRequest,
  SalesInvoiceRequest,
  SalesInvoiceUpdateRequest,
  SalesLine,
  SalesOrder,
  SalesQuotation,
  SalesReturn,
  SalesSeedData,
} from "@/types/sales";
import {
  calculateDocument,
  calculateLine,
  determineSupplyType,
} from "@/services/sales-tax";
import { discountPercentForHsn } from "@/services/hsn-discount-engine";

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
  const walkIn: CustomerLite = {
    id: "customer-walk-in",
    code: "WALK-IN",
    name: "Walk-in Customer",
    type: "retail",
    phone: "N/A",
    billingAddress: "Counter sale",
    shippingAddresses: [],
    state: "Kerala",
    stateCode: "32",
    priceListId: priceList,
    creditLimit: 0,
    creditDays: 0,
    status: "active",
  };
  return [
    walkIn,
    ...Array.from({ length: 180 }, (_, index): CustomerLite => ({
      id: `customer-${index + 1}`,
      code: `CUS-${String(index + 1).padStart(4, "0")}`,
      name: `${customerTypes[index % customerTypes.length]!.replace(/^./, (letter) => letter.toUpperCase())} Demo Customer ${index + 1}`,
      type: customerTypes[index % customerTypes.length]!,
      phone: `+91 90000 ${String(10000 + index).slice(-5)}`,
      email: `customer${index + 1}@demo.tpgroup.in`,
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
    })),
  ];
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
    const cancelled = index % 17 === 0;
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
      status: cancelled ? "cancelled" : "posted",
      paymentStatus,
      dueDate: new Date(now.getTime() + 15 * 86400000).toISOString(),
      lines: [salesLine],
      totals,
      // A cancelled invoice carries no receivable: nothing paid, nothing owed.
      paidAmount: cancelled
        ? 0
        : paymentStatus === "paid"
          ? totals.grandTotal
          : paymentStatus === "partial"
            ? totals.grandTotal / 2
            : 0,
      balanceAmount:
        cancelled || paymentStatus === "paid" ? 0 : totals.grandTotal / 2,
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
        restockLocationId: "branch-klp-main",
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
          invoice.status !== "cancelled" &&
          (invoice.paymentStatus === "partial" ||
            invoice.paymentStatus === "paid"),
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

/**
 * Counter sale (PDF 2 §5): confirms one atomic POS sale — posts the invoice,
 * the stock OUT movements and, when money is received, the payment receipt.
 * Discounts are hard-capped at the acting user's maxDiscount% (PDF 1 §3).
 */
export const counterSaleService = {
  async create(
    request: CounterSaleRequest,
    scope: Scope,
  ): Promise<SalesInvoice> {
    await wait();
    const companyId = scope.companyId;
    const branchId = scope.branchId;
    if (!companyId || !branchId)
      throw new Error("Select a company and branch to bill");
    const identity = resolveDemoIdentity(useAppStore.getState());
    const user = identity.user;
    if (!user) throw new Error("Sign in to bill at the counter");
    const permittedBranchIds = accessibleBranchesFor(identity, companyId).map(
      (branch) => branch.id,
    );
    if (!permittedBranchIds.includes(branchId))
      throw new Error(
        "Outside the current organization scope: branch not permitted",
      );
    if (!request.lines.length)
      throw new Error("Add at least one line to the bill");
    const branch = branches.find((item) => item.id === branchId);
    const company = companies.find((item) => item.id === companyId);
    if (!branch || !company) throw new Error("Branch or company not found");
    const customer = request.customerId
      ? salesSeed.customers.find((item) => item.id === request.customerId)
      : salesSeed.customers.find((item) => item.id === "customer-walk-in");
    if (!customer) throw new Error("Customer not found");

    // PDF 1 §3: per-user discount cap. Undefined = no cap (admin).
    const maxDiscountPct = user.maxDiscountPct;
    const cap = maxDiscountPct ?? Infinity;
    const companyStateCode = company.gstin?.slice(0, 2) ?? "32";
    const supplyType = determineSupplyType(
      companyStateCode,
      customer.stateCode,
    );

    const rows = request.lines.map((input) => {
      if (input.quantity <= 0) throw new Error("Quantity must be positive");
      const variant = productMasterSeed.variants.find(
        (item) => item.id === input.variantId,
      );
      if (!variant) throw new Error(`Variant not found: ${input.variantId}`);
      const product = productMasterSeed.products.find(
        (item) => item.id === variant.productId,
      );
      if (!product) throw new Error(`Product not found for ${input.variantId}`);
      if (product.trackBatch && !input.batchId)
        throw new Error(`A shade batch is required for ${product.name}`);
      const discountType = input.discountType ?? "percent";
      // The counter screen does not send a discount: it is applied
      // automatically by HSN when the bill date is inside the rule's range.
      const discountValue =
        input.discountValue ??
        (discountType === "percent"
          ? discountPercentForHsn(product.hsnCode)
          : 0);
      if (discountType === "percent" && discountValue > cap)
        throw new Error(`Discount exceeds your ${maxDiscountPct}% limit`);
      const entry =
        productMasterSeed.priceEntries.find(
          (item) =>
            item.variantId === variant.id &&
            item.priceListId === customer.priceListId,
        ) ??
        productMasterSeed.priceEntries.find(
          (item) =>
            item.variantId === variant.id && item.priceListId === priceList,
        );
      const rate = input.rate ?? entry?.price;
      if (rate === undefined)
        throw new Error(`No price entry for ${product.name}`);
      // GST rate by HSN (PDF: Masters used from other modules).
      const hsnRow = productMasterSeed.hsnCodes.find(
        (item) => item.code === product.hsnCode,
      );
      const taxRate = productMasterSeed.taxRates.find(
        (item) => item.id === (hsnRow?.defaultTaxId ?? product.taxId),
      );
      if (!taxRate) throw new Error(`Tax rate not found for ${product.name}`);
      const priceListRow = productMasterSeed.priceLists.find(
        (item) => item.id === customer.priceListId,
      );
      const unit = input.unit || product.saleUnit;
      const stockBase = product.unitConversions[0]?.baseUnit ?? unit;
      const baseQuantity = convertInventoryQuantity(
        input.quantity,
        unit,
        stockBase,
        product.unitConversions,
      );
      const line = calculateLine(
        {
          variantId: variant.id,
          description: product.name,
          hsnCode: product.hsnCode,
          ...(input.batchId ? { batchId: input.batchId } : {}),
          quantity: input.quantity,
          unit,
          baseQuantity,
          rate,
          priceListSource: customer.priceListId,
          discountType,
          discountValue,
          taxRate,
          taxInclusive: priceListRow?.taxInclusive ?? false,
          taxId: taxRate.id,
          costAtSale: variant.costPrice,
        },
        supplyType,
      );
      return { input, variant, product, line };
    });
    const lines = rows.map((row) => row.line);
    const totals = calculateDocument(lines);

    const mode = request.paymentMode;
    const received = request.amountReceived;
    if (mode === "credit" && received !== 0)
      throw new Error("A credit sale cannot receive payment at the counter");
    if (!request.customerId && mode === "credit")
      throw new Error("Walk-in sales must be paid in full");
    if (received > totals.grandTotal)
      throw new Error("Amount received exceeds the bill total");
    if (
      (mode === "upi" || mode === "card") &&
      received > 0 &&
      !request.reference?.trim()
    )
      throw new Error(
        "A UTR or approval reference is required for this payment mode",
      );

    const series = salesSeed.numberSeries.find(
      (item) => item.companyId === companyId && item.documentType === "invoice",
    );
    if (!series) throw new Error("Invoice number series not configured");
    const invoiceNo = `${branch.code}/INV/${series.financialYear}/${String(
      series.nextSequence,
    ).padStart(series.padding, "0")}`;

    const paidAmount = Math.min(received, totals.grandTotal);
    const balanceAmount = totals.grandTotal - paidAmount;
    if (!request.customerId && paidAmount < totals.grandTotal)
      throw new Error("Walk-in sales must be paid in full");
    const invoice: SalesInvoice = {
      id: `invoice-counter-${Date.now()}-${salesSeed.invoices.length}`,
      invoiceNo,
      companyId,
      branchId,
      customerId: customer.id,
      challanIds: [],
      invoiceType: request.customerId ? "tax-invoice" : "cash-memo",
      supplyType,
      placeOfSupply: customer.stateCode,
      status: "posted",
      paymentStatus:
        paidAmount >= totals.grandTotal
          ? "paid"
          : paidAmount > 0
            ? "partial"
            : "unpaid",
      dueDate: new Date(
        Date.now() + customer.creditDays * 86400000,
      ).toISOString(),
      lines,
      totals,
      paidAmount,
      balanceAmount,
      einvoice: { status: "not-applicable" },
      ewayBill: { status: "not-applicable" },
      terms:
        mode === "credit"
          ? `Credit sale — payment due in ${customer.creditDays} days`
          : "Counter sale",
      notes: request.notes,
      createdBy: user.id,
      postedAt: new Date().toISOString(),
    };

    // Preflight the whole cart, including repeated variant/batch lines, before
    // posting so a blocked sale cannot leave a partially posted invoice.
    const requested = new Map<string, number>();
    for (const { input, line: salesLine } of rows) {
      const key = `${input.variantId}|${input.batchId ?? ""}`;
      requested.set(key, (requested.get(key) ?? 0) + salesLine.baseQuantity);
    }
    for (const [key, quantity] of requested) {
      const [variantId, batchId] = key.split("|");
      if (
        stockService.balanceFor(
          variantId!,
          `${branchId}-main`,
          batchId || undefined,
        ).available < quantity
      )
        throw new Error("Negative stock is blocked for this company");
    }

    // Stock OUT per line from the branch's main (sellable) location. Posting
    // happens before any state is written, so a blocked sale (e.g. negative
    // stock) leaves no half-created invoice behind.
    const posting = new StockPostingService();
    for (const { input, variant, product, line: salesLine } of rows) {
      await posting.post({
        movement: {
          movementType: "SALE",
          variantId: variant.id,
          ...(input.batchId ? { batchId: input.batchId } : {}),
          fromLocationId: `${branchId}-main`,
          quantityBase: salesLine.baseQuantity,
          enteredQuantity: input.quantity,
          enteredUnit: input.unit || product.saleUnit,
          unitCost: variant.costPrice,
          referenceType: "invoice",
          referenceId: invoice.id,
          notes: `Counter sale ${invoiceNo}`,
          createdBy: user.id,
          companyId,
          branchId,
        },
        conversion: product.unitConversions,
        trackBatch: product.trackBatch,
        trackSerial: product.trackSerial,
      });
    }

    series.nextSequence += 1;
    salesSeed.invoices.unshift(invoice);

    if (paidAmount > 0) {
      salesSeed.payments.push({
        id: `payment-counter-${Date.now()}`,
        invoiceId: invoice.id,
        amount: paidAmount,
        mode: mode === "credit" ? "cash" : mode,
        ...(request.reference ? { reference: request.reference } : {}),
        receivedAt: new Date().toISOString(),
      });
    }
    const { postCustomerInvoice } =
      await import("@/services/accounts-services");
    postCustomerInvoice(invoice, paidAmount, {
      mode: mode === "credit" ? "cash" : mode,
      reference: request.reference,
    });
    return clone(invoice);
  },
};

/**
 * Bill list maintenance (Sales -> Customer onboarding). A bill can be
 * corrected (product quantities) or deleted from the list. The stock and
 * payment effects of the original bill were posted with it and are not
 * re-posted here.
 */
export const billMaintenanceService = {
  async update(
    id: string,
    request: SalesInvoiceUpdateRequest,
    scope: Scope,
  ): Promise<SalesInvoice> {
    await wait();
    const invoice = scopedInvoice(id, scope);
    if (invoice.status === "cancelled")
      throw new Error("A cancelled bill cannot be edited");
    if (request.lines.length !== invoice.lines.length)
      throw new Error("Every product on the bill needs a line");
    const lines = invoice.lines.map((line, index) => {
      const input = request.lines[index]!;
      if (input.variantId !== line.variantId)
        throw new Error("The bill changed while editing; reopen it");
      if (!Number.isFinite(input.quantity) || input.quantity <= 0)
        throw new Error("Quantity must be positive");
      const ratio = input.quantity / line.quantity;
      const scale = (value: number) => Math.round(value * ratio);
      return {
        ...line,
        quantity: input.quantity,
        baseQuantity: Math.round(line.baseQuantity * ratio * 1000) / 1000,
        taxableValue: scale(line.taxableValue),
        cgst: scale(line.cgst),
        sgst: scale(line.sgst),
        igst: scale(line.igst),
        cess: scale(line.cess),
        lineTotal: scale(line.lineTotal),
        ...(line.costAtSale === undefined
          ? {}
          : { costAtSale: scale(line.costAtSale) }),
        ...(line.marginValue === undefined
          ? {}
          : { marginValue: scale(line.marginValue) }),
      } satisfies SalesLine;
    });
    invoice.lines = lines;
    invoice.totals = calculateDocument(lines);
    invoice.paidAmount = Math.min(
      invoice.paidAmount,
      invoice.totals.grandTotal,
    );
    invoice.balanceAmount = invoice.totals.grandTotal - invoice.paidAmount;
    return clone(invoice);
  },

  async remove(id: string, scope: Scope): Promise<SalesInvoice> {
    await wait();
    const invoice = scopedInvoice(id, scope);
    const index = salesSeed.invoices.findIndex((item) => item.id === id);
    salesSeed.invoices.splice(index, 1);
    // Deleting a bill removes the receipts that paid it, so no orphan money
    // stays behind in Payment.
    salesSeed.payments = salesSeed.payments.filter(
      (payment) => payment.invoiceId !== id,
    );
    return clone(invoice);
  },
};

/** The bill, when it belongs to the selected company and branch. */
function scopedInvoice(id: string, scope: Scope): SalesInvoice {
  const invoice = salesSeed.invoices.find((item) => item.id === id);
  if (!invoice) throw new Error("Bill not found");
  if (scope.companyId && invoice.companyId !== scope.companyId)
    throw new Error(
      "Outside the current organization scope: company not permitted",
    );
  if (scope.branchId && invoice.branchId !== scope.branchId)
    throw new Error(
      "Outside the current organization scope: branch not permitted",
    );
  return invoice;
}

function invoiceContext(request: SalesInvoiceRequest, scope: Scope) {
  const companyId = scope.companyId;
  const branchId = scope.branchId;
  if (!companyId || !branchId)
    throw new Error("Select a company and branch to bill");
  const identity = resolveDemoIdentity(useAppStore.getState());
  const user = identity.user;
  if (!user) throw new Error("Sign in to bill at the counter");
  if (
    !accessibleBranchesFor(identity, companyId).some(
      (branch) => branch.id === branchId,
    )
  )
    throw new Error(
      "Outside the current organization scope: branch not permitted",
    );
  if (!request.lines.length) throw new Error("Add at least one invoice line");
  const branch = branches.find((item) => item.id === branchId);
  const company = companies.find((item) => item.id === companyId);
  const customer = salesSeed.customers.find(
    (item) => item.id === request.customerId,
  );
  if (!branch || !company) throw new Error("Branch or company not found");
  if (!customer) throw new Error("Customer not found");
  if (customer.status !== "active") throw new Error("Customer is inactive");
  const supplyType = determineSupplyType(
    company.gstin?.slice(0, 2) ?? "32",
    customer.stateCode,
  );
  const rows = request.lines.map((input) => {
    if (!Number.isFinite(input.quantity) || input.quantity <= 0)
      throw new Error("Quantity must be positive");
    const variant = productMasterSeed.variants.find(
      (item) => item.id === input.variantId,
    );
    const product = productMasterSeed.products.find(
      (item) => item.id === variant?.productId,
    );
    if (!variant || !product)
      throw new Error(`Variant not found: ${input.variantId}`);
    if (product.status !== "active" || variant.status !== "active")
      throw new Error("Cannot bill an inactive variant");
    if (product.trackBatch && !input.batchId)
      throw new Error(`A shade batch is required for ${product.name}`);
    const discountType = input.discountType ?? "percent";
    const discountValue = input.discountValue ?? 0;
    if (
      !Number.isFinite(discountValue) ||
      discountValue < 0 ||
      (discountType === "percent" && discountValue > 100)
    )
      throw new Error("Discount must be a valid non-negative value");
    if (
      discountType === "percent" &&
      discountValue > (user.maxDiscountPct ?? Infinity)
    )
      throw new Error(`Discount exceeds your ${user.maxDiscountPct}% limit`);
    const priceListRow = productMasterSeed.priceLists.find(
      (item) => item.id === customer.priceListId,
    );
    if (priceListRow?.status !== "active")
      throw new Error("Customer price list is inactive");
    const entry = productMasterSeed.priceEntries.find(
      (item) =>
        item.variantId === variant.id &&
        item.priceListId === customer.priceListId,
    );
    const rate = input.rate ?? entry?.price;
    if (rate === undefined || !Number.isFinite(rate) || rate < 0)
      throw new Error(`No price entry for ${product.name}`);
    // GST rate by HSN (PDF: Masters used from other modules).
    const hsnRow = productMasterSeed.hsnCodes.find(
      (item) => item.code === product.hsnCode,
    );
    const taxRate = productMasterSeed.taxRates.find(
      (item) => item.id === (hsnRow?.defaultTaxId ?? product.taxId),
    );
    if (!taxRate || !taxRate.isActive)
      throw new Error(`Tax rate not found for ${product.name}`);
    const unit = input.unit || product.saleUnit;
    const baseQuantity = convertInventoryQuantity(
      input.quantity,
      unit,
      product.unitConversions[0]?.baseUnit ?? unit,
      product.unitConversions,
    );
    return {
      input,
      variant,
      product,
      line: calculateLine(
        {
          variantId: variant.id,
          description: product.name,
          hsnCode: product.hsnCode,
          quantity: input.quantity,
          unit,
          baseQuantity,
          rate,
          priceListSource: customer.priceListId,
          discountType,
          discountValue,
          taxRate,
          taxInclusive: priceListRow?.taxInclusive ?? false,
          taxId: taxRate.id,
          costAtSale: variant.costPrice,
          ...(input.batchId ? { batchId: input.batchId } : {}),
        },
        supplyType,
      ),
    };
  });
  const totals = calculateDocument(rows.map((row) => row.line));
  const outstanding = salesSeed.invoices
    .filter(
      (invoice) =>
        invoice.customerId === customer.id &&
        invoice.companyId === companyId &&
        invoice.branchId === branchId,
    )
    .reduce((sum, invoice) => sum + invoice.balanceAmount, 0);
  if (
    customer.creditLimit > 0 &&
    outstanding + totals.grandTotal > customer.creditLimit
  )
    throw new Error("Customer credit limit exceeded");
  return {
    companyId,
    branchId,
    branch,
    company,
    customer,
    user,
    supplyType,
    rows,
    totals,
  };
}

export const invoiceWorkflowService = {
  async createDraft(
    request: SalesInvoiceRequest,
    scope: Scope,
  ): Promise<SalesInvoice> {
    await wait();
    const context = invoiceContext(request, scope);
    const id = `invoice-draft-${Date.now()}-${salesSeed.invoices.length}`;
    const invoice: SalesInvoice = {
      id,
      invoiceNo: `DRAFT-${id}`,
      companyId: context.companyId,
      branchId: context.branchId,
      customerId: context.customer.id,
      challanIds: [],
      invoiceType: "tax-invoice",
      supplyType: context.supplyType,
      placeOfSupply: context.customer.stateCode,
      status: "draft",
      paymentStatus: "unpaid",
      dueDate: new Date(
        Date.now() + context.customer.creditDays * 86400000,
      ).toISOString(),
      lines: context.rows.map((row) => row.line),
      totals: context.totals,
      paidAmount: 0,
      balanceAmount: context.totals.grandTotal,
      einvoice: { status: "not-applicable" },
      ewayBill: { status: "not-applicable" },
      terms: "Credit sale",
      notes: request.notes,
      createdBy: context.user.id,
    };
    salesSeed.invoices.unshift(invoice);
    return clone(invoice);
  },

  async confirm(
    id: string,
    request: SalesInvoiceConfirmRequest,
    scope: Scope,
  ): Promise<SalesInvoice> {
    await wait();
    if (!scope.companyId || !scope.branchId)
      throw new Error("Select a company and branch for this workflow");
    const invoice = salesSeed.invoices.find((item) => item.id === id);
    if (
      !invoice ||
      invoice.companyId !== scope.companyId ||
      invoice.branchId !== scope.branchId
    )
      throw new Error("Invoice not found");
    if (invoice.status === "posted") return clone(invoice);
    if (invoice.status !== "draft")
      throw new Error("Only draft invoices can be confirmed");
    const identity = resolveDemoIdentity(useAppStore.getState());
    const user = identity.user;
    if (!user) throw new Error("Sign in to confirm invoices");
    const locationId = request.locationId ?? `${scope.branchId}-main`;
    const location = inventorySeed.locations.find(
      (item) => item.id === locationId,
    );
    if (
      !location ||
      !location.isSellable ||
      location.branchId !== scope.branchId
    )
      throw new Error("Sellable location not found");
    const settings = inventorySeed.settings.find(
      (item) => item.companyId === scope.companyId,
    );
    const posting = new StockPostingService();
    const requested = new Map<string, number>();
    for (const line of invoice.lines) {
      const key = `${line.variantId}|${line.batchId ?? ""}`;
      requested.set(key, (requested.get(key) ?? 0) + line.baseQuantity);
    }
    const rows = invoice.lines.map((line) => {
      const variant = productMasterSeed.variants.find(
        (item) => item.id === line.variantId,
      );
      const product = productMasterSeed.products.find(
        (item) => item.id === variant?.productId,
      );
      if (!variant || !product)
        throw new Error(`Variant not found: ${line.variantId}`);
      if (product.status !== "active" || variant.status !== "active")
        throw new Error("Cannot bill an inactive variant");
      if (product.trackBatch && !line.batchId)
        throw new Error("A batch is required for this product");
      const key = `${line.variantId}|${line.batchId ?? ""}`;
      const balance = stockService.balanceFor(
        line.variantId,
        locationId,
        line.batchId,
      );
      if (
        !settings?.allowNegativeStock &&
        balance.available < (requested.get(key) ?? line.baseQuantity)
      )
        throw new Error("Negative stock is blocked for this company");
      return { line, variant, product };
    });
    const series = salesSeed.numberSeries.find(
      (item) =>
        item.companyId === scope.companyId && item.documentType === "invoice",
    );
    if (!series) throw new Error("Invoice number series not configured");
    const branch = branches.find((item) => item.id === scope.branchId);
    const invoiceNo = `${branch?.code ?? "TP"}/INV/${series.financialYear}/${String(series.nextSequence).padStart(series.padding, "0")}`;
    for (const { line, variant, product } of rows) {
      await posting.post({
        movement: {
          movementType: "SALE",
          variantId: variant.id,
          ...(line.batchId ? { batchId: line.batchId } : {}),
          fromLocationId: locationId,
          quantityBase: line.baseQuantity,
          enteredQuantity: line.quantity,
          enteredUnit: line.unit,
          unitCost: variant.costPrice,
          referenceType: "invoice",
          referenceId: invoice.id,
          notes: `Invoice ${invoiceNo}`,
          createdBy: user.id,
          companyId: scope.companyId,
          branchId: scope.branchId,
        },
        conversion: product.unitConversions,
        trackBatch: product.trackBatch,
        trackSerial: product.trackSerial,
      });
    }
    series.nextSequence += 1;
    invoice.invoiceNo = invoiceNo;
    invoice.status = "posted";
    invoice.postedAt = new Date().toISOString();
    invoice.postedBy = user.id;
    const { postCustomerInvoice } =
      await import("@/services/accounts-services");
    postCustomerInvoice(invoice);
    return clone(invoice);
  },
};
