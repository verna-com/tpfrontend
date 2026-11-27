"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/primitives";

function HomeLoading() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="h-12 w-72 max-w-full" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <Skeleton key={item} className="h-32 rounded-3xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-3xl" />
    </div>
  );
}

// One simple dashboard home for every role (PDF 2 §2) — the role-specific
// home screens were cut when scope was reduced to the 7 TP One modules.
const loading = () => <HomeLoading />;
const ManagementHome = dynamic(
  () => import("@/features/home/management-home").then((m) => m.ManagementHome),
  { loading },
);

export function RoleHome() {
  return <ManagementHome />;
}
