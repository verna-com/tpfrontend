"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { ModuleScreen, ResourceTable } from "@/components/shared/module-screen";
import {
  WorkflowDialog,
  WorkflowError,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import { usePermission } from "@/components/shared/can";
import {
  useDiscountRecords,
  useGstRates,
  useHsnCodes,
  useMasterOptions,
  useProductCategories,
  useProductSubcategories,
  useSaveDiscountRecord,
  useSaveGstRate,
  useProductRecords,
  useSaveHsnCode,
  useSaveProductCategory,
  useSaveProductRecord,
  useSaveProductSubcategory,
  useSaveTileSpec,
  useSaveUom,
  useTileSpecs,
  useUoms,
} from "@/hooks/use-product-tax-master";
import {
  tileSpecKinds,
  type DiscountRecord,
  type GstRate,
  type HsnCode,
  type MasterStatus,
  type ProductCategory,
  type ProductRecord,
  type ProductSubcategory,
  type TileSpec,
  type TileSpecKind,
  type UomKind,
  type UomRecord,
} from "@/types/product-tax-master";

const statusOptions: MasterStatus[] = ["active", "inactive"];

/** ISO date text to dd-mm-yyyy, the format the requirement documents use. */
function showDate(value: string) {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}-${month}-${year}` : value;
}

function StatusBadge({ status }: { status: MasterStatus }) {
  return (
    <Badge variant={status === "active" ? "default" : "outline"}>
      {status === "active" ? "Active" : "Inactive"}
    </Badge>
  );
}

function StatusField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: MasterStatus;
  onChange: (value: MasterStatus) => void;
}) {
  return (
    <WorkflowField label="Status" htmlFor={id}>
      <select
        id={id}
        className={workflowSelectClass}
        value={value}
        onChange={(event) => onChange(event.target.value as MasterStatus)}
      >
        {statusOptions.map((option) => (
          <option key={option} value={option}>
            {option === "active" ? "Active" : "Inactive"}
          </option>
        ))}
      </select>
    </WorkflowField>
  );
}

/** A select that keeps the current value visible even when it is inactive. */
function OptionSelect({
  id,
  label,
  value,
  options,
  emptyLabel,
  required,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: { id: string; label: string }[];
  emptyLabel: string;
  required?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <WorkflowField label={label} htmlFor={id}>
      <select
        id={id}
        className={workflowSelectClass}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{emptyLabel}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </WorkflowField>
  );
}

const editColumn = (
  canManage: boolean,
  onEdit: (row: Record<string, unknown>) => void,
) =>
  canManage
    ? [
        {
          key: "_actions",
          label: "Actions",
          render: (_: unknown, row: Record<string, unknown>) => (
            <Button size="sm" variant="outline" onClick={() => onEdit(row)}>
              Edit
            </Button>
          ),
        },
      ]
    : [];

/** GST rate master: the tax percentages products and HSN codes select. */
export function GstRateMasterPage() {
  const query = useGstRates();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<GstRate | null>(null);
  const rates = query.data ?? [];

  return (
    <ModuleScreen
      title="GST rate master"
      description="Allowed tax percentages. Start here: HSN codes and products select these rates."
      query={query}
      action={
        canManage
          ? {
              label: "New GST rate",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>GST rates ({rates.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={rates.map((rate) => ({
              code: rate.code,
              percent: `${rate.percent}%`,
              description: rate.description,
              from: showDate(rate.effectiveFrom),
              to: showDate(rate.effectiveTo),
              status: rate.status,
              _raw: rate,
            }))}
            columns={[
              { key: "code", label: "GST rate code" },
              { key: "percent", label: "GST rate (%)" },
              { key: "description", label: "Rate description" },
              { key: "from", label: "Effective from" },
              { key: "to", label: "Effective to" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as MasterStatus} />
                ),
              },
              ...editColumn(canManage, (row) =>
                setEditing(row._raw as GstRate),
              ),
            ]}
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <GstRateFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <GstRateFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          rate={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function GstRateFormDialog({
  open,
  onOpenChange,
  rate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rate?: GstRate | null;
}) {
  const isEdit = Boolean(rate);
  const [code, setCode] = useState(rate?.code ?? "");
  const [percent, setPercent] = useState(String(rate?.percent ?? ""));
  const [description, setDescription] = useState(rate?.description ?? "");
  const [effectiveFrom, setEffectiveFrom] = useState(
    rate?.effectiveFrom ?? "2026-04-01",
  );
  const [effectiveTo, setEffectiveTo] = useState(rate?.effectiveTo ?? "");
  const [status, setStatus] = useState<MasterStatus>(rate?.status ?? "active");
  const save = useSaveGstRate();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(rate ? { id: rate.id } : {}),
        code: code.trim().toUpperCase(),
        percent: Number(percent),
        description: description.trim(),
        effectiveFrom,
        effectiveTo,
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "GST rate updated" : "GST rate created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${rate?.code}` : "New GST rate"}
      description="Enter the percentage as a number, for example 12."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="GST rate code" htmlFor="gst-code">
            <input
              id="gst-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="GST rate (%)" htmlFor="gst-percent">
            <input
              id="gst-percent"
              type="number"
              min={0}
              max={100}
              step="0.01"
              className={workflowInputClass}
              value={percent}
              required
              onChange={(event) => setPercent(event.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowField label="Rate description" htmlFor="gst-description">
          <input
            id="gst-description"
            className={workflowInputClass}
            value={description}
            required
            onChange={(event) => setDescription(event.target.value)}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Effective from" htmlFor="gst-from">
            <input
              id="gst-from"
              type="date"
              className={workflowInputClass}
              value={effectiveFrom}
              required
              onChange={(event) => setEffectiveFrom(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField
            label="Effective to"
            htmlFor="gst-to"
            hint="Leave blank while the rate is current."
          >
            <input
              id="gst-to"
              type="date"
              className={workflowInputClass}
              value={effectiveTo}
              onChange={(event) => setEffectiveTo(event.target.value)}
            />
          </WorkflowField>
        </div>
        <StatusField id="gst-status" value={status} onChange={setStatus} />
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save GST rate" : "Create GST rate"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** Product category master: the main product groups. */
export function ProductCategoryMasterPage() {
  const query = useProductCategories();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ProductCategory | null>(null);
  const categories = query.data ?? [];

  return (
    <ModuleScreen
      title="Product category master"
      description="Main product groups. Active categories appear in the subcategory, HSN, product and discount forms."
      query={query}
      action={
        canManage
          ? {
              label: "New category",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Product categories ({categories.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={categories.map((category) => ({
              code: category.code,
              name: category.name,
              status: category.status,
              _raw: category,
            }))}
            columns={[
              { key: "code", label: "Category code" },
              { key: "name", label: "Category name" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as MasterStatus} />
                ),
              },
              ...editColumn(canManage, (row) =>
                setEditing(row._raw as ProductCategory),
              ),
            ]}
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <CategoryFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <CategoryFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          category={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function CategoryFormDialog({
  open,
  onOpenChange,
  category,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: ProductCategory | null;
}) {
  const isEdit = Boolean(category);
  const [code, setCode] = useState(category?.code ?? "");
  const [name, setName] = useState(category?.name ?? "");
  const [status, setStatus] = useState<MasterStatus>(
    category?.status ?? "active",
  );
  const save = useSaveProductCategory();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(category ? { id: category.id } : {}),
        code: code.trim().toUpperCase(),
        name: name.trim(),
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "Category updated" : "Category created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${category?.name}` : "New product category"}
      description="The code and the name must each be unique."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Category code" htmlFor="cat-code">
            <input
              id="cat-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <StatusField id="cat-status" value={status} onChange={setStatus} />
        </div>
        <WorkflowField label="Category name" htmlFor="cat-name">
          <input
            id="cat-name"
            className={workflowInputClass}
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </WorkflowField>
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save category" : "Create category"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** Product subcategory master: finer groups under one category. */
export function ProductSubcategoryMasterPage() {
  const query = useProductSubcategories();
  const { categoryMap } = useMasterOptions();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ProductSubcategory | null>(null);
  const subcategories = query.data ?? [];

  return (
    <ModuleScreen
      title="Product subcategory master"
      description="Each subcategory belongs to one category. The product form shows only the subcategories of the chosen category."
      query={query}
      action={
        canManage
          ? {
              label: "New subcategory",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Product subcategories ({subcategories.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={subcategories.map((subcategory) => ({
              category:
                categoryMap.get(subcategory.categoryId)?.name ??
                subcategory.categoryId,
              code: subcategory.code,
              name: subcategory.name,
              status: subcategory.status,
              _raw: subcategory,
            }))}
            columns={[
              { key: "category", label: "Product category" },
              { key: "code", label: "Subcategory code" },
              { key: "name", label: "Subcategory name" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as MasterStatus} />
                ),
              },
              ...editColumn(canManage, (row) =>
                setEditing(row._raw as ProductSubcategory),
              ),
            ]}
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <SubcategoryFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <SubcategoryFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          subcategory={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function SubcategoryFormDialog({
  open,
  onOpenChange,
  subcategory,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subcategory?: ProductSubcategory | null;
}) {
  const isEdit = Boolean(subcategory);
  const { categories } = useMasterOptions();
  const [categoryId, setCategoryId] = useState(
    subcategory?.categoryId ?? categories[0]?.id ?? "",
  );
  const [code, setCode] = useState(subcategory?.code ?? "");
  const [name, setName] = useState(subcategory?.name ?? "");
  const [status, setStatus] = useState<MasterStatus>(
    subcategory?.status ?? "active",
  );
  const save = useSaveProductSubcategory();
  const options = categories.filter(
    (row) => row.status === "active" || row.id === categoryId,
  );

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(subcategory ? { id: subcategory.id } : {}),
        categoryId,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "Subcategory updated" : "Subcategory created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${subcategory?.name}` : "New product subcategory"}
      description="Select the parent category first. Create the category if the list is empty."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <OptionSelect
          id="sub-category"
          label="Product category"
          value={categoryId}
          options={options.map((row) => ({
            id: row.id,
            label: `${row.code} · ${row.name}`,
          }))}
          emptyLabel={
            categories.length === 0
              ? "Create a product category first"
              : "Select a category"
          }
          required
          onChange={setCategoryId}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Subcategory code" htmlFor="sub-code">
            <input
              id="sub-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <StatusField id="sub-status" value={status} onChange={setStatus} />
        </div>
        <WorkflowField label="Subcategory name" htmlFor="sub-name">
          <input
            id="sub-name"
            className={workflowInputClass}
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </WorkflowField>
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save subcategory" : "Create subcategory"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** HSN master: the goods classification and its tax rate. */
export function HsnMasterPage() {
  const query = useHsnCodes();
  const { categoryMap, rateMap } = useMasterOptions();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<HsnCode | null>(null);
  const hsnCodes = query.data ?? [];

  return (
    <ModuleScreen
      title="HSN master"
      description="HSN codes for GST, each linked to a GST rate and, if you want, a product category."
      query={query}
      action={
        canManage
          ? {
              label: "New HSN code",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>HSN codes ({hsnCodes.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={hsnCodes.map((hsnCode) => {
              const rate = rateMap.get(hsnCode.gstRateId);
              return {
                code: hsnCode.code,
                description: hsnCode.description,
                category: hsnCode.categoryId
                  ? (categoryMap.get(hsnCode.categoryId)?.name ??
                    hsnCode.categoryId)
                  : "—",
                rate: rate ? `GST ${rate.percent}%` : hsnCode.gstRateId,
                from: showDate(hsnCode.effectiveFrom),
                to: showDate(hsnCode.effectiveTo),
                status: hsnCode.status,
                _raw: hsnCode,
              };
            })}
            columns={[
              { key: "code", label: "HSN code" },
              { key: "description", label: "HSN description" },
              { key: "category", label: "Product category" },
              { key: "rate", label: "GST rate" },
              { key: "from", label: "Effective from" },
              { key: "to", label: "Effective to" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as MasterStatus} />
                ),
              },
              ...editColumn(canManage, (row) =>
                setEditing(row._raw as HsnCode),
              ),
            ]}
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <HsnFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <HsnFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          hsnCode={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function HsnFormDialog({
  open,
  onOpenChange,
  hsnCode,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hsnCode?: HsnCode | null;
}) {
  const isEdit = Boolean(hsnCode);
  const { categories, rates } = useMasterOptions();
  const [code, setCode] = useState(hsnCode?.code ?? "");
  const [description, setDescription] = useState(hsnCode?.description ?? "");
  const [categoryId, setCategoryId] = useState(hsnCode?.categoryId ?? "");
  const [gstRateId, setGstRateId] = useState(
    hsnCode?.gstRateId ??
      rates.find((row) => row.status === "active")?.id ??
      "",
  );
  const [effectiveFrom, setEffectiveFrom] = useState(
    hsnCode?.effectiveFrom ?? "2026-04-01",
  );
  const [effectiveTo, setEffectiveTo] = useState(hsnCode?.effectiveTo ?? "");
  const [status, setStatus] = useState<MasterStatus>(
    hsnCode?.status ?? "active",
  );
  const save = useSaveHsnCode();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(hsnCode ? { id: hsnCode.id } : {}),
        code: code.trim(),
        description: description.trim(),
        categoryId,
        gstRateId,
        effectiveFrom,
        effectiveTo,
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "HSN code updated" : "HSN code created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit HSN ${hsnCode?.code}` : "New HSN code"}
      description="The HSN code is kept as text, so leading zeroes stay."
      className="max-w-xl"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="HSN code" htmlFor="hsn-code">
            <input
              id="hsn-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <StatusField id="hsn-status" value={status} onChange={setStatus} />
        </div>
        <WorkflowField label="HSN description" htmlFor="hsn-description">
          <textarea
            id="hsn-description"
            className={workflowInputClass}
            rows={2}
            value={description}
            required
            onChange={(event) => setDescription(event.target.value)}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <OptionSelect
            id="hsn-category"
            label="Product category (optional)"
            value={categoryId}
            options={categories
              .filter((row) => row.status === "active" || row.id === categoryId)
              .map((row) => ({ id: row.id, label: row.name }))}
            emptyLabel="No category"
            onChange={setCategoryId}
          />
          <OptionSelect
            id="hsn-rate"
            label="GST rate"
            value={gstRateId}
            options={rates
              .filter((row) => row.status === "active" || row.id === gstRateId)
              .map((row) => ({
                id: row.id,
                label: `${row.code} · ${row.percent}%`,
              }))}
            emptyLabel={
              rates.length === 0
                ? "Create a GST rate first"
                : "Select a GST rate"
            }
            required
            onChange={setGstRateId}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Effective from" htmlFor="hsn-from">
            <input
              id="hsn-from"
              type="date"
              className={workflowInputClass}
              value={effectiveFrom}
              required
              onChange={(event) => setEffectiveFrom(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField
            label="Effective to"
            htmlFor="hsn-to"
            hint="Leave blank for the current mapping."
          >
            <input
              id="hsn-to"
              type="date"
              className={workflowInputClass}
              value={effectiveTo}
              onChange={(event) => setEffectiveTo(event.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save HSN code" : "Create HSN code"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** Product master: details, tile specifications and packaging units. */
/** Discount master: a category discount for a date range. */
export function DiscountMasterPage() {
  const query = useDiscountRecords();
  const { categoryMap } = useMasterOptions();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<DiscountRecord | null>(null);
  const discounts = query.data ?? [];

  return (
    <ModuleScreen
      title="Discount master"
      description="A discount percentage for one category, from a start date to an end date."
      query={query}
      action={
        canManage
          ? {
              label: "New discount",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Discounts ({discounts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={discounts.map((discount) => ({
              code: discount.code,
              name: discount.name,
              category:
                categoryMap.get(discount.categoryId)?.name ??
                discount.categoryId,
              percent: `${discount.percent}%`,
              from: showDate(discount.fromDate),
              to: showDate(discount.toDate),
              status: discount.status,
              _raw: discount,
            }))}
            columns={[
              { key: "code", label: "Discount code" },
              { key: "name", label: "Discount name" },
              { key: "category", label: "Product category" },
              { key: "percent", label: "Discount (%)" },
              { key: "from", label: "From date" },
              { key: "to", label: "To date" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as MasterStatus} />
                ),
              },
              ...editColumn(canManage, (row) =>
                setEditing(row._raw as DiscountRecord),
              ),
            ]}
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <DiscountFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <DiscountFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          discount={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function DiscountFormDialog({
  open,
  onOpenChange,
  discount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  discount?: DiscountRecord | null;
}) {
  const isEdit = Boolean(discount);
  const { categories } = useMasterOptions();
  const [code, setCode] = useState(discount?.code ?? "");
  const [name, setName] = useState(discount?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    discount?.categoryId ?? categories[0]?.id ?? "",
  );
  const [percent, setPercent] = useState(String(discount?.percent ?? ""));
  const [fromDate, setFromDate] = useState(discount?.fromDate ?? "");
  const [toDate, setToDate] = useState(discount?.toDate ?? "");
  const [status, setStatus] = useState<MasterStatus>(
    discount?.status ?? "active",
  );
  const save = useSaveDiscountRecord();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(discount ? { id: discount.id } : {}),
        code: code.trim().toUpperCase(),
        name: name.trim(),
        categoryId,
        percent: Number(percent),
        fromDate,
        toDate,
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "Discount updated" : "Discount created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${discount?.code}` : "New discount"}
      description="Only one active discount can cover a category on the same date."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Discount code" htmlFor="disc-code">
            <input
              id="disc-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <StatusField id="disc-status" value={status} onChange={setStatus} />
        </div>
        <WorkflowField label="Discount name" htmlFor="disc-name">
          <input
            id="disc-name"
            className={workflowInputClass}
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <OptionSelect
            id="disc-category"
            label="Product category"
            value={categoryId}
            options={categories
              .filter((row) => row.status === "active" || row.id === categoryId)
              .map((row) => ({ id: row.id, label: row.name }))}
            emptyLabel={
              categories.length === 0
                ? "Create a product category first"
                : "Select a category"
            }
            required
            onChange={setCategoryId}
          />
          <WorkflowField label="Discount (%)" htmlFor="disc-percent">
            <input
              id="disc-percent"
              type="number"
              min={0.01}
              max={100}
              step="0.01"
              className={workflowInputClass}
              value={percent}
              required
              onChange={(event) => setPercent(event.target.value)}
            />
          </WorkflowField>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="From date" htmlFor="disc-from">
            <input
              id="disc-from"
              type="date"
              className={workflowInputClass}
              value={fromDate}
              required
              onChange={(event) => setFromDate(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="To date" htmlFor="disc-to">
            <input
              id="disc-to"
              type="date"
              className={workflowInputClass}
              value={toDate}
              min={fromDate}
              required
              onChange={(event) => setToDate(event.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save discount" : "Create discount"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

const specKindLabel = (kind: TileSpecKind) =>
  tileSpecKinds.find((item) => item.kind === kind)?.label ?? kind;

/** Product tile specification master: the tile values the product selects. */
export function TileSpecMasterPage() {
  const query = useTileSpecs();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<TileSpec | null>(null);
  const specs = query.data ?? [];

  return (
    <ModuleScreen
      title="Product tile specification master"
      description="Tile material, size, finish, design and the other tile values. The product form selects from these lists."
      query={query}
      action={
        canManage
          ? {
              label: "New tile value",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Tile values ({specs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={specs.map((spec) => ({
              kind: specKindLabel(spec.kind),
              value: spec.value,
              status: spec.status,
              _raw: spec,
            }))}
            columns={[
              { key: "kind", label: "Tile field" },
              { key: "value", label: "Value" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as MasterStatus} />
                ),
              },
              ...editColumn(canManage, (row) =>
                setEditing(row._raw as TileSpec),
              ),
            ]}
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <TileSpecFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <TileSpecFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          spec={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function TileSpecFormDialog({
  open,
  onOpenChange,
  spec,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spec?: TileSpec | null;
}) {
  const isEdit = Boolean(spec);
  const [kind, setKind] = useState<TileSpecKind>(
    spec?.kind ?? tileSpecKinds[0]!.kind,
  );
  const [value, setValue] = useState(spec?.value ?? "");
  const [status, setStatus] = useState<MasterStatus>(spec?.status ?? "active");
  const save = useSaveTileSpec();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(spec ? { id: spec.id } : {}),
        kind,
        value: value.trim(),
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "Tile value updated" : "Tile value created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "Edit tile value" : "New tile value"}
      description="Each value belongs to one tile field, so the product form lists it there."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <WorkflowField label="Tile field" htmlFor="spec-kind">
          <select
            id="spec-kind"
            className={workflowSelectClass}
            value={kind}
            required
            onChange={(event) => setKind(event.target.value as TileSpecKind)}
          >
            {tileSpecKinds.map((item) => (
              <option key={item.kind} value={item.kind}>
                {item.label}
              </option>
            ))}
          </select>
        </WorkflowField>
        <WorkflowField label="Value" htmlFor="spec-value">
          <input
            id="spec-value"
            className={workflowInputClass}
            value={value}
            required
            onChange={(event) => setValue(event.target.value)}
          />
        </WorkflowField>
        <StatusField id="spec-status" value={status} onChange={setStatus} />
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save tile value" : "Create tile value"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

const uomKindLabel = (kind: UomKind) =>
  kind === "packaging" ? "Packaging type" : "Unit of measurement";

/** UOM master: the units and packaging types the product form selects. */
export function UomMasterPage() {
  const query = useUoms();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<UomRecord | null>(null);
  const uoms = query.data ?? [];

  return (
    <ModuleScreen
      title="UOM master"
      description="Base, purchase and sales units, plus the packaging types. The product form selects these records."
      query={query}
      action={
        canManage
          ? {
              label: "New UOM",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Units and packaging ({uoms.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={uoms.map((uom) => ({
              kind: uomKindLabel(uom.kind),
              code: uom.code,
              name: uom.name,
              meaning: uom.meaning,
              status: uom.status,
              _raw: uom,
            }))}
            columns={[
              { key: "kind", label: "Kind" },
              { key: "code", label: "Code" },
              { key: "name", label: "Name" },
              { key: "meaning", label: "Meaning / typical use" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as MasterStatus} />
                ),
              },
              ...editColumn(canManage, (row) =>
                setEditing(row._raw as UomRecord),
              ),
            ]}
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <UomFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <UomFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          uom={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function UomFormDialog({
  open,
  onOpenChange,
  uom,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  uom?: UomRecord | null;
}) {
  const isEdit = Boolean(uom);
  const [kind, setKind] = useState<UomKind>(uom?.kind ?? "unit");
  const [code, setCode] = useState(uom?.code ?? "");
  const [name, setName] = useState(uom?.name ?? "");
  const [meaning, setMeaning] = useState(uom?.meaning ?? "");
  const [status, setStatus] = useState<MasterStatus>(uom?.status ?? "active");
  const save = useSaveUom();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(uom ? { id: uom.id } : {}),
        kind,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        meaning: meaning.trim(),
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "UOM updated" : "UOM created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${uom?.code}` : "New UOM"}
      description="A unit measures quantity. A packaging type describes the pack."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <WorkflowField label="Kind" htmlFor="uom-kind">
          <select
            id="uom-kind"
            className={workflowSelectClass}
            value={kind}
            required
            onChange={(event) => setKind(event.target.value as UomKind)}
          >
            <option value="unit">Unit of measurement</option>
            <option value="packaging">Packaging type</option>
          </select>
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Code" htmlFor="uom-code">
            <input
              id="uom-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Name" htmlFor="uom-name">
            <input
              id="uom-name"
              className={workflowInputClass}
              value={name}
              required
              onChange={(event) => setName(event.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowField label="Meaning / typical use" htmlFor="uom-meaning">
          <input
            id="uom-meaning"
            className={workflowInputClass}
            value={meaning}
            onChange={(event) => setMeaning(event.target.value)}
          />
        </WorkflowField>
        <StatusField id="uom-status" value={status} onChange={setStatus} />
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save UOM" : "Create UOM"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** Product master: the product details from requirement 5.1. */
export function ProductMasterPage() {
  const query = useProductRecords();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const products = query.data ?? [];
  const { categories, subcategories, hsnCodes, rateMap } = useMasterOptions();
  const nameOf = (
    rows: { id: string; name?: string; code?: string }[],
    id: string,
  ) => {
    const row = rows.find((item) => item.id === id);
    return row ? (row.name ?? row.code ?? id) : "—";
  };

  return (
    <ModuleScreen
      title="Product master"
      description="Each sellable product with its code, category, subcategory and HSN code. Tile and packing values come from the masters."
      query={query}
      action={
        canManage
          ? {
              label: "New product",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Products ({products.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={products.map((product) => ({
              code: product.code,
              name: product.name,
              category: nameOf(categories, product.categoryId),
              subcategory: nameOf(subcategories, product.subcategoryId),
              hsn: nameOf(hsnCodes, product.hsnId),
              gst: `${
                rateMap.get(
                  hsnCodes.find((row) => row.id === product.hsnId)?.gstRateId ??
                    "",
                )?.percent ?? "—"
              }%`,
              brand: product.brand || "—",
              type: product.productType || "—",
              status: product.status,
              _raw: product,
            }))}
            columns={[
              { key: "code", label: "Product code / SKU" },
              { key: "name", label: "Product name" },
              { key: "category", label: "Product category" },
              { key: "subcategory", label: "Product subcategory" },
              { key: "hsn", label: "HSN code" },
              { key: "gst", label: "GST rate" },
              { key: "brand", label: "Brand" },
              { key: "type", label: "Product type" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as MasterStatus} />
                ),
              },
              ...editColumn(canManage, (row) =>
                setEditing(row._raw as ProductRecord),
              ),
            ]}
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <ProductRecordFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
        />
      ) : null}
      {editing ? (
        <ProductRecordFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          product={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function ProductRecordFormDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: ProductRecord | null;
}) {
  const isEdit = Boolean(product);
  const { categories, subcategories, hsnCodes, rateMap } = useMasterOptions();
  const [code, setCode] = useState(product?.code ?? "");
  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? "",
  );
  const [subcategoryId, setSubcategoryId] = useState(
    product?.subcategoryId ?? "",
  );
  const [hsnId, setHsnId] = useState(product?.hsnId ?? "");
  const [brand, setBrand] = useState(product?.brand ?? "TP Tiles");
  const [productType, setProductType] = useState(
    product?.productType ?? "Finished Goods",
  );
  const [description, setDescription] = useState(product?.description ?? "");
  const [barcode, setBarcode] = useState(product?.barcode ?? "");
  const [status, setStatus] = useState<MasterStatus>(
    product?.status ?? "active",
  );
  const save = useSaveProductRecord();

  const subcategoryOptions = subcategories.filter(
    (row) => row.categoryId === categoryId,
  );
  const hsn = hsnCodes.find((row) => row.id === hsnId);
  const gst = hsn ? rateMap.get(hsn.gstRateId) : undefined;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(product ? { id: product.id } : {}),
        code: code.trim().toUpperCase(),
        name: name.trim(),
        categoryId,
        subcategoryId,
        hsnId,
        brand: brand.trim(),
        productType: productType.trim(),
        description: description.trim(),
        barcode: barcode.trim(),
        status,
        tileMaterial: product?.tileMaterial ?? "",
        tileSize: product?.tileSize ?? "",
        tileLength: product?.tileLength ?? "",
        tileWidth: product?.tileWidth ?? "",
        tileThickness: product?.tileThickness ?? "",
        surfaceFinish: product?.surfaceFinish ?? "",
        design: product?.design ?? "",
        colour: product?.colour ?? "",
        shape: product?.shape ?? "",
        grade: product?.grade ?? "",
        usage: product?.usage ?? "",
        edgeType: product?.edgeType ?? "",
        baseUnit: product?.baseUnit ?? "PCS",
        purchaseUnit: product?.purchaseUnit ?? "BOX",
        salesUnit: product?.salesUnit ?? "BOX",
        conversionFactor: product?.conversionFactor ?? 0,
        piecesPerBox: product?.piecesPerBox ?? 0,
        sqftPerBox: product?.sqftPerBox ?? 0,
        sqmPerBox: product?.sqmPerBox ?? 0,
        boxesPerPallet: product?.boxesPerPallet ?? 0,
        grossWeight: product?.grossWeight ?? 0,
        netWeight: product?.netWeight ?? 0,
        packagingType: product?.packagingType ?? "",
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "Product updated" : "Product created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${product?.code}` : "New product"}
      description="Records from requirement 5.1. The product form on the Products list sets the tile and packing values."
      className="max-w-2xl"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Product code / SKU" htmlFor="prod-code">
            <input
              id="prod-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Product name" htmlFor="prod-name">
            <input
              id="prod-name"
              className={workflowInputClass}
              value={name}
              required
              onChange={(event) => setName(event.target.value)}
            />
          </WorkflowField>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <OptionSelect
            id="prod-category"
            label="Product category"
            value={categoryId}
            options={categories
              .filter((row) => row.status === "active" || row.id === categoryId)
              .map((row) => ({ id: row.id, label: row.name }))}
            emptyLabel={
              categories.length === 0
                ? "Create a product category first"
                : "Select a category"
            }
            required
            onChange={(value) => {
              setCategoryId(value);
              setSubcategoryId("");
            }}
          />
          <OptionSelect
            id="prod-subcategory"
            label="Product subcategory"
            value={subcategoryId}
            options={subcategoryOptions
              .filter(
                (row) => row.status === "active" || row.id === subcategoryId,
              )
              .map((row) => ({ id: row.id, label: row.name }))}
            emptyLabel={
              subcategoryOptions.length === 0
                ? "Create a subcategory for this category first"
                : "Select a subcategory"
            }
            required
            onChange={setSubcategoryId}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <OptionSelect
            id="prod-hsn"
            label="HSN code"
            value={hsnId}
            options={hsnCodes
              .filter((row) => row.status === "active" || row.id === hsnId)
              .map((row) => ({
                id: row.id,
                label: `${row.code} — ${row.description}`,
              }))}
            emptyLabel={
              hsnCodes.length === 0
                ? "Create an HSN code first"
                : "Select an HSN code"
            }
            required
            onChange={setHsnId}
          />
          <WorkflowField
            label="GST rate"
            htmlFor="prod-gst"
            hint="Comes from the HSN code."
          >
            <input
              id="prod-gst"
              className={workflowInputClass}
              value={
                gst ? `${gst.percent}% (${gst.code})` : "Select an HSN code"
              }
              readOnly
            />
          </WorkflowField>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Brand" htmlFor="prod-brand">
            <input
              id="prod-brand"
              className={workflowInputClass}
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Product type" htmlFor="prod-type">
            <input
              id="prod-type"
              className={workflowInputClass}
              value={productType}
              onChange={(event) => setProductType(event.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowField label="Description" htmlFor="prod-description">
          <input
            id="prod-description"
            className={workflowInputClass}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Barcode" htmlFor="prod-barcode">
            <input
              id="prod-barcode"
              className={workflowInputClass}
              value={barcode}
              onChange={(event) => setBarcode(event.target.value)}
            />
          </WorkflowField>
          <StatusField id="prod-status" value={status} onChange={setStatus} />
        </div>
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save product" : "Create product"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}
