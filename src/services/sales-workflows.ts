import { productMasterSeed } from "@/mocks/product-master-seed";
import {
  inventorySeed,
  stockPostingService,
} from "@/services/inventory-services";
import { salesSeed } from "@/services/sales-services";
import type { SalesOrder } from "@/types/sales";

const mainLocation = (branchId: string) =>
  inventorySeed.locations.find(
    (location) =>
      location.branchId === branchId && location.type === "warehouse",
  )?.id;

export async function confirmSalesOrder(order: SalesOrder) {
  if (order.status !== "draft" && order.status !== "confirmed")
    throw new Error("Only draft orders can be confirmed");
  const locationId = mainLocation(order.branchId);
  if (!locationId) throw new Error("No sellable branch location is configured");
  for (const line of order.lines) {
    const balance =
      inventorySeed.movements
        .filter(
          (movement) =>
            movement.variantId === line.variantId &&
            movement.toLocationId === locationId,
        )
        .reduce((sum, movement) => sum + movement.quantityBase, 0) -
      inventorySeed.movements
        .filter(
          (movement) =>
            movement.variantId === line.variantId &&
            movement.fromLocationId === locationId,
        )
        .reduce((sum, movement) => sum + movement.quantityBase, 0);
    if (balance < line.baseQuantity)
      throw new Error(`Insufficient stock for ${line.description}`);
    const reservationId = `reservation-${order.id}-${line.variantId}`;
    inventorySeed.reservations.push({
      id: reservationId,
      variantId: line.variantId,
      locationId,
      quantity: line.baseQuantity,
      referenceType: "sales-order",
      referenceId: order.id,
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    });
    order.reservationIds.push(reservationId);
  }
  order.status = "confirmed";
  return structuredClone(order);
}

export function cancelSalesOrder(orderId: string, reason: string) {
  const order = salesSeed.orders.find((item) => item.id === orderId);
  if (!order || order.status === "cancelled")
    throw new Error("Sales order cannot be cancelled");
  inventorySeed.reservations = inventorySeed.reservations.filter(
    (reservation) => reservation.referenceId !== orderId,
  );
  order.reservationIds = [];
  order.status = "cancelled";
  order.deliveryAddress =
    `${order.deliveryAddress ?? ""} Cancellation: ${reason}`.trim();
  return structuredClone(order);
}

export async function postSalesInvoice(invoiceId: string) {
  const invoice = salesSeed.invoices.find((item) => item.id === invoiceId);
  if (!invoice || invoice.status !== "draft")
    throw new Error("Only draft invoices can be posted");
  const locationId = mainLocation(invoice.branchId);
  if (!locationId) throw new Error("No branch location is configured");
  for (const line of invoice.lines) {
    const product = productMasterSeed.products.find((item) =>
      productMasterSeed.variants.some(
        (variant) =>
          variant.id === line.variantId && variant.productId === item.id,
      ),
    );
    await stockPostingService.postSale({
      movement: {
        movementType: "SALE",
        variantId: line.variantId,
        fromLocationId: locationId,
        quantityBase: line.baseQuantity,
        enteredQuantity: line.quantity,
        enteredUnit: line.unit,
        unitCost: line.costAtSale ?? 0,
        createdBy: invoice.createdBy,
        companyId: invoice.companyId,
        branchId: invoice.branchId,
        ...(line.batchId ? { batchId: line.batchId } : {}),
        ...(line.serialIds ? { serialIds: line.serialIds } : {}),
      },
      ...(product?.unitConversions
        ? { conversion: product.unitConversions }
        : {}),
      trackBatch: product?.trackBatch,
      trackSerial: product?.trackSerial,
    });
  }
  invoice.status = "posted";
  invoice.postedAt = new Date().toISOString();
  return structuredClone(invoice);
}

export function cancelPostedInvoice(invoiceId: string, reason: string) {
  const invoice = salesSeed.invoices.find((item) => item.id === invoiceId);
  if (!invoice || invoice.status !== "posted")
    throw new Error("Only a posted invoice can be cancelled");
  invoice.status = "cancelled";
  invoice.notes = `${invoice.notes ?? ""} Cancellation: ${reason}`.trim();
  return structuredClone(invoice);
}
