"use client";

import { use } from "react";
import { ProductForm } from "@/features/products/product-form";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { messages } from "@/lib/messages";
import { Skeleton } from "@/components/ui/primitives";
import { useProduct } from "@/hooks/use-product-master";

export default function EditProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = use(params);
  const productQuery = useProduct(productId);

  return (
    <PermissionGate permission="products:edit">
      <PageHeader
        title={productQuery.data?.name ?? messages.productMaster.editProduct}
        description={messages.productMaster.description}
        breadcrumbs={[
          { label: messages.productMaster.title },
          { label: messages.productMaster.editProduct },
        ]}
      />
      {productQuery.isPending ? (
        <Skeleton className="rounded-card h-96 w-full" />
      ) : productQuery.data ? (
        <ProductForm productId={productId} product={productQuery.data} />
      ) : (
        <p className="text-muted-foreground">{messages.common.unavailable}</p>
      )}
    </PermissionGate>
  );
}
