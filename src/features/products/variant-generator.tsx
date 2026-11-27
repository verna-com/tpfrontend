"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  useCreatePriceEntry,
  useCreateVariant,
  useUpdateVariant,
} from "@/hooks/use-product-master";
import { usePermission } from "@/components/shared/can";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import { messages } from "@/lib/messages";
import { toPaise, toRupees } from "@/lib/money";
import type {
  AttributeDefinition,
  PriceList,
  Variant,
} from "@/types/product-master";

interface CombinationRow {
  id: string;
  attributeValues: Record<string, string | number | string[]>;
  sku: string;
  barcode: string;
  price: number;
  costPrice: number;
  status: Variant["status"];
}

function createRowId(): string {
  return `variant-draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function cartesian(
  axes: AttributeDefinition[],
): Array<Record<string, string | number | string[]>> {
  return axes.reduce<Array<Record<string, string | number | string[]>>>(
    (rows, axis) => {
      const options = axis.options ?? [];
      if (!options.length) return rows;
      return rows.flatMap((row) =>
        options.map((option) => ({ ...row, [axis.id]: option })),
      );
    },
    [{}],
  );
}

function getDivisionToken(divisionId: string): string {
  return (
    divisionId
      .replace(/[^a-z0-9]/gi, "")
      .slice(0, 4)
      .toUpperCase() || "DIV"
  );
}

function getBrandToken(brandName: string): string {
  return (
    brandName
      .replace(/[^a-z0-9]/gi, "")
      .slice(0, 4)
      .toUpperCase() || "BRAND"
  );
}

function Code128Preview({ value }: { value: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!value.trim() || !svgRef.current) return;
    void import("jsbarcode").then(({ default: JsBarcode }) => {
      if (cancelled || !svgRef.current) return;
      try {
        JsBarcode(svgRef.current, value, {
          format: "CODE128",
          displayValue: true,
          height: 36,
          margin: 2,
          fontSize: 10,
        });
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [value]);

  if (failed)
    return (
      <span className="text-destructive text-xs">
        {messages.common.unavailable}
      </span>
    );
  return (
    <svg
      ref={svgRef}
      aria-label={`${messages.productMaster.barcode}: ${value}`}
      className="max-w-full"
    />
  );
}

export function VariantGenerator({
  productId,
  divisionId,
  brandName,
  attributes,
  variants,
  priceLists,
  onCreated,
}: {
  productId: string | null;
  divisionId: string;
  brandName: string;
  attributes: AttributeDefinition[];
  variants: Variant[];
  priceLists: PriceList[];
  onCreated?: (variant: Variant) => void;
}) {
  const canManagePricing = usePermission("products:managePricing");
  const canViewCost = usePermission("products:viewCost");
  const createVariant = useCreateVariant();
  const updateVariant = useUpdateVariant();
  const createPriceEntry = useCreatePriceEntry();
  const [selectedAxisIds, setSelectedAxisIds] = useState<string[]>([]);
  const [pattern, setPattern] = useState("{DIV}-{BRAND}-{SEQ}");
  const [rows, setRows] = useState<CombinationRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const applicableAxes = useMemo(
    () =>
      attributes.filter(
        (attribute) =>
          attribute.isVariantAxis && attribute.divisionIds.includes(divisionId),
      ),
    [attributes, divisionId],
  );
  const selectedAxes = useMemo(
    () =>
      applicableAxes.filter((attribute) =>
        selectedAxisIds.includes(attribute.id),
      ),
    [applicableAxes, selectedAxisIds],
  );
  const combinationCount = useMemo(
    () => cartesian(selectedAxes).length,
    [selectedAxes],
  );
  const defaultPriceList =
    priceLists.find(
      (priceList) => priceList.isDefault && priceList.status === "active",
    ) ?? priceLists.find((priceList) => priceList.status === "active");
  const existingSkus = useMemo(
    () => new Set(variants.map((variant) => variant.sku.trim().toLowerCase())),
    [variants],
  );

  function previewCombinations(): void {
    const combinations = cartesian(selectedAxes);
    const nextRows = combinations.map((attributeValues, index) => ({
      id: createRowId(),
      attributeValues,
      sku: pattern
        .replace("{DIV}", getDivisionToken(divisionId))
        .replace("{BRAND}", getBrandToken(brandName))
        .replace("{SEQ}", String(index + 1).padStart(4, "0")),
      barcode: "",
      price: 0,
      costPrice: 0,
      status: "draft" as const,
    }));
    setRows(nextRows);
    setMessage(null);
  }

  function updateRow(id: string, patch: Partial<CombinationRow>): void {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  async function createAll(): Promise<void> {
    if (!productId || !rows.length) return;
    const duplicate = rows.find((row, index) => {
      const sku = row.sku.trim().toLowerCase();
      return (
        !sku ||
        existingSkus.has(sku) ||
        rows.some(
          (other, otherIndex) =>
            otherIndex !== index && other.sku.trim().toLowerCase() === sku,
        )
      );
    });
    if (duplicate) {
      setMessage(messages.productMaster.duplicateSku);
      return;
    }
    if (
      rows.length > 200 &&
      !window.confirm(messages.productMaster.combinationWarning)
    )
      return;
    setMessage(null);
    for (const row of rows) {
      const created = await createVariant.mutateAsync({
        productId,
        sku: row.sku.trim(),
        barcode: row.barcode.trim(),
        attributeValues: row.attributeValues,
        unitOverrides: {},
        images: [],
        status: row.status,
        costPrice: canViewCost ? row.costPrice : 0,
        stockSettings: {},
      });
      if (canManagePricing && defaultPriceList && row.price >= 0) {
        await createPriceEntry.mutateAsync({
          variantId: created.id,
          priceListId: defaultPriceList.id,
          unit: "",
          price: row.price,
          effectiveFrom: new Date().toISOString(),
          effectiveTo: null,
          changedBy: "product-editor",
          reason: messages.productMaster.createProduct,
        });
      }
      onCreated?.(created);
    }
    setRows([]);
  }

  async function saveExisting(
    variant: Variant,
    row: CombinationRow,
  ): Promise<void> {
    const duplicate = variants.some(
      (item) =>
        item.id !== variant.id &&
        item.sku.trim().toLowerCase() === row.sku.trim().toLowerCase(),
    );
    if (duplicate || !row.sku.trim()) {
      setMessage(messages.productMaster.duplicateSku);
      return;
    }
    const updated = await updateVariant.mutateAsync({
      id: variant.id,
      patch: {
        sku: row.sku.trim(),
        barcode: row.barcode.trim(),
        status: row.status,
        costPrice: canViewCost ? row.costPrice : variant.costPrice,
      },
    });
    onCreated?.(updated);
    setMessage(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.generateVariants}</CardTitle>
        <CardDescription>
          {messages.productMaster.selectVariantAxes}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {applicableAxes.length ? (
            applicableAxes.map((attribute) => (
              <label
                key={attribute.id}
                className="bg-muted/60 flex items-start gap-3 rounded-2xl p-3 text-sm"
              >
                <Checkbox
                  checked={selectedAxisIds.includes(attribute.id)}
                  onCheckedChange={(checked) =>
                    setSelectedAxisIds((current) =>
                      checked
                        ? [...current, attribute.id]
                        : current.filter((id) => id !== attribute.id),
                    )
                  }
                />
                <span>
                  <span className="block font-medium">{attribute.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {(attribute.options ?? []).length} options
                  </span>
                </span>
              </label>
            ))
          ) : (
            <p className="text-muted-foreground text-sm">
              {messages.common.unavailable}
            </p>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="space-y-2 text-sm font-medium">
            <span>{messages.productMaster.skuPattern}</span>
            <Input
              value={pattern}
              onChange={(event) => setPattern(event.target.value)}
              aria-label={messages.productMaster.skuPattern}
            />
          </label>
          <Button
            type="button"
            variant="secondary"
            disabled={!selectedAxes.length}
            onClick={previewCombinations}
          >
            {messages.productMaster.previewCombinations}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={combinationCount > 200 ? "warning" : "info"}>
            {combinationCount} {messages.productMaster.combinationCount}
          </Badge>
          {combinationCount > 200 ? (
            <span className="text-warning text-xs">
              {messages.productMaster.combinationWarning}
            </span>
          ) : null}
        </div>
        {message ? (
          <p className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ) : null}
        {rows.length ? (
          <div className="space-y-3">
            <div className="text-muted-foreground hidden grid-cols-[1fr_1fr_110px_110px_100px] gap-2 px-2 text-xs font-semibold sm:grid">
              <span>{messages.productMaster.attributes}</span>
              <span>{messages.productMaster.sku}</span>
              <span>{messages.productMaster.barcode}</span>
              <span>{messages.productMaster.sellingPrice}</span>
              <span>{messages.productMaster.active}</span>
            </div>
            {rows.map((row) => (
              <div
                key={row.id}
                className="bg-muted/50 grid gap-2 rounded-2xl p-3 sm:grid-cols-[1fr_1fr_110px_110px_100px] sm:items-center"
              >
                <p className="text-xs font-medium">
                  {selectedAxes
                    .map(
                      (axis) =>
                        `${axis.name}: ${String(row.attributeValues[axis.id] ?? "")}`,
                    )
                    .join(" · ")}
                </p>
                <Input
                  value={row.sku}
                  onChange={(event) =>
                    updateRow(row.id, { sku: event.target.value })
                  }
                  aria-label={messages.productMaster.sku}
                />
                <Input
                  value={row.barcode}
                  onChange={(event) =>
                    updateRow(row.id, { barcode: event.target.value })
                  }
                  aria-label={messages.productMaster.barcode}
                />
                {canManagePricing ? (
                  <Input
                    type="number"
                    min="0"
                    value={toRupees(row.price)}
                    onChange={(event) =>
                      updateRow(row.id, {
                        price: toPaise(Number(event.target.value) || 0),
                      })
                    }
                    aria-label={messages.productMaster.sellingPrice}
                  />
                ) : (
                  <span className="text-muted-foreground text-xs">
                    {messages.common.unavailable}
                  </span>
                )}
                <Select
                  value={row.status}
                  onValueChange={(value) =>
                    updateRow(row.id, {
                      status: value as CombinationRow["status"],
                    })
                  }
                >
                  <SelectTrigger aria-label={messages.productMaster.active}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">
                      {messages.productMaster.draft}
                    </SelectItem>
                    <SelectItem value="active">
                      {messages.productMaster.active}
                    </SelectItem>
                    <SelectItem value="inactive">
                      {messages.productMaster.deactivateProduct}
                    </SelectItem>
                  </SelectContent>
                </Select>
                {canViewCost ? (
                  <Input
                    type="number"
                    min="0"
                    value={toRupees(row.costPrice)}
                    onChange={(event) =>
                      updateRow(row.id, {
                        costPrice: toPaise(Number(event.target.value) || 0),
                      })
                    }
                    aria-label={messages.productMaster.costPrice}
                  />
                ) : null}
                <div className="sm:col-span-5">
                  <Code128Preview value={row.barcode} />
                </div>
              </div>
            ))}
            <Button
              type="button"
              onClick={() => void createAll()}
              disabled={!productId || createVariant.isPending}
            >
              {messages.productMaster.generateVariants}
            </Button>
          </div>
        ) : null}
        {variants.length ? (
          <div className="border-border/70 space-y-3 border-t pt-4">
            <h3 className="text-sm font-semibold">
              {messages.productMaster.variants}
            </h3>
            {variants.map((variant) => (
              <ExistingVariantRow
                key={variant.id}
                variant={variant}
                canViewCost={canViewCost}
                onSave={(row) => void saveExisting(variant, row)}
              />
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ExistingVariantRow({
  variant,
  canViewCost,
  onSave,
}: {
  variant: Variant;
  canViewCost: boolean;
  onSave: (row: CombinationRow) => void;
}) {
  const [row, setRow] = useState<CombinationRow>({
    id: variant.id,
    attributeValues: variant.attributeValues,
    sku: variant.sku,
    barcode: variant.barcode,
    price: 0,
    costPrice: variant.costPrice,
    status: variant.status,
  });
  return (
    <div className="bg-muted/50 grid gap-2 rounded-2xl p-3 sm:grid-cols-[1fr_1fr_110px_100px_auto] sm:items-center">
      <span className="text-xs font-medium">
        {Object.values(variant.attributeValues).map(String).join(" · ") ||
          variant.id}
      </span>
      <Input
        value={row.sku}
        onChange={(event) => setRow({ ...row, sku: event.target.value })}
        aria-label={messages.productMaster.sku}
      />
      <Input
        value={row.barcode}
        onChange={(event) => setRow({ ...row, barcode: event.target.value })}
        aria-label={messages.productMaster.barcode}
      />
      {canViewCost ? (
        <Input
          type="number"
          min="0"
          value={toRupees(row.costPrice)}
          onChange={(event) =>
            setRow({
              ...row,
              costPrice: toPaise(Number(event.target.value) || 0),
            })
          }
          aria-label={messages.productMaster.costPrice}
        />
      ) : (
        <span className="text-muted-foreground text-xs">
          {messages.common.unavailable}
        </span>
      )}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => onSave(row)}
      >
        {messages.productMaster.saveChanges}
      </Button>
    </div>
  );
}
