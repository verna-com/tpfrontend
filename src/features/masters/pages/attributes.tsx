"use client";

import {
  useAttributes,
  useCreateAttribute,
  useDeleteAttribute,
  useUpdateAttribute,
  type AttributeDefinition,
} from "@/hooks/use-product-master";
import { useDivision } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import { columns } from "@/components/shared/columns";
import { CrudMaster } from "@/features/masters/crud-master";
import { flagColumn } from "@/features/masters/master-columns";
import { splitList, type FormValues } from "@/features/masters/master-schemas";

const productMaster = messages.productMaster;

const attributeColumns = columns<AttributeDefinition>(
  ["name", productMaster.attributesMaster],
  ["type", productMaster.attributesMaster],
  {
    accessorKey: "options",
    header: productMaster.attributesMaster,
    cell: ({ row }) => row.original.options?.join(", "),
  },
  flagColumn<AttributeDefinition>("isVariantAxis", productMaster.variantAxes),
);

const toAttribute = (values: FormValues): Omit<AttributeDefinition, "id"> => ({
  ...(values as unknown as Omit<AttributeDefinition, "id">),
  options: splitList(values.options),
  divisionIds: splitList(values.divisionIds),
});

export function AttributesPage() {
  const query = useAttributes({ pageSize: 200 });
  const { accessibleDivisionIds } = useDivision();
  const create = useCreateAttribute();
  const update = useUpdateAttribute();
  const remove = useDeleteAttribute();
  return (
    <CrudMaster
      kind="attributes"
      rows={query.data?.rows ?? []}
      isLoading={query.isLoading}
      isError={query.isError}
      refetch={() => void query.refetch()}
      divisions={accessibleDivisionIds}
      onCreate={(values) => create.mutateAsync(toAttribute(values))}
      onUpdate={(id, values) =>
        update.mutateAsync({ id, patch: toAttribute(values) })
      }
      onDelete={(id) => remove.mutateAsync(id)}
      columns={attributeColumns}
    />
  );
}
