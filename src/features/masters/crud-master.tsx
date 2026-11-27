"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { messages } from "@/lib/messages";
import { DataTable } from "@/components/shared/data-table";
import { Button } from "@/components/ui/primitives";
import { QueryState, toastError } from "@/features/masters/master-screen";
import type {
  Draft,
  EditableKind,
  FormValues,
} from "@/features/masters/master-schemas";

// The editor's form brings zod and react-hook-form: load it on first edit.
const EditorCard = dynamic(() =>
  import("@/features/masters/master-form").then((m) => m.EditorCard),
);

/** A master table with edit and delete per row; editing swaps in the form. */
export function CrudMaster<T extends { id?: string; code?: string }>({
  kind,
  rows,
  isLoading,
  isError,
  refetch,
  divisions,
  onCreate,
  onUpdate,
  onDelete,
  columns,
}: {
  kind: EditableKind;
  rows: T[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  divisions: string[];
  onCreate: (values: FormValues) => Promise<unknown>;
  onUpdate: (id: string, values: FormValues) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
  columns: ColumnDef<T, unknown>[];
}) {
  const [editing, setEditing] = useState<T | undefined>();
  const [open, setOpen] = useState(false);
  const canDelete = true;
  const onSaved = async (values: FormValues, initial?: Draft) => {
    try {
      if (initial?.id || initial?.code)
        await onUpdate((initial.id ?? initial.code) as string, values);
      else await onCreate(values);
      toast.success(messages.productMaster.saved);
      setOpen(false);
      setEditing(undefined);
    } catch (error) {
      toastError(error);
    }
  };
  const actionColumn: ColumnDef<T, unknown> = {
    id: "actions",
    header: "",
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex justify-end gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setEditing(row.original);
            setOpen(true);
          }}
        >
          {messages.common.edit}
        </Button>
        {canDelete ? (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => {
              const id = row.original.id ?? row.original.code;
              if (id)
                void onDelete(id)
                  .then(() => toast.success(messages.common.deleted))
                  .catch(toastError);
            }}
          >
            {messages.common.delete}
          </Button>
        ) : null}
      </div>
    ),
  };
  const tableColumns = [...columns, actionColumn];
  if (isError)
    return (
      <QueryState
        isLoading={false}
        isError={isError}
        onRetry={refetch}
        empty={false}
      >
        {null}
      </QueryState>
    );
  return (
    <>
      {open ? (
        <EditorCard
          kind={kind}
          selected={editing as unknown as Draft}
          divisions={divisions}
          onCancel={() => {
            setOpen(false);
            setEditing(undefined);
          }}
          onSaved={onSaved}
        />
      ) : (
        <DataTable
          columns={tableColumns}
          data={rows}
          getRowId={(row) => row.id ?? row.code ?? "row"}
          isLoading={isLoading}
          emptyTitle={messages.common.noRecords}
          emptyDescription={messages.common.tryFilters}
        />
      )}
    </>
  );
}
