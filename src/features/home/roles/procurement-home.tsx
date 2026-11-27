"use client";

import { sumBy } from "@/lib/collections";
import { StatCard } from "@/components/shared/stat-card";
import {
  FeedList,
  HomeGrid,
  HomeHeader,
  Panel,
  StatRow,
  type FeedItem,
} from "@/features/home/home-widgets";
import {
  usePurchaseOrders,
  useSupplierBills,
  useSuppliers,
} from "@/hooks/use-purchasing";
import { multiplyPaise } from "@/lib/money";
import { useNames } from "@/hooks/use-names";
import {
  ActionButton,
  big,
  h,
  money,
  shortDate,
  withinDays,
} from "@/features/home/roles/home-kit";
import { formatCount } from "@/lib/formatters";

export function ProcurementHome() {
  const orders = usePurchaseOrders(big);
  const bills = useSupplierBills(big);
  const suppliers = useSuppliers(big);
  const names = useNames(suppliers.data?.rows);
  const rows = orders.data?.rows ?? [];
  const value = (
    lines: { orderedQty: number; rate: number; discount: number }[],
  ) =>
    sumBy(
      lines,
      (line) => multiplyPaise(line.rate, line.orderedQty) - line.discount,
    );
  const open = rows.filter((row) =>
    ["approved", "sent", "partially-received"].includes(row.status),
  );
  const awaiting = rows.filter((row) => row.status === "pending-approval");
  const due = open.filter((row) => withinDays(row.expectedDate, 7));
  const billRows = (bills.data?.rows ?? []).filter(
    (row) => row.paymentStatus !== "paid",
  );
  const deliveries: FeedItem[] = [...open]
    .sort((a, b) => a.expectedDate.localeCompare(b.expectedDate))
    .map((row) => ({
      key: row.id,
      icon: "Truck",
      title: names.get(row.supplierId) ?? row.poNo,
      meta: `${row.poNo} · expected ${shortDate(row.expectedDate)}`,
      status: row.status,
      href: "/purchase-orders",
    }));
  const billItems: FeedItem[] = [...billRows]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((row) => ({
      key: row.id,
      icon: "Receipt",
      title: names.get(row.supplierId) ?? row.billNo,
      meta: `${row.billNo} · due ${shortDate(row.dueDate)}`,
      value: money(row.totals.grandTotal),
      href: "/supplier-bills",
    }));
  return (
    <>
      <HomeHeader
        subtitle={h.procurementSubtitle}
        actions={
          <ActionButton href="/purchase-orders" label={h.newPurchaseOrder} />
        }
      />
      <StatRow>
        <StatCard
          featured
          label={h.openPoValue}
          value={money(sumBy(open, (row) => value(row.lines)))}
          delta={formatCount(open.length)}
          detail="orders open"
          icon="ClipboardList"
        />
        <StatCard
          label={h.awaitingApproval}
          value={formatCount(awaiting.length)}
          delta="Needs approval"
          detail="before sending"
          icon="Clock"
          tone={awaiting.length ? "warning" : "positive"}
        />
        <StatCard
          label={h.deliveriesDue}
          value={formatCount(due.length)}
          delta="Plan receiving"
          detail="with warehouse"
          icon="Truck"
          tone="neutral"
        />
        <StatCard
          label={h.billsDue}
          value={money(sumBy(billRows, (row) => row.totals.grandTotal))}
          delta={formatCount(billRows.length)}
          detail="bills unpaid"
          icon="Receipt"
          tone="neutral"
        />
      </StatRow>
      <HomeGrid>
        <Panel
          title={h.deliveriesDue}
          description={h.deliveriesDescription}
          href="/purchase-orders"
          className="xl:col-span-2"
        >
          <FeedList items={deliveries} loading={orders.isLoading} />
        </Panel>
        <Panel
          title={h.billsDue}
          description={h.billsDescription}
          href="/supplier-bills"
        >
          <FeedList items={billItems} loading={bills.isLoading} />
        </Panel>
      </HomeGrid>
    </>
  );
}
