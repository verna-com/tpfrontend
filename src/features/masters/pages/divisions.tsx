"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useDivisions, useUpdateDivision } from "@/hooks/use-product-master";
import { useBranch } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import type { Division } from "@/types/domain";
import type { CatalogStatus } from "@/types/product-master";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";
import { Field } from "@/features/masters/master-fields";
import {
  MasterPageHeader,
  QueryState,
  toastError,
} from "@/features/masters/master-screen";

const productMaster = messages.productMaster;

export function DivisionsPage() {
  const query = useDivisions({ pageSize: 50 });
  const update = useUpdateDivision();
  const { accessibleBranches } = useBranch();
  const [editing, setEditing] = useState<Division | undefined>();
  const [name, setName] = useState("");
  const [status, setStatus] = useState<CatalogStatus>("active");
  const [branchIds, setBranchIds] = useState<string[]>([]);
  const rows = query.data?.rows ?? [];
  const beginEdit = (division: Division) => {
    setEditing(division);
    setName(division.name);
    setStatus(division.status ?? "active");
    setBranchIds(division.branchIds);
  };
  const save = async () => {
    if (!editing) return;
    try {
      await update.mutateAsync({
        id: editing.id,
        patch: { name: name.trim() || editing.name, status, branchIds },
      });
      toast.success(productMaster.saved);
      setEditing(undefined);
    } catch (error) {
      toastError(error);
    }
  };
  return (
    <>
      <MasterPageHeader kind="divisions" />
      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => void query.refetch()}
        empty={rows.length === 0}
      >
        <Card>
          <CardHeader>
            <CardTitle>{productMaster.divisions}</CardTitle>
            <CardDescription>{productMaster.dummyDataNotice}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {rows.map((division) =>
              editing?.id === division.id ? (
                <div className="bg-muted rounded-2xl p-4" key={division.id}>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label={productMaster.divisions}>
                      <Input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                      />
                    </Field>
                    <Field label={messages.status.active}>
                      <select
                        className="border-border bg-background h-10 w-full rounded-full border px-3 text-sm"
                        value={status}
                        onChange={(event) =>
                          setStatus(event.target.value as CatalogStatus)
                        }
                      >
                        <option value="active">{messages.status.active}</option>
                        <option value="inactive">
                          {messages.status.inactive}
                        </option>
                      </select>
                    </Field>
                    <Field label={messages.common.branch}>
                      <div className="flex flex-wrap gap-2">
                        {accessibleBranches.map((branch) => (
                          <label
                            className="flex items-center gap-2 text-sm"
                            key={branch.id}
                          >
                            <input
                              type="checkbox"
                              className="accent-brand"
                              checked={branchIds.includes(branch.id)}
                              onChange={() =>
                                setBranchIds((current) =>
                                  current.includes(branch.id)
                                    ? current.filter(
                                        (item) => item !== branch.id,
                                      )
                                    : [...current, branch.id],
                                )
                              }
                            />
                            {branch.name}
                          </label>
                        ))}
                      </div>
                    </Field>
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setEditing(undefined)}
                    >
                      {messages.common.cancel}
                    </Button>
                    <Button
                      onClick={() => void save()}
                      disabled={update.isPending}
                    >
                      {productMaster.saveChanges}
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  className="bg-muted flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
                  key={division.id}
                >
                  <div>
                    <p className="font-medium">{division.name}</p>
                    <p className="text-muted-foreground text-sm">
                      {division.branchIds.length} {messages.common.branch}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={division.status ?? "active"} />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => beginEdit(division)}
                    >
                      {messages.common.edit}
                    </Button>
                  </div>
                </div>
              ),
            )}
          </CardContent>
        </Card>
      </QueryState>
    </>
  );
}
