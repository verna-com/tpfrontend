"use client";

import { formatINR } from "@/lib/formatters";
import { useAppStore } from "@/store/use-app-store";

export function useLocaleSettings() {
  return useAppStore((state) => state.localeSettings);
}

/** Formats paise in the current locale settings. */
export function useMoney() {
  const settings = useLocaleSettings();
  return (value: number, compact = false) =>
    formatINR(value, compact, settings);
}
