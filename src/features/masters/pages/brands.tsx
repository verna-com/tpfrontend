"use client";

import {
  useBrands,
  useCreateBrand,
  useDeleteBrand,
  useUpdateBrand,
  type Brand,
} from "@/hooks/use-product-master";
import { useDivision } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import { columns } from "@/components/shared/columns";
import { CrudMaster } from "@/features/masters/crud-master";
import { flagColumn, statusColumn } from "@/features/masters/master-columns";
import { splitList } from "@/features/masters/master-schemas";

const productMaster = messages.productMaster;

const brandColumns = columns<Brand>(
  ["name", productMaster.brands],
  {
    accessorKey: "divisionIds",
    header: messages.common.division,
    cell: ({ row }) => row.original.divisionIds.join(", "),
  },
  flagColumn<Brand>("isAuthorizedDealer", productMaster.authorizedDealer),
  ["defaultWarrantyMonths", productMaster.warrantyMonths],
  statusColumn<Brand>("status", messages.status.active),
);

export function BrandsPage() {
  const query = useBrands({ pageSize: 200 });
  const { accessibleDivisionIds } = useDivision();
  const create = useCreateBrand();
  const update = useUpdateBrand();
  const remove = useDeleteBrand();
  return (
    <CrudMaster
      kind="brands"
      rows={query.data?.rows ?? []}
      isLoading={query.isLoading}
      isError={query.isError}
      refetch={() => void query.refetch()}
      divisions={accessibleDivisionIds}
      onCreate={(values) =>
        create.mutateAsync({
          ...(values as unknown as Omit<Brand, "id">),
          divisionIds: splitList(values.divisionIds),
        })
      }
      onUpdate={(id, values) =>
        update.mutateAsync({
          id,
          patch: {
            ...(values as unknown as Partial<Brand>),
            divisionIds: splitList(values.divisionIds),
          },
        })
      }
      onDelete={(id) => remove.mutateAsync(id)}
      columns={brandColumns}
    />
  );
}
