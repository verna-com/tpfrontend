"use client";

import { useState } from "react";
import { usePermission } from "@/components/shared/can";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Skeleton,
} from "@/components/ui/primitives";
import { ProductForm } from "@/features/products/product-form";
import { useProduct } from "@/hooks/use-product-master";
import { messages } from "@/lib/messages";
import { useAppStore } from "@/store/use-app-store";

/**
 * Create or edit a product in a card over the current page, so saving returns
 * to the list the user came from instead of navigating between routes.
 */
export function ProductFormDialog() {
  const open = useAppStore((state) => state.productFormOpen);
  const productId = useAppStore((state) => state.productFormProductId);
  const closeProductForm = useAppStore((state) => state.closeProductForm);
  const canCreate = usePermission("products:create");
  const canEdit = usePermission("products:edit");
  const allowed = productId ? canEdit : canCreate;
  const productQuery = useProduct(productId ?? null);
  const [dirty, setDirty] = useState(false);
  const loading = Boolean(productId) && productQuery.isPending;
  const missing =
    Boolean(productId) && !productQuery.isPending && !productQuery.data;

  const requestClose = () => {
    if (dirty && !window.confirm(messages.productMaster.unsavedChanges)) return;
    setDirty(false);
    closeProductForm();
  };

  return (
    <Dialog
      open={open && allowed}
      onOpenChange={(next) => {
        if (!next) requestClose();
      }}
    >
      <DialogContent className="flex max-h-[90vh] max-w-6xl flex-col p-0">
        <div className="shrink-0 px-6 pt-6 pr-14">
          <DialogTitle className="text-lg font-semibold">
            {productId
              ? messages.productMaster.editProduct
              : messages.productMaster.newProduct}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground mt-1 text-sm">
            {messages.productMaster.description}
          </DialogDescription>
        </div>

        <div className="scroll-shadow-y min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {open && loading ? (
            <Skeleton className="h-96 w-full rounded-2xl" />
          ) : open && missing ? (
            <p className="text-muted-foreground text-sm">
              {messages.common.unavailable}
            </p>
          ) : open ? (
            <ProductForm
              productId={productId ?? undefined}
              product={productQuery.data}
              onClose={closeProductForm}
              onDirtyChange={setDirty}
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
