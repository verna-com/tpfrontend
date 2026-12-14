"use client";

import { useEffect } from "react";
import { Can, usePermission } from "@/components/shared/can";
import { AttributesTab } from "@/features/products/form/attributes-tab";
import { BasicTab } from "@/features/products/form/basic-tab";
import { errorMessage } from "@/features/products/form/defaults";
import { InventoryTab } from "@/features/products/form/inventory-tab";
import { MediaTab } from "@/features/products/form/media-tab";
import { PricingTab } from "@/features/products/form/pricing-tab";
import { TaxTab } from "@/features/products/form/tax-tab";
import { TilePackagingTab } from "@/features/products/form/tile-packaging-tab";
import {
  UnitsTab,
  useConversionDraft,
} from "@/features/products/form/units-tab";
import { useProductForm } from "@/features/products/form/use-product-form";
import { useProductOptions } from "@/features/products/form/use-product-options";
import { LazyVariantGenerator } from "@/features/products/form/variants-tab";
import { messages } from "@/lib/messages";
import type { Product } from "@/types/product-master";
import {
  Badge,
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/primitives";

export function ProductForm({
  productId,
  product: suppliedProduct,
  onClose,
  onDirtyChange,
}: {
  productId?: string;
  product?: Product | null;
  onClose?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const {
    form,
    product,
    mode,
    watched,
    activeTab,
    setActiveTab,
    text,
    updateText,
    saveError,
    saving,
    save,
    leavePage,
  } = useProductForm({ productId, product: suppliedProduct, onClose });
  const { control, formState, handleSubmit, setValue } = form;
  const options = useProductOptions(watched.divisionId, product?.id);
  const conversionDraft = useConversionDraft(watched.unitConversions, setValue);
  const canViewCost = usePermission("products:viewCost");
  const canManagePricing = usePermission("products:managePricing");
  const fieldErrors = formState.errors as Record<string, { message?: string }>;

  useEffect(() => {
    onDirtyChange?.(formState.isDirty);
  }, [formState.isDirty, onDirtyChange]);

  return (
    <form
      onSubmit={handleSubmit((values) => void save(values, values.status))}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge variant={watched.status === "active" ? "success" : "warning"}>
          {watched.status === "active"
            ? messages.productMaster.active
            : messages.productMaster.draft}
        </Badge>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" onClick={leavePage}>
            {messages.common.cancel}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={saving}
            onClick={() =>
              void handleSubmit((values) => save(values, "draft"))()
            }
          >
            {messages.productMaster.saveDraft}
          </Button>
          <Button
            type="button"
            disabled={saving}
            onClick={() =>
              void handleSubmit((values) => save(values, "active"))()
            }
          >
            {mode === "edit"
              ? messages.productMaster.saveChanges
              : messages.productMaster.publish}
          </Button>
        </div>
      </div>
      {saveError ? (
        <p
          className="text-destructive bg-destructive/10 rounded-2xl p-3 text-sm"
          role="alert"
        >
          {saveError}
        </p>
      ) : null}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="h-auto max-w-full [scrollbar-width:none] justify-start overflow-x-auto">
          <TabsTrigger value="basic">
            {messages.productMaster.basicInfo}
          </TabsTrigger>
          <TabsTrigger value="attributes">
            {messages.productMaster.attributes}
          </TabsTrigger>
          <TabsTrigger value="units">
            {messages.productMaster.unitsAndConversions}
          </TabsTrigger>
          <TabsTrigger value="variants">
            {messages.productMaster.variants}
          </TabsTrigger>
          <TabsTrigger value="pricing">
            {messages.productMaster.tabs.pricing}
          </TabsTrigger>
          <TabsTrigger value="tile">Tile &amp; packing</TabsTrigger>
          <TabsTrigger value="tax">{messages.productMaster.tax}</TabsTrigger>
          <TabsTrigger value="inventory">
            {messages.productMaster.inventorySettings}
          </TabsTrigger>
          <TabsTrigger value="media">
            {messages.productMaster.mediaAndDocuments}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="basic">
          <BasicTab
            control={control}
            setValue={setValue}
            categories={options.categories}
            subcategories={options.subcategories}
            brands={options.brands}
            catalogScope={watched.catalogScope}
          />
        </TabsContent>
        <TabsContent value="attributes">
          <AttributesTab attributes={options.attributes} />
        </TabsContent>
        <TabsContent value="units">
          <UnitsTab
            control={control}
            units={options.units}
            conversions={watched.unitConversions}
            draft={conversionDraft}
          />
        </TabsContent>
        <TabsContent value="variants">
          <LazyVariantGenerator
            productId={product?.id ?? null}
            divisionId={watched.divisionId}
            brandName={
              options.brands.find((brand) => brand.id === watched.brandId)
                ?.name ?? ""
            }
            attributes={options.attributes}
            variants={options.variants}
            priceLists={options.priceLists}
          />
        </TabsContent>
        <TabsContent value="pricing">
          <PricingTab priceLists={options.priceLists} />
        </TabsContent>
        <TabsContent value="tile">
          <TilePackagingTab
            control={control}
            tileSpecs={options.tileSpecs}
            uoms={options.uoms}
          />
        </TabsContent>
        <TabsContent value="tax">
          <TaxTab
            control={control}
            setValue={setValue}
            hsnCodes={options.hsnCodes}
            taxRates={options.taxRates}
          />
        </TabsContent>
        <TabsContent value="inventory">
          <InventoryTab control={control} />
        </TabsContent>
        <TabsContent value="media">
          <MediaTab value={text} onChange={updateText} />
        </TabsContent>
      </Tabs>
      {Object.keys(fieldErrors).length ? (
        <p className="text-destructive text-xs" role="status">
          {errorMessage(fieldErrors, "name")}
        </p>
      ) : null}
      <Can permission="products:viewCost">
        <span className="sr-only">
          {canViewCost
            ? messages.productMaster.costPrice
            : messages.common.unavailable}
        </span>
      </Can>
      {canManagePricing ? (
        <span className="sr-only">{messages.productMaster.sellingPrice}</span>
      ) : null}
    </form>
  );
}
