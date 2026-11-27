"use client";

import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type UseFormRegister } from "react-hook-form";
import { messages } from "@/lib/messages";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import {
  CheckField,
  FormActions,
  SelectField,
  TextField,
} from "@/features/masters/master-fields";
import {
  attributeTypes,
  catalogStatus,
  defaultValuesFor,
  unitTypes,
  type Draft,
  type EditableKind,
  type FormValues,
} from "@/features/masters/master-schemas";
import { schemas } from "@/features/masters/master-validation";

const productMaster = messages.productMaster;

type SaveHandler = (values: FormValues, initial?: Draft) => void;

function MasterForm({
  kind,
  initial,
  divisions,
  onCancel,
  onSaved,
}: {
  kind: EditableKind;
  initial?: Draft;
  divisions: string[];
  onCancel: () => void;
  onSaved: SaveHandler;
}) {
  const defaultValues = useMemo(
    () => defaultValuesFor(kind, initial, divisions),
    [divisions, initial, kind],
  );
  const form = useForm({
    resolver: zodResolver(schemas[kind]) as never,
    defaultValues,
  });
  const errors = form.formState.errors as Record<
    string,
    { message?: string } | undefined
  >;
  const register = form.register as unknown as UseFormRegister<FormValues>;
  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit((values) =>
        onSaved(values as FormValues, initial),
      )}
    >
      {kind === "categories" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            register={register}
            name="name"
            label={productMaster.productName}
            error={errors.name?.message}
          />
          <TextField
            register={register}
            name="slug"
            label="Slug"
            error={errors.slug?.message}
          />
          <TextField
            register={register}
            name="divisionId"
            label={messages.common.division}
            error={errors.divisionId?.message}
          />
          <TextField
            register={register}
            name="parentId"
            label={productMaster.categories}
            error={errors.parentId?.message}
          />
          <TextField
            register={register}
            name="sortOrder"
            label={productMaster.reorderCategory}
            type="number"
            error={errors.sortOrder?.message}
          />
          <SelectField
            register={register}
            name="status"
            label={messages.status.active}
            options={catalogStatus}
          />
        </div>
      ) : null}
      {kind === "brands" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            register={register}
            name="name"
            label={productMaster.brands}
            error={errors.name?.message}
          />
          <TextField
            register={register}
            name="divisionIds"
            label={messages.common.division}
            error={errors.divisionIds?.message}
          />
          <TextField
            register={register}
            name="defaultWarrantyMonths"
            label={productMaster.warrantyMonths}
            type="number"
            error={errors.defaultWarrantyMonths?.message}
          />
          <SelectField
            register={register}
            name="status"
            label={messages.status.active}
            options={catalogStatus}
          />
          <CheckField
            register={register}
            name="isAuthorizedDealer"
            label={productMaster.authorizedDealer}
          />
        </div>
      ) : null}
      {kind === "units" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            register={register}
            name="name"
            label={messages.common.unit}
            error={errors.name?.message}
          />
          <TextField
            register={register}
            name="symbol"
            label="Symbol"
            error={errors.symbol?.message}
          />
          <SelectField
            register={register}
            name="type"
            label={messages.common.unit}
            options={unitTypes}
          />
        </div>
      ) : null}
      {kind === "attributes" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            register={register}
            name="name"
            label={productMaster.attributesMaster}
            error={errors.name?.message}
          />
          <SelectField
            register={register}
            name="type"
            label={productMaster.attributesMaster}
            options={attributeTypes}
          />
          <TextField
            register={register}
            name="options"
            label={productMaster.attributesMaster}
            error={errors.options?.message}
          />
          <TextField
            register={register}
            name="unit"
            label={messages.common.unit}
            error={errors.unit?.message}
          />
          <TextField
            register={register}
            name="divisionIds"
            label={messages.common.division}
            error={errors.divisionIds?.message}
          />
          <CheckField
            register={register}
            name="isVariantAxis"
            label={productMaster.variantAxes}
          />
        </div>
      ) : null}
      {kind === "taxes" ? (
        <>
          <div className="bg-warning/10 text-foreground rounded-2xl p-4 text-sm">
            {productMaster.editableRates}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              register={register}
              name="name"
              label={productMaster.taxHsn}
              error={errors.name?.message}
            />
            <TextField
              register={register}
              name="gstPercent"
              label={productMaster.taxRate}
              type="number"
              error={errors.gstPercent?.message}
            />
            <TextField
              register={register}
              name="cessPercent"
              label="Cess %"
              type="number"
              error={errors.cessPercent?.message}
            />
            <CheckField
              register={register}
              name="isActive"
              label={messages.status.active}
            />
          </div>
        </>
      ) : null}
      {kind === "price-lists" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            register={register}
            name="name"
            label={productMaster.priceLists}
            error={errors.name?.message}
          />
          <SelectField
            register={register}
            name="status"
            label={messages.status.active}
            options={catalogStatus}
          />
          <CheckField register={register} name="isDefault" label="Default" />
          <CheckField
            register={register}
            name="taxInclusive"
            label="Tax inclusive"
          />
        </div>
      ) : null}
      <FormActions busy={form.formState.isSubmitting} onCancel={onCancel} />
    </form>
  );
}

/** The create/edit form for one master row, in a card. */
export function EditorCard({
  kind,
  selected,
  divisions,
  onCancel,
  onSaved,
}: {
  kind: EditableKind;
  selected?: Draft;
  divisions: string[];
  onCancel: () => void;
  onSaved: SaveHandler;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {selected ? productMaster.saveChanges : productMaster.dummyDataNotice}
        </CardTitle>
        <CardDescription>{productMaster.dummyDataNotice}</CardDescription>
      </CardHeader>
      <CardContent>
        <MasterForm
          kind={kind}
          initial={selected}
          divisions={divisions}
          onCancel={onCancel}
          onSaved={onSaved}
        />
      </CardContent>
    </Card>
  );
}
