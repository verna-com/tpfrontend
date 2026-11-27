"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";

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

// Each home loads on its own, so a role downloads only its own home (and the
// management home's charts stay out of everyone else's bundle).
const loading = () => <HomeLoading />;
const ManagementHome = dynamic(
  () => import("@/features/home/management-home").then((m) => m.ManagementHome),
  { loading },
);
const SalesHome = dynamic(
  () => import("@/features/home/roles/sales-home").then((m) => m.SalesHome),
  { loading },
);
const CounterHome = dynamic(
  () => import("@/features/home/roles/counter-home").then((m) => m.CounterHome),
  { loading },
);
const WarehouseHome = dynamic(
  () =>
    import("@/features/home/roles/warehouse-home").then((m) => m.WarehouseHome),
  { loading },
);
const ProcurementHome = dynamic(
  () =>
    import("@/features/home/roles/procurement-home").then(
      (m) => m.ProcurementHome,
    ),
  { loading },
);
const FinanceHome = dynamic(
  () => import("@/features/home/roles/finance-home").then((m) => m.FinanceHome),
  { loading },
);
const ViewerHome = dynamic(
  () => import("@/features/home/roles/viewer-home").then((m) => m.ViewerHome),
  { loading },
);

/** Each role lands on a home built for its day's work (REDESIGN-PLAN §6). */
const homes: Record<string, ComponentType> = {
  "owner-admin": ManagementHome,
  "company-manager": ManagementHome,
  "branch-manager": ManagementHome,
  "sales-executive": SalesHome,
  "billing-clerk": CounterHome,
  "warehouse-staff": WarehouseHome,
  "purchase-officer": ProcurementHome,
  accountant: FinanceHome,
  viewer: ViewerHome,
};

export function RoleHome() {
  const { user } = useEffectiveDemoUser();
  const Home = homes[user?.roleId ?? ""] ?? ViewerHome;
  return <Home />;
}
