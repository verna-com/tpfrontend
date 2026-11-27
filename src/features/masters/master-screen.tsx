import type { ReactNode } from "react";
import { toast } from "sonner";
import { messages } from "@/lib/messages";
import { AddButton } from "@/components/shared/module-screen";
import { PageHeader } from "@/components/shared/page-header";
import { Button, Card, CardContent } from "@/components/ui/primitives";
import type { MasterKind } from "@/features/masters/master-schemas";

const productMaster = messages.productMaster;

const titles: Record<MasterKind, string> = {
  categories: productMaster.categories,
  brands: productMaster.brands,
  units: productMaster.units,
  attributes: productMaster.attributesMaster,
  taxes: productMaster.taxHsn,
  "price-lists": productMaster.priceListManager,
  divisions: productMaster.divisions,
};

export function toastError(error: unknown) {
  toast.error(
    error instanceof Error ? error.message : productMaster.errorLoading,
  );
}

export function MasterPageHeader({
  kind,
  onAdd,
}: {
  kind: MasterKind;
  onAdd?: () => void;
}) {
  return (
    <PageHeader
      title={titles[kind]}
      description={productMaster.description}
      actions={
        onAdd ? (
          <AddButton label={messages.masters.addItem[kind]} onClick={onAdd} />
        ) : undefined
      }
    />
  );
}

/** Loading, error and empty states for a master list, else its content. */
export function QueryState({
  isLoading,
  isError,
  onRetry,
  children,
  empty,
}: {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  children: ReactNode;
  empty: boolean;
}) {
  if (isLoading)
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <div className="bg-muted h-4 w-1/3 animate-pulse rounded-full" />
          <div className="bg-muted h-4 w-full animate-pulse rounded-full" />
          <div className="bg-muted h-4 w-2/3 animate-pulse rounded-full" />
        </CardContent>
      </Card>
    );
  if (isError)
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <p className="text-muted-foreground">{productMaster.errorLoading}</p>
          <Button variant="secondary" onClick={onRetry}>
            {productMaster.retry}
          </Button>
        </CardContent>
      </Card>
    );
  if (empty)
    return (
      <Card>
        <CardContent className="p-10 text-center">
          <p className="text-muted-foreground">{messages.common.noRecords}</p>
          <p className="text-muted-foreground mt-1 text-sm">
            {messages.common.tryFilters}
          </p>
        </CardContent>
      </Card>
    );
  return <>{children}</>;
}
