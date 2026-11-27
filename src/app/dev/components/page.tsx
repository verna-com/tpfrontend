"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import {
  DateRangePicker,
  type DateRangeValue,
} from "@/components/shared/date-range-picker";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { FormField } from "@/components/shared/form-field";
import { MoneyInput, QuantityInput } from "@/components/shared/number-inputs";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge, type StatusName } from "@/components/shared/status-badge";
import { usePermission } from "@/components/shared/can";
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Input,
  Label,
  Progress,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/primitives";
import { formatINR, formatQty } from "@/lib/formatters";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { useLocaleSettings } from "@/hooks/use-locale-settings";
import { getEffectiveRole } from "@/lib/permissions";
import { companySchema } from "@/types/schemas";
import type { DemoProduct } from "@/types/domain";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useComponentShowcaseProducts } from "@/hooks/use-erp-queries";
import {
  useBranch,
  useCompany,
  useEffectiveDemoUser,
} from "@/hooks/use-org-context";

export default function ComponentsPage() {
  const localeSettings = useLocaleSettings();
  const canViewCost = usePermission("products:viewCost");
  const { company: activeCompany, accessibleCompanies, group } = useCompany();
  const { branch: activeBranch, accessibleBranches } = useBranch();
  const { user } = useEffectiveDemoUser();
  const role = getEffectiveRole(user);
  const sampleCompany = activeCompany ?? accessibleCompanies[0];
  const sampleBranch = activeBranch ?? accessibleBranches[0];
  // Paise (₹18,500).
  const [amount, setAmount] = useState(1850000);
  const [quantity, setQuantity] = useState(24);
  const [unit, setUnit] = useState("pcs");
  const [checked, setChecked] = useState(true);
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    from: "",
    to: "",
  });
  const [expanded, setExpanded] = useState(true);
  const productQuery = useComponentShowcaseProducts();
  const rows = productQuery.data?.rows ?? [];
  const form = useForm<CompanyValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: sampleCompany?.name ?? group.name,
      legalName: sampleCompany?.legalName ?? group.name,
      gstin: sampleCompany?.gstin ?? "",
      address: sampleBranch?.address ?? "Kerala, India",
      invoicePrefix: sampleCompany?.invoicePrefix ?? "HHYS",
    },
  });
  const columns = useMemo<ColumnDef<DemoProduct>[]>(() => {
    const base: ColumnDef<DemoProduct>[] = [
      {
        accessorKey: "sku",
        header: messages.showcase.sku,
        enableColumnFilter: true,
      },
      {
        accessorKey: "name",
        header: messages.showcase.product,
        enableColumnFilter: true,
      },
      {
        accessorKey: "brand",
        header: messages.showcase.brand,
        enableColumnFilter: true,
      },
      {
        accessorKey: "quantity",
        header: messages.showcase.onHand,
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatQty(
              row.original.quantity,
              row.original.unit,
              localeSettings,
            )}
          </span>
        ),
      },
      {
        accessorKey: "sellingPrice",
        header: messages.showcase.sellingPrice,
        meta: { money: true },
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatINR(row.original.sellingPrice, false, localeSettings)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: messages.showcase.status,
        enableColumnFilter: true,
        cell: ({ row }) => (
          <StatusBadge
            status={
              row.original.status === "Low stock"
                ? "pending"
                : row.original.status === "Inactive"
                  ? "cancelled"
                  : "approved"
            }
          />
        ),
      },
    ];
    if (canViewCost)
      base.splice(5, 0, {
        accessorKey: "costPrice",
        header: messages.showcase.costPrice,
        meta: { money: true },
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatINR(row.original.costPrice, false, localeSettings)}
          </span>
        ),
      });
    return base;
  }, [canViewCost, localeSettings]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={messages.showcase.title}
        description={messages.showcase.description}
        actions={<Badge variant="info">{messages.showcase.rowCount}</Badge>}
      />

      <section
        aria-label={messages.showcase.statSamples}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label={messages.dashboard.todaySales}
          value={formatINR(184250000, true, localeSettings)}
          delta="12.8%"
          detail={messages.dashboard.versusLastWeek}
          icon="ArrowUpRight"
          featured
        />
        <StatCard
          label={messages.dashboard.receivables}
          value={formatINR(96840000, true, localeSettings)}
          delta="6.2%"
          detail={messages.dashboard.versusLastWeek}
          icon="Wallet"
        />
        <StatCard
          label={messages.dashboard.payables}
          value={formatINR(64280000, true, localeSettings)}
          delta="3.4%"
          detail={messages.dashboard.versusLastWeek}
          icon="Truck"
        />
        <StatCard
          label={messages.dashboard.stockValue}
          value={formatINR(823500000, true, localeSettings)}
          delta="8.1%"
          detail={messages.dashboard.versusLastWeek}
          icon="Boxes"
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>{messages.showcase.tableTitle}</CardTitle>
          <CardDescription>
            {messages.showcase.tableDescription}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable<DemoProduct, unknown>
            columns={columns}
            data={rows}
            total={productQuery.data?.total ?? 500}
            isLoading={productQuery.isLoading}
            emptyTitle={
              productQuery.isError
                ? messages.service.productError
                : messages.common.noRecords
            }
            emptyDescription={
              productQuery.isError ? messages.common.tryFilters : undefined
            }
            initialPageSize={10}
            bulkActionSlot={(selected) => (
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  toast.info(
                    `${selected.length} ${messages.showcase.selectedRows}`,
                    { description: messages.showcase.bulkActionDemo },
                  )
                }
              >
                {messages.showcase.bulkAction}
              </Button>
            )}
            savedViewsSlot={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toast.info(messages.showcase.savedViewsDemo)}
              >
                {messages.showcase.savedViews}
              </Button>
            }
          />
        </CardContent>
      </Card>

      <section className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{messages.showcase.formsTitle}</CardTitle>
            <CardDescription>
              {messages.showcase.formsDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form
              onSubmit={form.handleSubmit(() =>
                toast.success(messages.showcase.validated),
              )}
              className="grid gap-4 sm:grid-cols-2"
            >
              <FormField
                control={form.control}
                name="name"
                label={messages.showcase.companyName}
              />
              <FormField
                control={form.control}
                name="gstin"
                label={messages.showcase.gstin}
              />
              <div className="sm:col-span-2">
                <FormField
                  control={form.control}
                  name="address"
                  label={messages.showcase.address}
                  multiline
                />
              </div>
              <Button type="submit" className="sm:col-span-2">
                {messages.showcase.validateForm}
              </Button>
            </form>
            <Separator />
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyInput value={amount} onValueChange={setAmount} />
              <QuantityInput
                value={quantity}
                unit={unit}
                onValueChange={setQuantity}
                onUnitChange={setUnit}
              />
            </div>
            <div>
              <Label className="mb-2 block">
                {messages.showcase.dateRange}
              </Label>
              <DateRangePicker value={dateRange} onChange={setDateRange} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{messages.showcase.controlsTitle}</CardTitle>
            <CardDescription>
              {messages.showcase.controlsDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  "paid",
                  "pending",
                  "overdue",
                  "rejected",
                  "draft",
                  "cancelled",
                  "approved",
                  "partial",
                ] as StatusName[]
              ).map((status) => (
                <StatusBadge key={status} status={status} />
              ))}
            </div>
            <Separator />
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch
                  id="show-setting"
                  checked={checked}
                  onCheckedChange={setChecked}
                />
                <Label htmlFor="show-setting">
                  {messages.showcase.sampleSetting}
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="select-demo" defaultChecked />
                <Label htmlFor="select-demo">
                  {messages.showcase.includeArchived}
                </Label>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={messages.showcase.controlsHelp}
                  >
                    <icons.Activity className="size-4" aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{messages.showcase.tooltip}</TooltipContent>
              </Tooltip>
              <Button
                onClick={() =>
                  toast.success(messages.showcase.saved, {
                    description: messages.showcase.localToast,
                  })
                }
              >
                {messages.showcase.showToast}
              </Button>
            </div>
            <Tabs defaultValue="all">
              <TabsList>
                <TabsTrigger value="all">
                  {messages.showcase.tabAll}
                </TabsTrigger>
                <TabsTrigger value="favourites">
                  {messages.showcase.tabFavourites}
                </TabsTrigger>
                <TabsTrigger value="businesses">
                  {messages.showcase.tabBusinesses}
                </TabsTrigger>
              </TabsList>
              <TabsContent value="all">
                <p className="bg-muted text-muted-foreground rounded-xl p-4 text-sm">
                  {messages.showcase.tabDescription}
                </p>
              </TabsContent>
              <TabsContent value="favourites">
                <p className="bg-muted text-muted-foreground rounded-xl p-4 text-sm">
                  {messages.showcase.favouriteView}
                </p>
              </TabsContent>
              <TabsContent value="businesses">
                <p className="bg-muted text-muted-foreground rounded-xl p-4 text-sm">
                  {messages.showcase.businessView}
                </p>
              </TabsContent>
            </Tabs>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="sample-input" className="mb-2 block">
                  {messages.showcase.input}
                </Label>
                <Input
                  id="sample-input"
                  placeholder={messages.showcase.inputPlaceholder}
                />
              </div>
              <div>
                <Label htmlFor="sample-select" className="mb-2 block">
                  {messages.showcase.select}
                </Label>
                <Select defaultValue={sampleBranch?.id}>
                  <SelectTrigger id="sample-select" className="w-full">
                    <SelectValue placeholder={messages.common.selectBranch}>
                      {sampleBranch?.name ?? messages.common.selectBranch}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {accessibleBranches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="sample-textarea" className="mb-2 block">
                {messages.showcase.textArea}
              </Label>
              <Textarea
                id="sample-textarea"
                placeholder={messages.showcase.notePlaceholder}
              />
            </div>
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback>
                  {user?.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2) ?? "HH"}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">
                  {user?.name ?? messages.userMenu.demoUser}
                </p>
                <p className="text-muted-foreground text-xs">
                  {role?.name ?? messages.userMenu.demoUser}
                </p>
              </div>
              <Badge variant="success" className="ml-auto">
                {messages.showcase.active}
              </Badge>
            </div>
            <div>
              <div className="mb-2 flex justify-between text-xs">
                <span>{messages.showcase.monthlyGoal}</span>
                <span>{messages.showcase.percent}</span>
              </div>
              <Progress
                value={72}
                aria-label={`${messages.showcase.monthlyGoal}: ${messages.showcase.percent}`}
              />
            </div>
            <div
              className="border-info/20 bg-info/5 text-info rounded-2xl border p-3 text-xs"
              role="status"
            >
              {messages.showcase.statusRule}
            </div>
            <div className="flex flex-wrap gap-2">
              <ConfirmDialog
                trigger={
                  <Button variant="destructive">
                    {messages.showcase.confirmAction}
                  </Button>
                }
                title={messages.showcase.confirmTitle}
                description={messages.showcase.confirmDescription}
                onConfirm={() => toast.success(messages.showcase.confirmed)}
              />
              <Button
                variant="outline"
                onClick={() =>
                  toast.info(
                    `${messages.showcase.sampleAmount}: ${formatINR(amount)}`,
                  )
                }
              >
                {formatQty(quantity, unit)}
              </Button>
            </div>
            <Collapsible open={expanded} onOpenChange={setExpanded}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between">
                  {messages.showcase.collapsibleDetails}
                  <icons.ChevronDown
                    className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="bg-muted text-muted-foreground rounded-xl p-3 text-xs">
                {messages.showcase.disclosure}
              </CollapsibleContent>
            </Collapsible>
            <ScrollArea className="bg-muted h-24 rounded-xl p-3">
              <p className="text-muted-foreground text-xs leading-6">
                {messages.showcase.scrollText}
              </p>
            </ScrollArea>
            <Skeleton className="h-5 w-2/3" />
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>{messages.showcase.emptyCardTitle}</CardTitle>
          <CardDescription>
            {messages.showcase.emptyCardDescription}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon="Package"
            title={messages.showcase.emptyTitle}
            description={messages.showcase.emptyDescription}
          />
        </CardContent>
      </Card>
      <p className="text-muted-foreground text-xs">
        {messages.showcase.costColumn} <code>products:viewCost</code>;{" "}
        {messages.showcase.formatterSample}: {formatINR(amount)}.{" "}
        {messages.showcase.permissionStatus}:{" "}
        {canViewCost
          ? messages.showcase.costVisible
          : messages.showcase.costHidden}
        .
      </p>
    </div>
  );
}

type CompanyValues = {
  name: string;
  legalName: string;
  gstin: string;
  address: string;
  invoicePrefix: string;
};
