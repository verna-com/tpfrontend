"use client";

import {
  Button,
  Card,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import type { ProductCounts } from "@/features/products/list/product-rows";
import type { ProductListFilters } from "@/features/products/list/use-product-list-filters";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";

type Option = { id: string; name: string };
export type ProductView = "list" | "grid";

const statusTabs = ["all", "active", "draft", "discontinued"] as const;
const trackingOptions: Option[] = [
  { id: "batch", name: messages.productMaster.batch },
  { id: "serial", name: messages.productMaster.serial },
];
const missingDataOptions: Option[] = [
  { id: "missing", name: messages.productMaster.missingDataWarning },
];

export function ProductStatusTabs({
  filters,
  counts,
}: {
  filters: ProductListFilters;
  counts: ProductCounts;
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="tablist"
      aria-label={messages.productMaster.title}
    >
      {statusTabs.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={filters.status === item}
          onClick={() => filters.setStatus(item)}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${filters.status === item ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`}
        >
          {messages.productMaster[item]}{" "}
          <span className="bg-muted/80 text-foreground ml-1 rounded-full px-1.5 py-0.5 text-xs">
            {counts[item]}
          </span>
        </button>
      ))}
    </div>
  );
}

export function DivisionChips({
  filters,
  divisions,
}: {
  filters: ProductListFilters;
  divisions: Option[];
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-2"
      aria-label={messages.productMaster.division}
    >
      {divisions.map((division) => (
        <button
          key={division.id}
          type="button"
          onClick={() => filters.toggleDivision(division.id)}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${filters.divisionId === division.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
        >
          {division.name}
        </button>
      ))}
    </div>
  );
}

/** A labelled select whose first option clears the filter. */
function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
}) {
  return (
    <label className="space-y-1 text-xs font-medium">
      <span>{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{messages.productMaster.all}</SelectItem>
          {options.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export function ProductFilterBar({
  filters,
  categories,
  brands,
  priceLists,
  view,
  onViewChange,
}: {
  filters: ProductListFilters;
  categories: Option[];
  brands: Option[];
  priceLists: Option[];
  view: ProductView;
  onViewChange: (view: ProductView) => void;
}) {
  return (
    <Card className="p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <FilterSelect
          label={messages.productMaster.category}
          value={filters.categoryId}
          onChange={filters.setCategoryId}
          options={categories}
        />
        <FilterSelect
          label={messages.productMaster.brand}
          value={filters.brandId}
          onChange={filters.setBrandId}
          options={brands}
        />
        <FilterSelect
          label={messages.productMaster.tracking}
          value={filters.tracking}
          onChange={filters.setTracking}
          options={trackingOptions}
        />
        <FilterSelect
          label={messages.productMaster.priceList}
          value={filters.priceListId}
          onChange={filters.setPriceListId}
          options={priceLists}
        />
        <FilterSelect
          label={messages.productMaster.missingData}
          value={filters.missingData}
          onChange={filters.setMissingData}
          options={missingDataOptions}
        />
        <div className="flex items-end gap-2">
          <Button
            variant={view === "list" ? "secondary" : "outline"}
            size="icon"
            aria-label={messages.productMaster.listView}
            onClick={() => onViewChange("list")}
          >
            <icons.ListTree className="size-4" aria-hidden="true" />
          </Button>
          <Button
            variant={view === "grid" ? "secondary" : "outline"}
            size="icon"
            aria-label={messages.productMaster.gridView}
            onClick={() => onViewChange("grid")}
          >
            <icons.LayoutGrid className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
