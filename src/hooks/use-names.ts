"use client";

import { useMemo } from "react";
import { namesById } from "@/lib/collections";

/** id → name for a fetched list, rebuilt only when the list changes. */
export function useNames(rows?: readonly { id: string; name: string }[]) {
  return useMemo(() => namesById(rows), [rows]);
}
