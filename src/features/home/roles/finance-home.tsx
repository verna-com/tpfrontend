"use client";

import { sumBy } from "@/lib/collections";
import { StatCard } from "@/components/shared/stat-card";
import {
  AccountCard,
  FeedList,
  HatchedProgress,
  HomeGrid,
  HomeHeader,
  Panel,
  StatRow,
} from "@/features/home/home-widgets";
import {
  useBankAccounts,
  useCheques,
  useOpenItems,
} from "@/hooks/use-accounts";
import { useSupplierBills } from "@/hooks/use-purchasing";
import { ageing } from "@/services/accounts-engine";
import {
  big,
  h,
  money,
  shortDate,
  withinDays,
} from "@/features/home/roles/home-kit";
import { formatCount, formatINR } from "@/lib/formatters";

export function FinanceHome() {
  const items = useOpenItems(big);
  const cheques = useCheques(big);
  const banks = useBankAccounts();
  const bills = useSupplierBills(big);
  const open = (items.data?.rows ?? []).filter(
    (row) => row.outstandingAmount > 0,
  );
  const outstanding = sumBy(open, (row) => row.outstandingAmount);
  const dueSoon = open.filter((row) => withinDays(row.dueDate, 7));
  const payables = (bills.data?.rows ?? []).filter(
    (row) => row.paymentStatus !== "paid",
  );
  const toDeposit = (cheques.data?.rows ?? []).filter(
    (row) => row.status === "received",
  );
  const buckets = ageing(open, new Date().toISOString().slice(0, 10));
  const bank = banks.data?.rows[0];
  return (
    <>
      <HomeHeader subtitle={h.financeSubtitle} />
      <StatRow>
        <StatCard
          featured
          label={h.receivablesOutstanding}
          value={money(outstanding)}
          delta={formatCount(open.length)}
          detail="open items"
          icon="CircleDollarSign"
        />
        <StatCard
          label={h.dueThisWeek}
          value={money(sumBy(dueSoon, (row) => row.outstandingAmount))}
          delta={formatCount(dueSoon.length)}
          detail="items"
          icon="CalendarClock"
          tone="neutral"
        />
        <StatCard
          label={h.payablesDue}
          value={money(sumBy(payables, (row) => row.totals.grandTotal))}
          delta={formatCount(payables.length)}
          detail="supplier bills"
          icon="Banknote"
          tone="neutral"
        />
        <StatCard
          label={h.chequesToDeposit}
          value={formatCount(toDeposit.length)}
          delta={money(sumBy(toDeposit, (row) => row.amount))}
          detail="in hand"
          icon="HandCoins"
          tone="neutral"
        />
      </StatRow>
      <HomeGrid>
        <Panel
          title={h.bankPosition}
          description={h.bankDescription}
          href="/finance/books"
        >
          {bank ? (
            <AccountCard
              name={h.currentBalance}
              bank={bank.bankName}
              accountNo={bank.accountNo}
              balance={formatINR(bank.currentBalance)}
            />
          ) : null}
        </Panel>
        <Panel
          title={h.ageing}
          description={h.ageingDescription}
          href="/receivables/ageing"
        >
          <ul className="space-y-4 pt-1">
            {buckets.map((bucket) => (
              <li key={bucket.label} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span>{bucket.label} days</span>
                  <span className="font-semibold tabular-nums">
                    {money(bucket.amount)}
                  </span>
                </div>
                <HatchedProgress
                  value={outstanding ? (bucket.amount / outstanding) * 100 : 0}
                  label={`${bucket.label} days`}
                />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel
          title={h.chequesDue}
          description={h.chequesDueDescription}
          href="/cheques"
        >
          <FeedList
            loading={cheques.isLoading}
            items={[...toDeposit]
              .sort((a, b) => a.expectedDate.localeCompare(b.expectedDate))
              .map((row) => ({
                key: row.id,
                icon: "Banknote",
                title: `${row.bankName} · ${row.chequeNo}`,
                meta: `Expected ${shortDate(row.expectedDate)}`,
                value: money(row.amount),
              }))}
          />
        </Panel>
      </HomeGrid>
    </>
  );
}
