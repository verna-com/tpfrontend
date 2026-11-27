import { multiplyPaise, percentOf, type Paise } from "@/lib/money";
import type { TaxRate } from "@/types/product-master";
import type { PurchaseLine, GoodsReceiptLine } from "@/types/purchasing";
import { amountInWords } from "@/services/sales-tax";

/** Line value in paise: quantity × rate, less the line discount. */
const lineValue = (line: PurchaseLine): Paise =>
  multiplyPaise(line.rate, line.orderedQty) - line.discount;

export function calculatePurchaseDocument(
  lines: PurchaseLine[],
  taxes: TaxRate[],
  supplyType: "intra-state" | "inter-state",
  reverseCharge = false,
) {
  const subtotal = lines.reduce((sum, line) => sum + lineValue(line), 0);
  const tax = reverseCharge
    ? 0
    : lines.reduce((sum, line) => {
        const rate = taxes.find((item) => item.id === line.taxId);
        return sum + percentOf(lineValue(line), rate?.gstPercent ?? 0);
      }, 0);
  const grandTotal = Math.round((subtotal + tax) / 100) * 100;
  return {
    subtotal,
    tax,
    grandTotal,
    roundOff: grandTotal - subtotal - tax,
    amountInWords: amountInWords(grandTotal),
    supplyType,
  };
}
/**
 * Spreads landed charges (paise) across receipt lines. Shares are whole paise
 * and always add up to the total: leftover paise go to the lines with the
 * largest remainders. The per-unit cost is a rate and may be fractional.
 */
export function allocateLandedCost(
  lines: Array<{ quantity: number; value: Paise; weight?: number }>,
  charges: { freight: Paise; unloading: Paise; insurance: Paise; other: Paise },
  basis: "value" | "quantity" | "weight",
) {
  const total =
    charges.freight + charges.unloading + charges.insurance + charges.other;
  const weights = lines.map((line) =>
    basis === "value"
      ? line.value
      : basis === "quantity"
        ? line.quantity
        : (line.weight ?? 0),
  );
  const denominator = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map((weight) =>
    denominator ? (total * weight) / denominator : 0,
  );
  const shares = exact.map(Math.floor);
  let leftover = denominator
    ? total - shares.reduce((sum, share) => sum + share, 0)
    : 0;
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - shares[index]! }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { index } of byRemainder) {
    if (leftover <= 0) break;
    shares[index]! += 1;
    leftover -= 1;
  }
  return lines.map((line, index) => ({
    ...line,
    landedCost: shares[index]!,
    landedCostPerUnit: line.quantity ? shares[index]! / line.quantity : 0,
  }));
}
export function weightVariance(theoretical: number, actual: number) {
  return theoretical === 0 ? 0 : ((actual - theoretical) / theoretical) * 100;
}
export function receiptBreakdown(
  line: Pick<
    GoodsReceiptLine,
    "receivedQty" | "acceptedQty" | "rejectedQty" | "damagedQty"
  >,
) {
  const accounted = line.acceptedQty + line.rejectedQty + line.damagedQty;
  return {
    ...line,
    valid: accounted === line.receivedQty,
    shortQty: Math.max(0, line.receivedQty - accounted),
  };
}
export function overReceiptFlag(
  ordered: number,
  received: number,
  tolerancePercent: number,
) {
  return received > ordered * (1 + tolerancePercent / 100);
}
export function threeWayMatch(
  po: PurchaseLine,
  receipt: GoodsReceiptLine,
  bill: PurchaseLine,
  tolerancePercent: number,
) {
  const quantityVariance =
    Math.abs(bill.orderedQty - receipt.acceptedQty) >
    (receipt.acceptedQty * tolerancePercent) / 100;
  const priceVariance =
    Math.abs(bill.rate - po.rate) > (po.rate * tolerancePercent) / 100;
  return {
    status: quantityVariance
      ? ("qty-variance" as const)
      : priceVariance
        ? ("price-variance" as const)
        : ("matched" as const),
    quantityVariance,
    priceVariance,
  };
}
export function purchaseReturnQuantityAllowed(
  received: number,
  alreadyReturned: number,
  requested: number,
) {
  return requested <= Math.max(0, received - alreadyReturned);
}
