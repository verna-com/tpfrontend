"use client";

import { useState } from "react";
import {
  useCreateHsnCode,
  useCreateTaxRate,
  useDeleteHsnCode,
  useDeleteTaxRate,
  useHsnCodes,
  useTaxRates,
  useUpdateHsnCode,
  useUpdateTaxRate,
  type HSNCode,
  type TaxRate,
} from "@/hooks/use-product-master";
import { messages } from "@/lib/messages";
import { columns } from "@/components/shared/columns";
import { Button, Card, CardContent } from "@/components/ui/primitives";
import { CrudMaster } from "@/features/masters/crud-master";
import { statusColumn } from "@/features/masters/master-columns";
import { MasterPageHeader } from "@/features/masters/master-screen";

const productMaster = messages.productMaster;

/** HSN codes reuse the tax-rate form: the code stands in as the name. */
type HsnRow = HSNCode & TaxRate;

const toHsnRow = (hsn: HSNCode): HsnRow => ({
  ...hsn,
  id: hsn.code,
  name: hsn.code,
  gstPercent: 0,
  cessPercent: 0,
  isActive: true,
});

const rateColumns = columns<TaxRate>(
  ["name", productMaster.taxRate],
  ["gstPercent", productMaster.taxRate],
  ["cessPercent", productMaster.taxRate],
  statusColumn<TaxRate>("isActive", messages.status.active),
);

const hsnColumns = columns<HsnRow>(
  ["name", productMaster.taxHsn],
  ["description", productMaster.taxHsn],
);

export function TaxesPage() {
  const rates = useTaxRates({ pageSize: 200 });
  const hsns = useHsnCodes({ pageSize: 200 });
  const [tab, setTab] = useState<"rates" | "hsn">("rates");
  const create = useCreateTaxRate();
  const update = useUpdateTaxRate();
  const remove = useDeleteTaxRate();
  const hsnCreate = useCreateHsnCode();
  const hsnUpdate = useUpdateHsnCode();
  const hsnRemove = useDeleteHsnCode();
  return (
    <>
      <MasterPageHeader kind="taxes" />
      <Card className="mb-5">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-muted-foreground text-sm">
            {productMaster.editableRates}
          </p>
          <div className="bg-muted flex rounded-full p-1">
            <Button
              variant={tab === "rates" ? "default" : "ghost"}
              size="sm"
              onClick={() => setTab("rates")}
            >
              {productMaster.taxRate}
            </Button>
            <Button
              variant={tab === "hsn" ? "default" : "ghost"}
              size="sm"
              onClick={() => setTab("hsn")}
            >
              {productMaster.taxHsn}
            </Button>
          </div>
        </CardContent>
      </Card>
      {tab === "rates" ? (
        <CrudMaster
          kind="taxes"
          rows={rates.data?.rows ?? []}
          isLoading={rates.isLoading}
          isError={rates.isError}
          refetch={() => void rates.refetch()}
          divisions={[]}
          onCreate={(values) =>
            create.mutateAsync(values as unknown as Omit<TaxRate, "id">)
          }
          onUpdate={(id, values) =>
            update.mutateAsync({
              id,
              patch: values as unknown as Partial<TaxRate>,
            })
          }
          onDelete={(id) => remove.mutateAsync(id)}
          columns={rateColumns}
        />
      ) : (
        <CrudMaster
          kind="taxes"
          rows={(hsns.data?.rows ?? []).map(toHsnRow)}
          isLoading={hsns.isLoading}
          isError={hsns.isError}
          refetch={() => void hsns.refetch()}
          divisions={[]}
          onCreate={(values) =>
            hsnCreate.mutateAsync({
              code: typeof values.name === "string" ? values.name : undefined,
              description: typeof values.name === "string" ? values.name : "",
              defaultTaxId: "",
            })
          }
          onUpdate={(id, values) =>
            hsnUpdate.mutateAsync({
              code: id,
              patch: {
                description: typeof values.name === "string" ? values.name : "",
              },
            })
          }
          onDelete={(id) => hsnRemove.mutateAsync(id)}
          columns={hsnColumns}
        />
      )}
    </>
  );
}
