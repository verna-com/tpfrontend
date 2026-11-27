"use client";

import {
  useCreateUnit,
  useDeleteUnit,
  useUnits,
  useUpdateUnit,
  type Unit,
} from "@/hooks/use-product-master";
import { messages } from "@/lib/messages";
import { columns } from "@/components/shared/columns";
import { CrudMaster } from "@/features/masters/crud-master";

const unitColumns = columns<Unit>(
  ["name", messages.common.unit],
  ["symbol", messages.common.unit],
  ["type", messages.common.unit],
);

export function UnitsPage() {
  const query = useUnits({ pageSize: 200 });
  const create = useCreateUnit();
  const update = useUpdateUnit();
  const remove = useDeleteUnit();
  return (
    <CrudMaster
      kind="units"
      rows={query.data?.rows ?? []}
      isLoading={query.isLoading}
      isError={query.isError}
      refetch={() => void query.refetch()}
      divisions={[]}
      onCreate={(values) =>
        create.mutateAsync(values as unknown as Omit<Unit, "id">)
      }
      onUpdate={(id, values) =>
        update.mutateAsync({ id, patch: values as unknown as Partial<Unit> })
      }
      onDelete={(id) => remove.mutateAsync(id)}
      columns={unitColumns}
    />
  );
}
