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
  useProductRecords,
  useProductSubcategories,
  useSaveDiscountRecord,
  useSaveGstRate,
  useSaveHsnCode,
  useSaveProductCategory,
  useSaveProductRecord,
  useSaveProductSubcategory,
} from "@/hooks/use-product-tax-master";
import type {
  DiscountRecord,
  GstRate,
  HsnCode,
  MasterStatus,
  ProductCategory,
  ProductRecord,
  ProductSubcategory,
} from "@/types/product-tax-master";

const statusOptions: MasterStatus[] = ["active", "inactive"];

const tileMaterials = ["Ceramic", "Vitrified", "Porcelain"];
const surfaceFinishes = ["Glossy", "Matte", "Satin", "Textured"];
const designs = ["Marble", "Wooden", "Stone"];
const colours = ["White", "Grey", "Brown", "Beige"];
const shapes = ["Square", "Rectangle"];
const grades = ["Grade A", "Grade B"];
const usages = ["Floor", "Wall", "Outdoor"];
const edgeTypes = ["Rectified", "Non-Rectified"];
const productTypes = ["Finished Goods", "Raw Material", "Service"];
const units = ["PCS", "BOX", "SQFT", "SQM", "PALLET", "KG"];
const packagingTypes = ["Carton Box", "Pallet", "Bag", "Loose"];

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
export function ProductMasterPage() {
  const query = useProductRecords();
  const { categoryMap, subcategoryMap, hsnMap, rateMap } = useMasterOptions();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const products = query.data ?? [];

  return (
    <ModuleScreen
      title="Product master"
      description="Products select their category, subcategory and HSN code from the masters."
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
            rows={products.map((product) => {
              const hsn = hsnMap.get(product.hsnId);
              const rate = hsn ? rateMap.get(hsn.gstRateId) : undefined;
              return {
                code: product.code,
                name: product.name,
                category:
                  categoryMap.get(product.categoryId)?.name ??
                  product.categoryId,
                subcategory:
                  subcategoryMap.get(product.subcategoryId)?.name ??
                  product.subcategoryId,
                hsn: hsn?.code ?? product.hsnId,
                gst: rate ? `${rate.percent}%` : "—",
                brand: product.brand || "—",
                status: product.status,
                _raw: product,
              };
            })}
            columns={[
              { key: "code", label: "Product code / SKU" },
              { key: "name", label: "Product name" },
              { key: "category", label: "Category" },
              { key: "subcategory", label: "Subcategory" },
              { key: "hsn", label: "HSN code" },
              { key: "gst", label: "GST rate" },
              { key: "brand", label: "Brand" },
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
        <ProductFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <ProductFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          product={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

const blankProduct = {
  code: "",
  name: "",
  categoryId: "",
  subcategoryId: "",
  hsnId: "",
  brand: "",
  productType: "Finished Goods",
  description: "",
  barcode: "",
  status: "active" as MasterStatus,
  tileMaterial: "Vitrified",
  tileSize: "",
  tileLength: "",
  tileWidth: "",
  tileThickness: "",
  surfaceFinish: "Glossy",
  design: "Marble",
  colour: "White",
  shape: "Square",
  grade: "Grade A",
  usage: "Floor",
  edgeType: "Rectified",
  baseUnit: "PCS",
  purchaseUnit: "BOX",
  salesUnit: "BOX",
  conversionFactor: 4,
  piecesPerBox: 4,
  sqftPerBox: 15.5,
  sqmPerBox: 1.44,
  boxesPerPallet: 40,
  grossWeight: 28,
  netWeight: 27,
  packagingType: "Carton Box",
};

function ProductFormDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: ProductRecord | null;
}) {
  const isEdit = Boolean(product);
  const { categories, subcategories, hsnCodes, rates } = useMasterOptions();
  const [form, setForm] = useState({
    ...blankProduct,
    ...(product ?? {}),
  });
  const save = useSaveProductRecord();
  const set = <K extends keyof typeof form>(
    field: K,
    value: (typeof form)[K],
  ) => setForm((current) => ({ ...current, [field]: value }));

  // Only the subcategories of the chosen category, as the requirement says.
  const subcategoryOptions = subcategories.filter(
    (row) => row.categoryId === form.categoryId,
  );
  const subcategoryId = subcategoryOptions.some(
    (row) => row.id === form.subcategoryId,
  )
    ? form.subcategoryId
    : "";
  const hsnCode = hsnCodes.find((row) => row.id === form.hsnId);
  const rate = hsnCode
    ? rates.find((row) => row.id === hsnCode.gstRateId)
    : undefined;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(product ? { id: product.id } : {}),
        ...form,
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        subcategoryId,
        brand: form.brand.trim(),
        description: form.description.trim(),
        barcode: form.barcode.trim(),
        tileSize: form.tileSize.trim(),
        tileLength: form.tileLength.trim(),
        tileWidth: form.tileWidth.trim(),
        tileThickness: form.tileThickness.trim(),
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
      title={isEdit ? `Edit ${product?.name}` : "New product"}
      description="Select the category first. The subcategory list follows the category, and the HSN code shows its GST rate."
      className="max-w-3xl"
    >
      <form className="space-y-5" onSubmit={submit}>
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Product details</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <WorkflowField label="Product code / SKU" htmlFor="pr-code">
              <input
                id="pr-code"
                className={workflowInputClass}
                value={form.code}
                required
                onChange={(event) => set("code", event.target.value)}
              />
            </WorkflowField>
            <WorkflowField label="Product name" htmlFor="pr-name">
              <input
                id="pr-name"
                className={workflowInputClass}
                value={form.name}
                required
                onChange={(event) => set("name", event.target.value)}
              />
            </WorkflowField>
            <WorkflowField label="Product category" htmlFor="pr-category">
              <select
                id="pr-category"
                className={workflowSelectClass}
                value={form.categoryId}
                required
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    categoryId: event.target.value,
                    subcategoryId: "",
                  }))
                }
              >
                <option value="">
                  {categories.length === 0
                    ? "Create a product category first"
                    : "Select a category"}
                </option>
                {categories
                  .filter(
                    (row) =>
                      row.status === "active" || row.id === form.categoryId,
                  )
                  .map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Product subcategory" htmlFor="pr-subcategory">
              <select
                id="pr-subcategory"
                className={workflowSelectClass}
                value={subcategoryId}
                required
                disabled={!form.categoryId}
                onChange={(event) => set("subcategoryId", event.target.value)}
              >
                <option value="">
                  {form.categoryId
                    ? "Select a subcategory"
                    : "Select a category first"}
                </option>
                {subcategoryOptions
                  .filter(
                    (row) =>
                      row.status === "active" || row.id === subcategoryId,
                  )
                  .map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
              </select>
            </WorkflowField>
            <WorkflowField
              label="HSN code"
              htmlFor="pr-hsn"
              hint={
                rate
                  ? `GST rate from HSN master: ${rate.percent}%`
                  : "The linked GST rate appears here."
              }
            >
              <select
                id="pr-hsn"
                className={workflowSelectClass}
                value={form.hsnId}
                required
                onChange={(event) => set("hsnId", event.target.value)}
              >
                <option value="">
                  {hsnCodes.length === 0
                    ? "Create an HSN code first"
                    : "Select an HSN code"}
                </option>
                {hsnCodes
                  .filter(
                    (row) => row.status === "active" || row.id === form.hsnId,
                  )
                  .map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.code} · {row.description}
                    </option>
                  ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Brand" htmlFor="pr-brand">
              <input
                id="pr-brand"
                className={workflowInputClass}
                value={form.brand}
                onChange={(event) => set("brand", event.target.value)}
              />
            </WorkflowField>
            <WorkflowField label="Product type" htmlFor="pr-type">
              <select
                id="pr-type"
                className={workflowSelectClass}
                value={form.productType}
                onChange={(event) => set("productType", event.target.value)}
              >
                {productTypes.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Barcode" htmlFor="pr-barcode">
              <input
                id="pr-barcode"
                className={workflowInputClass}
                value={form.barcode}
                onChange={(event) => set("barcode", event.target.value)}
              />
            </WorkflowField>
          </div>
          <WorkflowField label="Description" htmlFor="pr-description">
            <textarea
              id="pr-description"
              className={workflowInputClass}
              rows={2}
              value={form.description}
              onChange={(event) => set("description", event.target.value)}
            />
          </WorkflowField>
          <StatusField
            id="pr-status"
            value={form.status}
            onChange={(value) => set("status", value)}
          />
        </section>

        <section className="space-y-3 border-t pt-4">
          <h3 className="text-sm font-semibold">Tile specifications</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <WorkflowField label="Tile material" htmlFor="pr-material">
              <select
                id="pr-material"
                className={workflowSelectClass}
                value={form.tileMaterial}
                onChange={(event) => set("tileMaterial", event.target.value)}
              >
                {tileMaterials.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Tile size" htmlFor="pr-size">
              <input
                id="pr-size"
                className={workflowInputClass}
                placeholder="600 × 600 mm"
                value={form.tileSize}
                onChange={(event) => set("tileSize", event.target.value)}
              />
            </WorkflowField>
            <WorkflowField label="Thickness" htmlFor="pr-thickness">
              <input
                id="pr-thickness"
                className={workflowInputClass}
                placeholder="9 mm"
                value={form.tileThickness}
                onChange={(event) => set("tileThickness", event.target.value)}
              />
            </WorkflowField>
            <WorkflowField label="Length" htmlFor="pr-length">
              <input
                id="pr-length"
                className={workflowInputClass}
                placeholder="600 mm"
                value={form.tileLength}
                onChange={(event) => set("tileLength", event.target.value)}
              />
            </WorkflowField>
            <WorkflowField label="Width" htmlFor="pr-width">
              <input
                id="pr-width"
                className={workflowInputClass}
                placeholder="600 mm"
                value={form.tileWidth}
                onChange={(event) => set("tileWidth", event.target.value)}
              />
            </WorkflowField>
            <WorkflowField label="Surface finish" htmlFor="pr-finish">
              <select
                id="pr-finish"
                className={workflowSelectClass}
                value={form.surfaceFinish}
                onChange={(event) => set("surfaceFinish", event.target.value)}
              >
                {surfaceFinishes.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Tile design" htmlFor="pr-design">
              <select
                id="pr-design"
                className={workflowSelectClass}
                value={form.design}
                onChange={(event) => set("design", event.target.value)}
              >
                {designs.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Colour" htmlFor="pr-colour">
              <select
                id="pr-colour"
                className={workflowSelectClass}
                value={form.colour}
                onChange={(event) => set("colour", event.target.value)}
              >
                {colours.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Shape" htmlFor="pr-shape">
              <select
                id="pr-shape"
                className={workflowSelectClass}
                value={form.shape}
                onChange={(event) => set("shape", event.target.value)}
              >
                {shapes.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Grade" htmlFor="pr-grade">
              <select
                id="pr-grade"
                className={workflowSelectClass}
                value={form.grade}
                onChange={(event) => set("grade", event.target.value)}
              >
                {grades.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Usage" htmlFor="pr-usage">
              <select
                id="pr-usage"
                className={workflowSelectClass}
                value={form.usage}
                onChange={(event) => set("usage", event.target.value)}
              >
                {usages.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Edge type" htmlFor="pr-edge">
              <select
                id="pr-edge"
                className={workflowSelectClass}
                value={form.edgeType}
                onChange={(event) => set("edgeType", event.target.value)}
              >
                {edgeTypes.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
          </div>
        </section>

        <section className="space-y-3 border-t pt-4">
          <h3 className="text-sm font-semibold">Units & packaging</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <WorkflowField label="Base unit" htmlFor="pr-base">
              <select
                id="pr-base"
                className={workflowSelectClass}
                value={form.baseUnit}
                onChange={(event) => set("baseUnit", event.target.value)}
              >
                {units.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Purchase unit" htmlFor="pr-purchase">
              <select
                id="pr-purchase"
                className={workflowSelectClass}
                value={form.purchaseUnit}
                onChange={(event) => set("purchaseUnit", event.target.value)}
              >
                {units.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Sales unit" htmlFor="pr-sales">
              <select
                id="pr-sales"
                className={workflowSelectClass}
                value={form.salesUnit}
                onChange={(event) => set("salesUnit", event.target.value)}
              >
                {units.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Conversion factor" htmlFor="pr-factor">
              <input
                id="pr-factor"
                type="number"
                min={0}
                step="0.01"
                className={workflowInputClass}
                value={form.conversionFactor}
                onChange={(event) =>
                  set("conversionFactor", Number(event.target.value))
                }
              />
            </WorkflowField>
            <WorkflowField label="Pieces per box" htmlFor="pr-pieces">
              <input
                id="pr-pieces"
                type="number"
                min={0}
                className={workflowInputClass}
                value={form.piecesPerBox}
                onChange={(event) =>
                  set("piecesPerBox", Number(event.target.value))
                }
              />
            </WorkflowField>
            <WorkflowField label="SQFT per box" htmlFor="pr-sqft">
              <input
                id="pr-sqft"
                type="number"
                min={0}
                step="0.01"
                className={workflowInputClass}
                value={form.sqftPerBox}
                onChange={(event) =>
                  set("sqftPerBox", Number(event.target.value))
                }
              />
            </WorkflowField>
            <WorkflowField label="SQM per box" htmlFor="pr-sqm">
              <input
                id="pr-sqm"
                type="number"
                min={0}
                step="0.01"
                className={workflowInputClass}
                value={form.sqmPerBox}
                onChange={(event) =>
                  set("sqmPerBox", Number(event.target.value))
                }
              />
            </WorkflowField>
            <WorkflowField label="Boxes per pallet" htmlFor="pr-pallet">
              <input
                id="pr-pallet"
                type="number"
                min={0}
                className={workflowInputClass}
                value={form.boxesPerPallet}
                onChange={(event) =>
                  set("boxesPerPallet", Number(event.target.value))
                }
              />
            </WorkflowField>
            <WorkflowField label="Packaging type" htmlFor="pr-packaging">
              <select
                id="pr-packaging"
                className={workflowSelectClass}
                value={form.packagingType}
                onChange={(event) => set("packagingType", event.target.value)}
              >
                {packagingTypes.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Gross weight (KG)" htmlFor="pr-gross">
              <input
                id="pr-gross"
                type="number"
                min={0}
                step="0.01"
                className={workflowInputClass}
                value={form.grossWeight}
                onChange={(event) =>
                  set("grossWeight", Number(event.target.value))
                }
              />
            </WorkflowField>
            <WorkflowField label="Net weight (KG)" htmlFor="pr-net">
              <input
                id="pr-net"
                type="number"
                min={0}
                step="0.01"
                className={workflowInputClass}
                value={form.netWeight}
                onChange={(event) =>
                  set("netWeight", Number(event.target.value))
                }
              />
            </WorkflowField>
          </div>
        </section>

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
