import type { HsnDiscount } from "@/types/product-master";

/**
 * TP One Sales Management PDF, Billing tab: discount is applied by HSN when
 * the bill date falls inside the from/to range. Maintained by the Product
 * module and picked up automatically at the counter. This engine is shared by
 * the mock service (posting) and the counter screen (live preview).
 */
export const hsnDiscountMaster: HsnDiscount[] = [
  {
    id: "hsn-discount-6907",
    hsnCode: "6907",
    percent: 5,
    fromDate: "2026-04-01",
    toDate: "2099-12-31",
    isActive: true,
  },
  {
    id: "hsn-discount-6910",
    hsnCode: "6910",
    percent: 2,
    fromDate: "2026-04-01",
    toDate: "2099-12-31",
    isActive: true,
  },
  {
    id: "hsn-discount-3917",
    hsnCode: "3917",
    percent: 3,
    fromDate: "2026-04-01",
    toDate: "2099-12-31",
    isActive: true,
  },
  {
    id: "hsn-discount-3208",
    hsnCode: "3208",
    percent: 4,
    fromDate: "2026-04-01",
    toDate: "2099-12-31",
    isActive: true,
  },
];

export function hsnDiscountRules(): HsnDiscount[] {
  return hsnDiscountMaster.map((rule) => ({ ...rule }));
}

/**
 * Discount percent that applies to an HSN on the bill date: the active rule
 * whose date range contains the day, otherwise 0.
 */
export function discountPercentForHsn(
  hsnCode: string,
  billDate: Date = new Date(),
): number {
  const day = billDate.toISOString().slice(0, 10);
  const rule = hsnDiscountMaster.find(
    (item) =>
      item.isActive &&
      item.hsnCode === hsnCode &&
      item.fromDate <= day &&
      day <= item.toDate,
  );
  return rule?.percent ?? 0;
}
