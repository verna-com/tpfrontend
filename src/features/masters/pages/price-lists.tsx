"use client";

import {
  useCreatePriceList,
  useDeletePriceList,
  usePriceLists,
  useUpdatePriceList,
  type PriceList,
} from "@/hooks/use-product-master";
import { messages } from "@/lib/messages";
import { columns } from "@/components/shared/columns";
import { CrudMaster } from "@/features/masters/crud-master";
import { flagColumn, statusColumn } from "@/features/masters/master-columns";

const productMaster = messages.productMaster;

const priceListColumns = columns<PriceList>(
  ["name", productMaster.priceLists],
  flagColumn<PriceList>("isDefault", productMaster.priceLists),
  statusColumn<PriceList>("status", messages.status.active),
  flagColumn<PriceList>("taxInclusive", productMaster.taxRate),
);

export function PriceListsPage() {
  const query = usePriceLists({ pageSize: 200 });
  const create = useCreatePriceList();
  const update = useUpdatePriceList();
  const remove = useDeletePriceList();
  return (
    <CrudMaster
      kind="price-lists"
      rows={query.data?.rows ?? []}
      isLoading={query.isLoading}
      isError={query.isError}
      refetch={() => void query.refetch()}
      divisions={[]}
      onCreate={(values) =>
        create.mutateAsync(values as unknown as Omit<PriceList, "id">)
      }
      onUpdate={(id, values) =>
        update.mutateAsync({
          id,
          patch: values as unknown as Partial<PriceList>,
        })
      }
      onDelete={(id) => remove.mutateAsync(id)}
      columns={priceListColumns}
    />
  );
}
