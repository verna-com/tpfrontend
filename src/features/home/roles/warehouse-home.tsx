"use client";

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
  useStockBalances,
  useStockCounts,
  useStockLedger,
  useTransfers,
} from "@/hooks/use-inventory";
import { useGoodsReceipts } from "@/hooks/use-purchasing";
import { formatCount, formatDate } from "@/lib/formatters";
import { messages } from "@/lib/messages";
import { big, h, shortDate } from "@/features/home/roles/home-kit";

export function WarehouseHome() {
  const receipts = useGoodsReceipts(big);
  const transfers = useTransfers(big);
  const counts = useStockCounts(big);
  const balances = useStockBalances({ pageSize: 5000 });
  const ledger = useStockLedger({ pageSize: 20 });
  const pendingReceipts = (receipts.data?.rows ?? []).filter(
    (row) => row.status === "draft",
  );
  const inTransit = (transfers.data?.rows ?? []).filter((row) =>
    ["dispatched", "in-transit", "approved"].includes(row.status),
  );
  const openCounts = (counts.data?.rows ?? []).filter(
    (row) => row.status !== "posted",
  );
  const low = (balances.data?.rows ?? []).filter(
    (row) => row.onHand > 0 && row.onHand < 30,
  );
  const tasks: FeedItem[] = [
    ...pendingReceipts.map((row) => ({
      key: row.id,
      icon: "PackageCheck" as const,
      title: `Post receipt ${row.grnNo}`,
      meta: `Received ${shortDate(row.receivedAt)}`,
      status: row.status,
      href: "/goods-receipt",
    })),
    ...inTransit.map((row) => ({
      key: row.id,
      icon: "ArrowLeftRight" as const,
      title: `Receive transfer ${row.transferNo}`,
      meta: messages.pages.transfers,
      status: row.status,
      href: "/transfers",
    })),
    ...openCounts.map((row) => ({
      key: row.id,
      icon: "ListChecks" as const,
      title: `Finish count ${row.countNo}`,
      meta: messages.pages.stockCounts,
      status: row.status,
      href: "/stock/counts",
    })),
  ];
  const productNames = new Map(
    (balances.data?.rows ?? []).map((row) => [
      row.variantId,
      row.productName ?? row.sku,
    ]),
  );
  const feed: FeedItem[] = (ledger.data?.rows ?? []).map((row) => ({
    key: row.id,
    icon: row.toLocationId ? "PackageCheck" : "Truck",
    title: `${productNames.get(row.variantId) ?? row.variantId} · ${row.movementType.replaceAll("_", " ").toLowerCase()}`,
    meta: formatDate(row.createdAt, "d MMM, h:mm a"),
    value: `${row.toLocationId ? "+" : "−"}${row.quantityBase} ${row.enteredUnit}`,
  }));
  return (
    <>
      <HomeHeader subtitle={h.warehouseSubtitle} />
      <StatRow>
        <StatCard
          featured
          label={h.receiptsToProcess}
          value={formatCount(pendingReceipts.length)}
          delta="Post today"
          detail="goods receipts"
          icon="PackageCheck"
        />
        <StatCard
          label={h.transfersInTransit}
          value={formatCount(inTransit.length)}
          delta="Receive"
          detail="on arrival"
          icon="ArrowLeftRight"
          tone="neutral"
        />
        <StatCard
          label={h.countsInProgress}
          value={formatCount(openCounts.length)}
          delta="Finish"
          detail="and submit"
          icon="ListChecks"
          tone="neutral"
        />
        <StatCard
          label={h.lowStock}
          value={formatCount(low.length)}
          delta="Below 30"
          detail="on hand"
          icon="AlertTriangle"
          tone={low.length ? "warning" : "positive"}
        />
      </StatRow>
      <HomeGrid>
        <Panel
          title={h.tasks}
          description={h.tasksDescription}
          className="xl:col-span-2"
        >
          <FeedList
            items={tasks}
            loading={receipts.isLoading || transfers.isLoading}
            max={6}
          />
        </Panel>
        <Panel
          title={h.movementsFeed}
          description={h.movementsFeedDescription}
          href="/stock/ledger"
        >
          <FeedList items={feed} loading={ledger.isLoading} max={6} />
        </Panel>
      </HomeGrid>
    </>
  );
}
