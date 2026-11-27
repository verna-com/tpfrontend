"use client";

import { FeedList } from "@/features/home/home-widgets";
import { useNames } from "@/hooks/use-names";
import { useCustomers, useInvoices } from "@/hooks/use-sales";
import { formatINR } from "@/lib/formatters";

export function LatestInvoicesList() {
  const invoices = useInvoices({ pageSize: 20 });
  const customers = useCustomers({ pageSize: 500 });
  const names = useNames(customers.data?.rows);
  const items = (invoices.data?.rows ?? []).map((row) => ({
    key: row.id,
    icon: "Receipt" as const,
    title: names.get(row.customerId) ?? row.invoiceNo,
    meta: `${row.invoiceNo} · ${formatINR(row.totals.grandTotal, true)}`,
    status: row.paymentStatus,
    href: "/invoices",
  }));
  return <FeedList items={items} loading={invoices.isLoading} />;
}
