"use client";

import Link from "next/link";
import { useMemo } from "react";
import { columns, moneyColumn } from "@/components/shared/columns";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/primitives";
import {
  duplicateOf,
  priceRangeLabel,
  type ProductRow,
} from "@/features/products/list/product-rows";
import { useCreateProduct, useUpdateProduct } from "@/hooks/use-product-master";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { useAppStore } from "@/store/use-app-store";

const headers = messages.productMaster.columns;

function ProductActions({
  product,
  canCreate,
  canEdit,
  onQuickView,
  onToggleStatus,
  onDuplicate,
}: {
  product: ProductRow;
  canCreate: boolean;
  canEdit: boolean;
  onQuickView: (id: string) => void;
  onToggleStatus: (product: ProductRow) => void;
  onDuplicate: (product: ProductRow) => void;
}) {
  const openProductForm = useAppStore((state) => state.openProductForm);
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={messages.productMaster.quickView}
        onClick={() => onQuickView(product.id)}
      >
        <icons.Eye className="size-4" aria-hidden="true" />
      </Button>
      <Button
        asChild
        variant="ghost"
        size="icon-sm"
        aria-label={messages.productMaster.viewProduct}
      >
        <Link href={`/products/${product.id}`}>
          <icons.Package className="size-4" aria-hidden="true" />
        </Link>
      </Button>
      {canEdit ? (
        <>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={messages.productMaster.editProduct}
            onClick={() => openProductForm(product.id)}
          >
            <icons.FilePen className="size-4" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={
              product.status === "active"
                ? messages.productMaster.deactivateProduct
                : messages.productMaster.activateProduct
            }
            onClick={() => onToggleStatus(product)}
          >
            <icons.CircleDashed className="size-4" aria-hidden="true" />
          </Button>
        </>
      ) : null}
      {canCreate ? (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={messages.productMaster.duplicateProduct}
          onClick={() => onDuplicate(product)}
        >
          <icons.Copy className="size-4" aria-hidden="true" />
        </Button>
      ) : null}
      <Button
        asChild
        variant="ghost"
        size="icon-sm"
        aria-label={messages.productMaster.viewHistory}
      >
        <Link href={`/products/${product.id}?tab=activity`}>
          <icons.History className="size-4" aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}

/** Product table columns; cost shows only to roles that may see it. */
export function useProductColumns({
  priceHeader,
  canCreate,
  canEdit,
  canViewCost,
  onQuickView,
}: {
  priceHeader: string;
  canCreate: boolean;
  canEdit: boolean;
  canViewCost: boolean;
  onQuickView: (id: string) => void;
}) {
  const { mutateAsync: updateProduct } = useUpdateProduct();
  const { mutateAsync: createProduct } = useCreateProduct();

  return useMemo(
    () =>
      columns<ProductRow>(
        {
          id: "product",
          header: headers.product,
          accessorFn: (row) => `${row.name} ${row.sku} ${row.barcode}`,
          cell: ({ row }) => (
            <Link
              className="text-foreground font-semibold hover:underline"
              href={`/products/${row.original.id}`}
            >
              {row.original.name}
              <span className="text-muted-foreground mt-1 block text-xs">
                {row.original.sku
                  ? `${headers.sku} ${row.original.sku}`
                  : row.original.id}
                {row.original.barcode
                  ? ` · ${headers.barcode} ${row.original.barcode}`
                  : ""}
              </span>
            </Link>
          ),
        },
        ["brandName", headers.brand],
        ["divisionName", headers.division],
        ["categoryName", headers.category],
        ["variantCount", headers.variants],
        {
          accessorKey: "status",
          header: headers.status,
          cell: ({ row }) => <StatusBadge status={row.original.status} />,
        },
        ["hsnCode", headers.hsn],
        {
          accessorKey: "minPrice",
          header: priceHeader,
          cell: ({ row }) => priceRangeLabel(row.original),
        },
        ...(canViewCost
          ? [moneyColumn<ProductRow>("costPrice", headers.cost)]
          : []),
        {
          id: "actions",
          header: headers.actions,
          enableSorting: false,
          enableHiding: false,
          cell: ({ row }) => (
            <ProductActions
              product={row.original}
              canCreate={canCreate}
              canEdit={canEdit}
              onQuickView={onQuickView}
              onToggleStatus={(product) =>
                void updateProduct({
                  id: product.id,
                  patch: {
                    status:
                      product.status === "active" ? "discontinued" : "active",
                  },
                })
              }
              onDuplicate={(product) =>
                void createProduct(duplicateOf(product))
              }
            />
          ),
        },
      ),
    [
      canCreate,
      canEdit,
      canViewCost,
      createProduct,
      onQuickView,
      priceHeader,
      updateProduct,
    ],
  );
}
