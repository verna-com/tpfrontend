"use client";

import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Badge, Button } from "@/components/ui/primitives";
import { BulkPriceDialog } from "@/features/products/pricing/bulk-price-dialog";
import { PriceEntriesCard } from "@/features/products/pricing/price-entries-card";
import { PriceHistoryDrawer } from "@/features/products/pricing/price-history-drawer";
import { PriceListManager } from "@/features/products/pricing/price-list-manager";
import { usePricingState } from "@/features/products/pricing/use-pricing-state";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { hasPermission } from "@/lib/permissions";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";

type PricingPageProps = {
  className?: string;
};

export function PricingPage({ className }: PricingPageProps) {
  const { user } = useEffectiveDemoUser();
  const canViewCost = hasPermission(user, "products:viewCost");
  const canManage = hasPermission(user, "products:managePricing");
  const pricing = usePricingState();
  const { bulk, history } = pricing;

  if (!canManage) {
    return null;
  }

  return (
    <PermissionGate permission="products:managePricing">
      <main className={className}>
        <PageHeader
          title={messages.navigation.pricing}
          description={messages.productMaster.description}
          actions={
            <>
              <Badge variant="warning">
                <icons.ShieldCheck className="size-3.5" aria-hidden="true" />
                {messages.productMaster.requiresApproval}
              </Badge>
              <Button onClick={bulk.start}>
                {messages.productMaster.bulkPriceUpdate}
              </Button>
            </>
          }
        />

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(250px,0.28fr)_minmax(0,1fr)]">
          <PriceListManager
            priceLists={pricing.priceLists}
            loading={pricing.priceListsLoading}
            activePriceListId={pricing.activePriceListId}
            divisionName={pricing.division?.name}
            onSelect={pricing.selectPriceList}
          />
          <PriceEntriesCard pricing={pricing} canViewCost={canViewCost} />
        </div>

        {history ? (
          <PriceHistoryDrawer
            variant={history.variant}
            product={history.product}
            entries={history.entries}
            listNames={pricing.listNames}
            onClose={pricing.closeHistory}
          />
        ) : null}

        {bulk.open ? (
          <BulkPriceDialog
            bulk={bulk}
            priceLists={pricing.priceLists}
            selectedCount={pricing.selectedVariantIds.size}
            failed={pricing.mutationError}
            canViewCost={canViewCost}
          />
        ) : null}
      </main>
    </PermissionGate>
  );
}
