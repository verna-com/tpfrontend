"use client";

export function useUnitConversion() {
  return {
    convertQuantity(value: number, fromUnit: string, toUnit: string) {
      // Unit-specific factors will be supplied with the future inventory domain rules.
      return fromUnit === toUnit ? value : value;
    },
  };
}
