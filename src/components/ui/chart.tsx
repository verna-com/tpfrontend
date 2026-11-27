"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ChartContainer({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className?: string;
  label: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "[&_.recharts-cartesian-grid_horizontal_line]:stroke-border [&_.recharts-cartesian-axis-line]:stroke-border [&_.recharts-cartesian-axis-tick_value]:fill-muted-foreground [&_.recharts-tooltip-cursor]:fill-muted/70 w-full",
        className,
      )}
    >
      {children}
    </div>
  );
}
