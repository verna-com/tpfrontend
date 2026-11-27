import { PermissionGate } from "@/components/shared/permission-gate";
import { PricingPage } from "@/features/products/pricing-page";

export default function ProductPricingRoute() {
  return (
    <PermissionGate permission="products:managePricing">
      <PricingPage />
    </PermissionGate>
  );
}
