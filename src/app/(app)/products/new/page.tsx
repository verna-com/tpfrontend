"use client";

import { ProductForm } from "@/features/products/product-form";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { messages } from "@/lib/messages";

export default function NewProductPage() {
  return (
    <PermissionGate permission="products:create">
      <PageHeader
        title={messages.productMaster.newProduct}
        description={messages.productMaster.description}
        breadcrumbs={[
          { label: messages.productMaster.title },
          { label: messages.productMaster.newProduct },
        ]}
      />
      <ProductForm />
    </PermissionGate>
  );
}
