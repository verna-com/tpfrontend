import { multiplyPaise, percentOf, type Paise } from "@/lib/money";
import type { SalesLine, SalesTotals } from "@/types/sales";
import type { TaxRate } from "@/types/product-master";

/** All amounts are integer paise; quantities and percents are plain numbers. */
export interface SalesLineInput {
  variantId: string;
  batchId?: string;
  description: string;
  hsnCode: string;
  quantity: number;
  unit: string;
  baseQuantity?: number;
  rate: Paise;
  priceListSource: string;
  discountType?: "percent" | "amount";
  /** Percent when discountType is "percent"; paise when it is "amount". */
  discountValue?: number;
  taxRate: TaxRate;
  taxInclusive: boolean;
  taxId: string;
  costAtSale?: Paise;
}

function lineDiscount(
  gross: Paise,
  type: SalesLineInput["discountType"],
  value = 0,
): Paise {
  return type === "percent" ? percentOf(gross, value) : value;
}

export function calculateLine(
  input: SalesLineInput,
  supplyType: "intra-state" | "inter-state",
): SalesLine {
  const gross = multiplyPaise(input.rate, input.quantity);
  const afterDiscount = Math.max(
    0,
    gross - lineDiscount(gross, input.discountType, input.discountValue),
  );
  const taxPercent = input.taxRate.gstPercent + input.taxRate.cessPercent;
  const taxable = input.taxInclusive
    ? Math.round(afterDiscount / (1 + taxPercent / 100))
    : afterDiscount;
  const tax = input.taxInclusive
    ? afterDiscount - taxable
    : percentOf(taxable, taxPercent);
  const cess = percentOf(taxable, input.taxRate.cessPercent);
  const gst = tax - cess;
  const half = Math.round(gst / 2);
  return {
    variantId: input.variantId,
    ...(input.batchId ? { batchId: input.batchId } : {}),
    description: input.description,
    hsnCode: input.hsnCode,
    quantity: input.quantity,
    unit: input.unit,
    baseQuantity: input.baseQuantity ?? input.quantity,
    rate: input.rate,
    priceListSource: input.priceListSource,
    discountType: input.discountType ?? "percent",
    discountValue: input.discountValue ?? 0,
    taxableValue: taxable,
    taxId: input.taxId,
    cgst: supplyType === "intra-state" ? half : 0,
    sgst: supplyType === "intra-state" ? gst - half : 0,
    igst: supplyType === "inter-state" ? gst : 0,
    cess,
    lineTotal: taxable + gst + cess,
    ...(input.costAtSale === undefined
      ? {}
      : {
          costAtSale: input.costAtSale,
          marginValue:
            taxable - multiplyPaise(input.costAtSale, input.quantity),
        }),
  };
}

export function calculateDocument(
  lines: SalesLine[],
  documentDiscount: Paise = 0,
): SalesTotals {
  const sum = (pick: (line: SalesLine) => Paise) =>
    lines.reduce((total, line) => total + pick(line), 0);
  const subtotal = sum((line) => multiplyPaise(line.rate, line.quantity));
  const lineDiscounts = sum((line) =>
    lineDiscount(
      multiplyPaise(line.rate, line.quantity),
      line.discountType,
      line.discountValue,
    ),
  );
  const taxableValue = Math.max(
    0,
    sum((line) => line.taxableValue) - documentDiscount,
  );
  const cgst = sum((line) => line.cgst);
  const sgst = sum((line) => line.sgst);
  const igst = sum((line) => line.igst);
  const cess = sum((line) => line.cess);
  const beforeRound = taxableValue + cgst + sgst + igst + cess;
  const grandTotal = Math.round(beforeRound / 100) * 100;
  return {
    subtotal,
    discount: lineDiscounts + documentDiscount,
    taxableValue,
    cgst,
    sgst,
    igst,
    cess,
    roundOff: grandTotal - beforeRound,
    grandTotal,
    amountInWords: amountInWords(grandTotal),
  };
}

export function determineSupplyType(
  companyStateCode: string,
  customerStateCode: string,
): "intra-state" | "inter-state" {
  return companyStateCode === customerStateCode ? "intra-state" : "inter-state";
}
export function tileQuantityWithBreakage(
  quantity: number,
  breakageAllowancePercent: number,
) {
  return quantity * (1 + breakageAllowancePercent / 100);
}

const ones = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const tens = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];
function underHundred(value: number): string {
  return value < 20
    ? (ones[value] ?? "")
    : `${tens[Math.floor(value / 10)]} ${value % 10 ? ones[value % 10] : ""}`.trim();
}
function underThousand(value: number): string {
  return value < 100
    ? underHundred(value)
    : `${ones[Math.floor(value / 100)]} hundred${value % 100 ? ` ${underHundred(value % 100)}` : ""}`;
}
/** Words for an amount in paise, rounded to whole rupees. */
export function amountInWords(amount: Paise): string {
  const rounded = Math.round(amount / 100);
  if (rounded === 0) return "Zero rupees only";
  const crore = Math.floor(rounded / 10000000);
  const lakh = Math.floor((rounded % 10000000) / 100000);
  const thousand = Math.floor((rounded % 100000) / 1000);
  const rest = rounded % 1000;
  const chunks = [
    crore ? `${underThousand(crore)} crore` : "",
    lakh ? `${underThousand(lakh)} lakh` : "",
    thousand ? `${underThousand(thousand)} thousand` : "",
    rest ? underThousand(rest) : "",
  ].filter(Boolean);
  return `${chunks.join(" ")} rupees only`;
}
