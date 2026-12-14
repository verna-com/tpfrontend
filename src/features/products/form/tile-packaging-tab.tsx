"use client";

import { Controller, type Control } from "react-hook-form";
import { ChoiceSelect } from "@/features/products/form/choice-select";
import type { ProductValues } from "@/types/product-master.schemas";
import type {
  TileSpec,
  TileSpecKind,
  UomRecord,
} from "@/types/product-tax-master";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";

const options = (values: string[]) =>
  values.map((value) => ({ value, label: value }));

/** A labelled number field that keeps 0 as a real value. */
function NumberField({
  control,
  name,
  label,
  step = "1",
}: {
  control: Control<ProductValues>;
  name: keyof ProductValues;
  label: string;
  step?: string;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <label className="space-y-2 text-sm font-medium">
          <span>{label}</span>
          <Input
            type="number"
            min="0"
            step={step}
            value={Number(field.value ?? 0)}
            onChange={(event) =>
              field.onChange(Number(event.target.value) || 0)
            }
            aria-invalid={fieldState.invalid}
          />
          {fieldState.error ? (
            <p className="text-destructive text-xs font-medium" role="alert">
              {fieldState.error.message}
            </p>
          ) : null}
        </label>
      )}
    />
  );
}

function SelectField({
  control,
  name,
  label,
  values,
}: {
  control: Control<ProductValues>;
  name: keyof ProductValues;
  label: string;
  values: string[];
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <ChoiceSelect
          label={label}
          value={String(field.value ?? "")}
          onChange={field.onChange}
          options={options(values)}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

/**
 * Tile specifications and packing details, as the product master requirement
 * lists them. The values come from the tile specification and UOM masters.
 */
export function TilePackagingTab({
  control,
  tileSpecs,
  uoms,
}: {
  control: Control<ProductValues>;
  tileSpecs: TileSpec[];
  uoms: UomRecord[];
}) {
  const values = (kind: TileSpecKind) =>
    tileSpecs.filter((spec) => spec.kind === kind).map((spec) => spec.value);
  const packagingTypes = uoms
    .filter((uom) => uom.kind === "packaging")
    .map((uom) => uom.name);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Tile specifications</CardTitle>
          <CardDescription>
            The size, finish and grade the customer sees on the box.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <SelectField
            control={control}
            name="tileMaterial"
            label="Tile material"
            values={values("material")}
          />
          <SelectField
            control={control}
            name="tileSize"
            label="Tile size"
            values={values("size")}
          />
          <SelectField
            control={control}
            name="tileLength"
            label="Tile length (mm)"
            values={values("length")}
          />
          <SelectField
            control={control}
            name="tileWidth"
            label="Tile width (mm)"
            values={values("width")}
          />
          <SelectField
            control={control}
            name="tileThickness"
            label="Tile thickness (mm)"
            values={values("thickness")}
          />
          <SelectField
            control={control}
            name="surfaceFinish"
            label="Surface finish"
            values={values("surfaceFinish")}
          />
          <SelectField
            control={control}
            name="design"
            label="Design"
            values={values("design")}
          />
          <SelectField
            control={control}
            name="colour"
            label="Colour"
            values={values("colour")}
          />
          <SelectField
            control={control}
            name="shape"
            label="Shape"
            values={values("shape")}
          />
          <SelectField
            control={control}
            name="grade"
            label="Grade"
            values={values("grade")}
          />
          <SelectField
            control={control}
            name="usage"
            label="Usage"
            values={values("usage")}
          />
          <SelectField
            control={control}
            name="edgeType"
            label="Edge type"
            values={values("edgeType")}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Packing</CardTitle>
          <CardDescription>
            Pieces per box, covered area and weights.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <NumberField
            control={control}
            name="conversionFactor"
            label="Conversion factor"
            step="0.01"
          />
          <NumberField
            control={control}
            name="piecesPerBox"
            label="Pieces per box"
          />
          <NumberField
            control={control}
            name="sqftPerBox"
            label="Square feet per box"
            step="0.01"
          />
          <NumberField
            control={control}
            name="sqmPerBox"
            label="Square metres per box"
            step="0.01"
          />
          <NumberField
            control={control}
            name="boxesPerPallet"
            label="Boxes per pallet"
          />
          <NumberField
            control={control}
            name="grossWeight"
            label="Gross weight (KG)"
            step="0.01"
          />
          <NumberField
            control={control}
            name="netWeight"
            label="Net weight (KG)"
            step="0.01"
          />
          <SelectField
            control={control}
            name="packagingType"
            label="Packaging type"
            values={packagingTypes}
          />
        </CardContent>
      </Card>
    </div>
  );
}
