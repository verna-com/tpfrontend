"use client";

import type { ComponentType } from "react";
import { messages } from "@/lib/messages";
import type { Permission } from "@/types/domain";
import { PermissionGate } from "@/components/shared/permission-gate";
import type { MasterKind } from "@/features/masters/master-schemas";
import { AttributesPage } from "@/features/masters/pages/attributes";
import { BrandsPage } from "@/features/masters/pages/brands";
import { CategoriesPage } from "@/features/masters/pages/categories";
import { DivisionsPage } from "@/features/masters/pages/divisions";
import { PriceListsPage } from "@/features/masters/pages/price-lists";
import { TaxesPage } from "@/features/masters/pages/taxes";
import { UnitsPage } from "@/features/masters/pages/units";

export type { MasterKind };

const pages: Record<MasterKind, ComponentType> = {
  categories: CategoriesPage,
  brands: BrandsPage,
  units: UnitsPage,
  attributes: AttributesPage,
  taxes: TaxesPage,
  "price-lists": PriceListsPage,
  divisions: DivisionsPage,
};

export function MasterDataPage({ kind }: { kind: MasterKind }) {
  const permission: Permission =
    kind === "taxes" ? "taxes:manage" : "masters:manage";
  const Page = pages[kind];
  return (
    <PermissionGate permission={permission}>
      <main className="space-y-6">
        <div className="flex items-center">
          <span className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-xs">
            {messages.productMaster.dummyDataNotice}
          </span>
        </div>
        <Page />
      </main>
    </PermissionGate>
  );
}
