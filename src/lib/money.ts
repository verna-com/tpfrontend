import type { Paise } from "@/types/money";

export type { Paise };

/** Converts a rupee amount typed by a person into paise. */
export function toPaise(rupees: number): Paise {
  return Math.round(rupees * 100);
}

/** Converts paise to rupees, for form fields and charts only. */
export function toRupees(amount: Paise): number {
  return amount / 100;
}

/** An amount multiplied by a quantity or factor, rounded to whole paise. */
export function multiplyPaise(amount: Paise, factor: number): Paise {
  return Math.round(amount * factor);
}

/** `percent`% of an amount, rounded to whole paise. */
export function percentOf(amount: Paise, percent: number): Paise {
  return Math.round((amount * percent) / 100);
}
