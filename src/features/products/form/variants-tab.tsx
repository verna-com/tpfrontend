"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/primitives";

/**
 * Loaded the first time the variants tab opens. It holds no form values, so
 * remounting it on a tab switch keeps the product form as it was.
 */
export const LazyVariantGenerator = dynamic(
  () =>
    import("@/features/products/variant-generator").then(
      (mod) => mod.VariantGenerator,
    ),
  { loading: () => <Skeleton className="rounded-card h-72 w-full" /> },
);
