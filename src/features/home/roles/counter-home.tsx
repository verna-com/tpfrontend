"use client";

import { sumBy } from "@/lib/collections";
import { StatCard } from "@/components/shared/stat-card";
import {
  FeedList,
  HomeGrid,
  HomeHeader,
  Panel,
  QuickActions,
  StatRow,
  type FeedItem,
} from "@/features/home/home-widgets";
import { useCheques } from "@/hooks/use-accounts";
import { useCustomers, useInvoices } from "@/hooks/use-sales";
import { formatCount } from "@/lib/formatters";
import { messages } from "@/lib/messages";
import { useNames } from "@/hooks/use-names";
import {
  ActionButton,
  big,
  h,
  money,
  shortDate,
} from "@/features/home/roles/home-kit";

export function CounterHome() {
  const invoices = useInvoices(big);
  const cheques = useCheques(big);
  const customers = useCustomers(big);
  const names = useNames(customers.data?.rows);
  const rows = invoices.data?.rows ?? [];
  const posted = rows.filter((row) => row.status === "posted");
  const billed = sumBy(posted, (row) => row.totals.grandTotal);
  const unpaid = rows.filter(
    (row) => row.paymentStatus === "unpaid" || row.paymentStatus === "partial",
  );
  const overdue = rows.filter((row) => row.paymentStatus === "overdue");
  const toDeposit = (cheques.data?.rows ?? []).filter(
    (row) => row.status === "received",
  );
  const latestInvoices: FeedItem[] = rows.map((row) => ({
    key: row.id,
    icon: "Receipt",
    title: names.get(row.customerId) ?? row.invoiceNo,
    meta: `${row.invoiceNo} · ${money(row.totals.grandTotal)}`,
    status: row.paymentStatus,
    href: "/invoices",
  }));
  const chequeItems: FeedItem[] = [...toDeposit]
    .sort((a, b) => a.expectedDate.localeCompare(b.expectedDate))
    .map((row) => ({
      key: row.id,
      icon: "Banknote",
      title: `${row.bankName} · ${row.chequeNo}`,
      meta: `Expected ${shortDate(row.expectedDate)}`,
      value: money(row.amount),
      href: "/cheques",
    }));
  return (
    <>
      <HomeHeader
        subtitle={h.counterSubtitle}
        actions={<ActionButton href="/billing/counter" label={h.newBill} />}
      />
      <StatRow>
        <StatCard
          featured
          label={h.billedRecently}
          value={money(billed)}
          delta={formatCount(posted.length)}
          detail="invoices in scope"
          icon="Receipt"
        />
        <StatCard
          label={h.unpaidInvoices}
          value={formatCount(unpaid.length)}
          delta={money(sumBy(unpaid, (row) => row.totals.grandTotal))}
          detail="to collect"
          icon="CircleDollarSign"
          tone="neutral"
        />
        <StatCard
          label={h.overdueInvoices}
          value={formatCount(overdue.length)}
          delta="Follow up"
          detail="today"
          icon="AlertTriangle"
          tone={overdue.length ? "warning" : "positive"}
        />
        <StatCard
          label={h.chequesToDeposit}
          value={formatCount(toDeposit.length)}
          delta={money(sumBy(toDeposit, (row) => row.amount))}
          detail="in hand"
          icon="Banknote"
          tone="neutral"
        />
      </StatRow>
      <HomeGrid>
        <Panel title={h.quickActions} description={h.quickActionsDescription}>
          <QuickActions
            actions={[
              {
                label: h.newBill,
                href: "/billing/counter",
                icon: "Store",
                primary: true,
              },
              { label: h.recordReceipt, href: "/receipts", icon: "HandCoins" },
              { label: h.findCustomer, href: "/customers", icon: "Users" },
              {
                label: messages.pages.cheques,
                href: "/cheques",
                icon: "Banknote",
              },
            ]}
          />
        </Panel>
        <Panel title={h.latestInvoices} href="/invoices">
          <FeedList items={latestInvoices} loading={invoices.isLoading} />
        </Panel>
        <Panel
          title={h.chequesDue}
          description={h.chequesDueDescription}
          href="/cheques"
        >
          <FeedList items={chequeItems} loading={cheques.isLoading} />
        </Panel>
      </HomeGrid>
    </>
  );
}
