"use client";

import { useMemo } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Category } from "@/types/product-master";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { StatusBadge } from "@/components/shared/status-badge";
import { messages } from "@/lib/messages";

interface CategoryTreeProps {
  categories: Category[];
  onEdit: (category: Category) => void;
  onDelete: (id: string) => void;
  onReorder: (id: string, parentId: string | null, sortOrder: number) => void;
}

function SortableCategory({
  category,
  depth,
  onEdit,
  onDelete,
}: {
  category: Category;
  depth: number;
  onEdit: (category: Category) => void;
  onDelete: (id: string) => void;
}) {
  const sortable = useSortable({
    id: category.id,
    data: { parentId: category.parentId },
  });
  // dnd-kit intentionally supplies callback refs and live transforms to sortable renderers.
  /* eslint-disable react-hooks/refs */
  return (
    <div
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
      }}
      {...sortable.attributes}
      {...sortable.listeners}
      className="bg-card focus-within:ring-brand flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-3 py-2 shadow-[var(--shadow-soft)] focus-within:ring-2"
      role="treeitem"
      aria-level={depth + 1}
      aria-selected={false}
      aria-label={category.name}
      tabIndex={0}
    >
      <span
        className="text-muted-foreground w-5 text-center"
        aria-hidden="true"
      >
        {depth === 0 ? "•" : "└"}
      </span>
      <span className="min-w-0 flex-1 basis-40 truncate font-medium">
        {category.name}
      </span>
      <span className="text-muted-foreground hidden text-xs sm:inline">
        {category.slug}
      </span>
      <StatusBadge status={category.status} />
      <Button size="sm" variant="ghost" onClick={() => onEdit(category)}>
        {messages.common.edit}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive"
        onClick={() => onDelete(category.id)}
      >
        {messages.common.delete}
      </Button>
    </div>
  );
  /* eslint-enable react-hooks/refs */
}

export function CategoryTree({
  categories,
  onEdit,
  onDelete,
  onReorder,
}: CategoryTreeProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const tree = useMemo(() => {
    const result: Category[] = [];
    const walk = (parentId: string | null, depth: number) => {
      categories
        .filter((item) => item.parentId === parentId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .slice(0, depth > 1 ? Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER)
        .forEach((item) => {
          result.push({ ...item, sortOrder: result.length });
          walk(item.id, depth + 1);
        });
    };
    walk(null, 0);
    return result;
  }, [categories]);
  const handleDragEnd = (event: DragEndEvent) => {
    const active = categories.find((item) => item.id === event.active.id);
    const over = categories.find((item) => item.id === event.over?.id);
    if (
      !active ||
      !over ||
      active.id === over.id ||
      active.parentId !== over.parentId
    )
      return;
    const siblings = categories
      .filter((item) => item.parentId === active.parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const from = siblings.findIndex((item) => item.id === active.id);
    const to = siblings.findIndex((item) => item.id === over.id);
    if (from >= 0 && to >= 0)
      arrayMove(siblings, from, to).forEach((item, index) =>
        onReorder(item.id, item.parentId, index),
      );
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.reorderCategory}</CardTitle>
      </CardHeader>
      <CardContent>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={tree.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            <div
              className="space-y-2"
              role="tree"
              aria-label={messages.productMaster.categories}
            >
              {tree.map((category) => {
                const depth = category.parentId
                  ? categories.find((parent) => parent.id === category.parentId)
                      ?.parentId
                    ? 2
                    : 1
                  : 0;
                return (
                  <SortableCategory
                    key={category.id}
                    category={category}
                    depth={depth}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      </CardContent>
    </Card>
  );
}
