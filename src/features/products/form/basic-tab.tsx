"use client";

import { useId } from "react";
import {
  Controller,
  type Control,
  type UseFormSetValue,
  useWatch,
} from "react-hook-form";
import { FormField } from "@/components/shared/form-field";
import {
  ChoiceField,
  ChoiceSelect,
} from "@/features/products/form/choice-select";
import { useCompany, useDivision } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import type { ProductValues } from "@/types/product-master.schemas";
import type { Brand } from "@/types/product-master";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";

type MasterOption = { id: string; name: string };
type SubcategoryOption = MasterOption & { categoryId: string };

export function BasicTab({
  control,
  setValue,
  categories,
  subcategories,
  brands,
  catalogScope,
}: {
  control: Control<ProductValues>;
  setValue: UseFormSetValue<ProductValues>;
  /** Category and subcategory options come from the product masters. */
  categories: MasterOption[];
  subcategories: SubcategoryOption[];
  brands: Brand[];
  catalogScope: ProductValues["catalogScope"];
}) {
  const { company, isGroupView } = useCompany();
  const { accessibleDivisions } = useDivision();
  const catalogScopeId = useId();
  const categoryId = useWatch({ control, name: "categoryId" }) ?? "";
  // Only the subcategories of the chosen category, as the master requires.
  const subcategoryOptions = subcategories.filter(
    (subcategory) => !categoryId || subcategory.categoryId === categoryId,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.basicInfo}</CardTitle>
        <CardDescription>{messages.productMaster.description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 md:grid-cols-2">
        <FormField
          control={control}
          name="name"
          label={messages.productMaster.productName}
          placeholder={messages.productMaster.productName}
        />
        <FormField
          control={control}
          name="description"
          label={messages.productMaster.descriptionField}
          multiline
        />
        <ChoiceField
          control={control}
          name="divisionId"
          label={messages.productMaster.division}
          options={accessibleDivisions.map((division) => ({
            value: division.id,
            label: division.name,
          }))}
          onChange={() => {
            setValue("brandId", "");
          }}
        />
        <ChoiceField
          control={control}
          name="categoryId"
          label={messages.productMaster.category}
          options={categories.map((category) => ({
            value: category.id,
            label: category.name,
          }))}
          onChange={() => setValue("subcategoryId", "")}
        />
        <ChoiceField
          control={control}
          name="subcategoryId"
          label={messages.productMaster.subcategory}
          options={subcategoryOptions.map((subcategory) => ({
            value: subcategory.id,
            label: subcategory.name,
          }))}
        />
        <ChoiceField
          control={control}
          name="brandId"
          label={messages.productMaster.brand}
          options={brands.map((brand) => ({
            value: brand.id,
            label: brand.name,
          }))}
        />
        <ChoiceField
          control={control}
          name="productType"
          label={messages.productMaster.productType}
          options={[
            { value: "standard", label: "standard" },
            { value: "variant", label: "variant" },
            { value: "kit-set", label: "kit-set" },
            { value: "service-charge", label: "service-charge" },
          ]}
        />
        <Controller
          control={control}
          name="catalogScope"
          render={({ field }) => (
            <div className="space-y-2">
              <Label htmlFor={catalogScopeId}>
                {messages.productMaster.catalogScope}
              </Label>
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  if (value === "group") setValue("ownerCompanyId", null);
                }}
              >
                <SelectTrigger id={catalogScopeId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="company">
                    {messages.productMaster.companyCatalog}
                  </SelectItem>
                  <SelectItem value="group" disabled={!isGroupView}>
                    {messages.productMaster.groupCatalog}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        />
        <Controller
          control={control}
          name="ownerCompanyId"
          render={({ field }) => (
            <ChoiceSelect
              label={messages.productMaster.ownerCompany}
              value={field.value ?? "none"}
              onChange={(value) =>
                field.onChange(value === "none" ? null : value)
              }
              options={
                company ? [{ value: company.id, label: company.name }] : []
              }
              disabled={catalogScope === "group"}
            />
          )}
        />
      </CardContent>
    </Card>
  );
}
