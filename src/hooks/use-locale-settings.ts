"use client";

import { useAppStore } from "@/store/use-app-store";

export function useLocaleSettings() {
  return useAppStore((state) => state.localeSettings);
}
