"use client";

import { FeedList } from "@/features/home/home-widgets";
import { useNames } from "@/hooks/use-names";
import { useCustomers, useInvoices } from "@/hooks/use-sales";
import { formatINR } from "@/lib/formatters";

export function LatestInvoicesList() {
  // Same query as the dashboard, so both read one cached response.
  const invoices = useInvoices({ pageSize: 200 });
  const customers = useCustomers({ pageSize: 500 });
  const names = useNames(customers.data?.rows);
  const items = (invoices.data?.rows ?? []).slice(0, 20).map((row) => ({
    key: row.id,
    icon: "Receipt" as const,
    title: names.get(row.customerId) ?? row.invoiceNo,
    meta: `${row.invoiceNo} · ${formatINR(row.totals.grandTotal, true)}`,
    status: row.paymentStatus,
    href: "/invoices",
  }));
  return <FeedList items={items} loading={invoices.isLoading} />;
}
