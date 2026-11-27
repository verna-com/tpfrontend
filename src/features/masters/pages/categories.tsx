"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
  type Category,
} from "@/hooks/use-product-master";
import { useDivision } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import { Card, CardContent, Skeleton } from "@/components/ui/primitives";
import {
  MasterPageHeader,
  QueryState,
  toastError,
} from "@/features/masters/master-screen";
import type { Draft, FormValues } from "@/features/masters/master-schemas";
import type { SchemaValues } from "@/features/masters/master-validation";

// The editor's form brings zod and react-hook-form: load it on first edit.
const EditorCard = dynamic(() =>
  import("@/features/masters/master-form").then((m) => m.EditorCard),
);

// @dnd-kit is only needed here: load it with the tree.
const CategoryTree = dynamic(
  () => import("@/features/masters/category-tree").then((m) => m.CategoryTree),
  { ssr: false, loading: () => <CategoryTreeSkeleton /> },
);

function CategoryTreeSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-2 p-6">
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-12 w-full rounded-2xl" />
        ))}
      </CardContent>
    </Card>
  );
}

export function CategoriesPage() {
  const query = useCategories({ pageSize: 200 });
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();
  const { accessibleDivisionIds } = useDivision();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | undefined>();
  const rows = query.data?.rows ?? [];
  const save = async (values: FormValues) => {
    const draft = values as unknown as SchemaValues<"categories">;
    try {
      if (editing)
        await update.mutateAsync({
          id: editing.id,
          patch: { ...draft, parentId: draft.parentId || null },
        });
      else
        await create.mutateAsync({
          ...draft,
          parentId: draft.parentId || null,
        });
      toast.success(messages.productMaster.saved);
      setOpen(false);
      setEditing(undefined);
    } catch (error) {
      toastError(error);
    }
  };
  return (
    <>
      <MasterPageHeader
        kind="categories"
        onAdd={() => {
          setEditing(undefined);
          setOpen(true);
        }}
      />
      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => void query.refetch()}
        empty={rows.length === 0}
      >
        {open ? (
          <EditorCard
            kind="categories"
            selected={editing as unknown as Draft}
            divisions={accessibleDivisionIds}
            onCancel={() => setOpen(false)}
            onSaved={(values) => void save(values)}
          />
        ) : (
          <CategoryTree
            categories={rows}
            onEdit={(category) => {
              setEditing(category);
              setOpen(true);
            }}
            onReorder={(id, parentId, sortOrder) =>
              void update.mutate({ id, patch: { parentId, sortOrder } })
            }
            onDelete={(id) =>
              void remove
                .mutateAsync(id)
                .then(() => toast.success(messages.common.deleted))
                .catch(toastError)
            }
          />
        )}
      </QueryState>
    </>
  );
}
