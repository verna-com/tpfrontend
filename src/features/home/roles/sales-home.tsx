"use client";

import { countWhere, sumBy } from "@/lib/collections";
import { StatCard } from "@/components/shared/stat-card";
import {
  FeedList,
  HomeGrid,
  HomeHeader,
  Panel,
  ProgressRing,
  StatRow,
  type FeedItem,
} from "@/features/home/home-widgets";
import { useCustomers, useQuotations, useSalesOrders } from "@/hooks/use-sales";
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

export function SalesHome() {
  const quotes = useQuotations(big);
  const orders = useSalesOrders(big);
  const customers = useCustomers(big);
  const names = useNames(customers.data?.rows);
  const quoteRows = quotes.data?.rows ?? [];
  const orderRows = orders.data?.rows ?? [];
  const orderValue = (lines: { lineTotal: number }[]) =>
    sumBy(lines, (line) => line.lineTotal);
  const monthValue = sumBy(orderRows, (order) => orderValue(order.lines));
  const target = Math.max(monthValue * 1.25, 1);
  const open = quoteRows.filter(
    (quote) => quote.status === "sent" || quote.status === "draft",
  );
  const expiring = quoteRows.filter(
    (quote) => quote.status === "sent" && withinDays(quote.validUntil, 7),
  );
  const toDeliver = orderRows.filter(
    (order) =>
      order.status === "confirmed" || order.status === "partially-delivered",
  );
  const delivered = countWhere(
    orderRows,
    (order) => order.status === "delivered",
  );
  const converted = countWhere(
    quoteRows,
    (quote) => quote.status === "converted",
  );
  const followUps: FeedItem[] = quoteRows
    .filter((quote) => quote.status === "sent" || quote.status === "draft")
    .sort((a, b) => a.validUntil.localeCompare(b.validUntil))
    .map((quote) => ({
      key: quote.id,
      icon: "FileText",
      title: names.get(quote.customerId) ?? quote.quoteNo,
      meta: `${quote.quoteNo} · valid until ${shortDate(quote.validUntil)}`,
      status: quote.status,
      href: "/quotations",
    }));
  const recent: FeedItem[] = orderRows.map((order) => ({
    key: order.id,
    icon: "ClipboardList",
    title: names.get(order.customerId) ?? order.orderNo,
    meta: `${order.orderNo} · ${shortDate(order.createdAt)}`,
    status: order.status,
    href: "/sales-orders",
  }));
  return (
    <>
      <HomeHeader
        subtitle={h.salesSubtitle}
        actions={<ActionButton href="/quotations" label={h.newQuotation} />}
      />
      <StatRow>
        <StatCard
          featured
          label={h.myOrders}
          value={money(monthValue)}
          delta={`${Math.round((monthValue / target) * 100)}%`}
          detail={`of ${money(target)} target`}
          icon="ArrowUpRight"
        />
        <StatCard
          label={h.openQuotes}
          value={formatCount(open.length)}
          delta={formatCount(expiring.length)}
          detail={h.expiringQuotes}
          icon="FileText"
          tone={expiring.length ? "warning" : "positive"}
        />
        <StatCard
          label={h.ordersToDeliver}
          value={formatCount(toDeliver.length)}
          delta={formatCount(delivered)}
          detail="delivered"
          icon="Truck"
          tone="neutral"
        />
        <StatCard
          label={h.conversion}
          value={`${quoteRows.length ? Math.round((converted / quoteRows.length) * 100) : 0}%`}
          delta={formatCount(converted)}
          detail="quotations converted"
          icon="Repeat"
          tone="neutral"
        />
      </StatRow>
      <HomeGrid>
        <Panel title={h.targets} description={h.targetsDescription}>
          <div className="grid grid-cols-3 gap-2 py-2">
            <ProgressRing
              value={(monthValue / target) * 100}
              label={h.orderTarget}
              detail={money(target)}
            />
            <ProgressRing
              value={
                quoteRows.length ? (converted / quoteRows.length) * 100 : 0
              }
              label={h.conversion}
              detail={`${converted} of ${quoteRows.length}`}
            />
            <ProgressRing
              value={
                orderRows.length ? (delivered / orderRows.length) * 100 : 0
              }
              label={h.delivery}
              detail={`${delivered} of ${orderRows.length}`}
            />
          </div>
        </Panel>
        <Panel
          title={h.followUp}
          description={h.followUpDescription}
          href="/quotations"
        >
          <FeedList items={followUps} loading={quotes.isLoading} />
        </Panel>
        <Panel title={h.recentOrders} href="/sales-orders">
          <FeedList items={recent} loading={orders.isLoading} />
        </Panel>
      </HomeGrid>
    </>
  );
}
