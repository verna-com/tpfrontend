"use client";

import { useMemo, useState } from "react";

import { usePermission } from "@/components/shared/can";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusPill } from "@/components/shared/status-pill";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Label,
  Separator,
} from "@/components/ui/primitives";
import { useUpdateCustomer } from "@/hooks/use-accounts";
import { useBranch, useCompany } from "@/hooks/use-org-context";
import {
  useCustomers,
  useDeleteBill,
  useInvoices,
  useUpdateBill,
} from "@/hooks/use-sales";
import { downloadGstInvoicePdf } from "@/lib/export-utils";
import { formatINR } from "@/lib/formatters";
import { icons } from "@/lib/icons";
import type { SalesInvoice } from "@/types/sales";

const pageSize = 8;

/** A bill that was not cancelled counts as active in the list. */
const billStatus = (invoice: SalesInvoice) =>
  invoice.status === "cancelled" ? "cancelled" : "active";

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

function LineTotal({
  label,
  value,
  strong,
}: {
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <p
      className={`flex justify-between text-sm ${strong ? "font-semibold" : ""}`}
    >
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className="tabular-nums">{formatINR(value)}</span>
    </p>
  );
}

/**
 * Sales -> Customer onboarding: the bills created from the onboarding screen,
 * newest first, with the products on each bill and view, edit and delete.
 */
export function BillsList() {
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<SalesInvoice | null>(null);
  const [editing, setEditing] = useState<SalesInvoice | null>(null);
  const [removing, setRemoving] = useState<SalesInvoice | null>(null);
  const canEdit = usePermission("invoices:post");
  const canDelete = usePermission("invoices:cancel");

  const invoicesQuery = useInvoices({ page, pageSize });
  const customersQuery = useCustomers({ pageSize: 2000 });
  const customerMap = useMemo(
    () =>
      new Map((customersQuery.data?.rows ?? []).map((item) => [item.id, item])),
    [customersQuery.data],
  );

  const rows = invoicesQuery.data?.rows ?? [];
  const total = invoicesQuery.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bills</CardTitle>
        <CardDescription>
          Every bill created from customer onboarding, newest first: the
          products on the bill, customer, phone, status and the total cost of
          purchase.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {rows.length === 0 ? (
          <EmptyState
            icon="Receipt"
            title="No bills yet"
            description="Create a bill with New bill and it appears here with its products and total."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <thead>
                <tr className="text-muted-foreground border-b text-left text-xs uppercase">
                  <th className="px-2 py-2 font-medium">Bill</th>
                  <th className="px-2 py-2 font-medium">Products</th>
                  <th className="px-2 py-2 font-medium">Customer</th>
                  <th className="px-2 py-2 font-medium">Phone</th>
                  <th className="px-2 py-2 font-medium">Status</th>
                  <th className="px-2 py-2 text-right font-medium">
                    Total purchase
                  </th>
                  <th className="px-2 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((invoice) => {
                  const customer = customerMap.get(invoice.customerId);
                  return (
                    <tr
                      key={invoice.id}
                      className="border-b align-top last:border-b-0"
                    >
                      <td className="px-2 py-3 font-medium whitespace-nowrap">
                        {invoice.invoiceNo}
                      </td>
                      <td className="px-2 py-3">
                        <ul className="flex max-w-xs flex-wrap gap-1">
                          {invoice.lines.map((line, index) => (
                            <li
                              key={`${line.variantId}-${index}`}
                              className="bg-muted rounded-full px-2 py-0.5 text-xs"
                            >
                              {line.description} × {line.quantity}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-2 py-3">
                        {customer?.name ?? invoice.customerId}
                      </td>
                      <td className="px-2 py-3 whitespace-nowrap tabular-nums">
                        {customer?.phone || "—"}
                      </td>
                      <td className="px-2 py-3">
                        <StatusPill value={billStatus(invoice)} />
                      </td>
                      <td className="px-2 py-3 text-right whitespace-nowrap tabular-nums">
                        {formatINR(invoice.totals.grandTotal)}
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={() => setEditing(invoice)}
                            disabled={!canEdit}
                            aria-label={`Edit bill ${invoice.invoiceNo}`}
                            title="Edit"
                          >
                            <icons.FilePen
                              className="size-4"
                              aria-hidden="true"
                            />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={() => setViewing(invoice)}
                            aria-label={`View bill ${invoice.invoiceNo}`}
                            title="View"
                          >
                            <icons.Eye className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={() => setRemoving(invoice)}
                            disabled={!canDelete}
                            aria-label={`Delete bill ${invoice.invoiceNo}`}
                            title="Delete"
                          >
                            <icons.Trash2
                              className="size-4"
                              aria-hidden="true"
                            />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-xs">
            Page {page} of {pages} · {total} bill{total === 1 ? "" : "s"}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
            >
              <icons.ChevronLeft className="mr-1 size-4" aria-hidden="true" />
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((current) => Math.min(pages, current + 1))}
              disabled={page >= pages}
            >
              Next
              <icons.ChevronRight className="ml-1 size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardContent>

      {viewing ? (
        <BillViewDialog
          key={viewing.id}
          invoice={viewing}
          customerName={customerMap.get(viewing.customerId)?.name}
          customerPhone={customerMap.get(viewing.customerId)?.phone}
          onClose={() => setViewing(null)}
        />
      ) : null}
      {editing ? (
        <BillEditDialog
          key={editing.id}
          invoice={editing}
          customer={customerMap.get(editing.customerId)}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {removing ? (
        <BillDeleteDialog
          key={removing.id}
          invoice={removing}
          customerName={customerMap.get(removing.customerId)?.name}
          onClose={() => setRemoving(null)}
        />
      ) : null}
    </Card>
  );
}

function BillViewDialog({
  invoice,
  customerName,
  customerPhone,
  onClose,
}: {
  invoice: SalesInvoice;
  customerName?: string;
  customerPhone?: string;
  onClose: () => void;
}) {
  const { company } = useCompany();
  const { accessibleBranches } = useBranch();
  const branch = accessibleBranches.find(
    (item) => item.id === invoice.branchId,
  );
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogTitle>Bill {invoice.invoiceNo}</DialogTitle>
        <DialogDescription>
          {customerName ?? invoice.customerId}
          {customerPhone ? ` · ${customerPhone}` : ""} · {invoice.placeOfSupply}
        </DialogDescription>

        <div className="mt-4 space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-foreground border-b text-left text-xs uppercase">
                  <th className="py-2 pr-2 font-medium">Product</th>
                  <th className="px-2 py-2 text-right font-medium">Qty</th>
                  <th className="px-2 py-2 text-right font-medium">Rate</th>
                  <th className="py-2 pl-2 text-right font-medium">
                    Line total
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoice.lines.map((line, index) => (
                  <tr
                    key={`${line.variantId}-${index}`}
                    className="border-b last:border-b-0"
                  >
                    <td className="py-2 pr-2">
                      {line.description}
                      <span className="text-muted-foreground">
                        {" "}
                        · HSN {line.hsnCode}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {line.quantity}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {formatINR(line.rate)}
                    </td>
                    <td className="py-2 pl-2 text-right tabular-nums">
                      {formatINR(line.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border p-4">
            <LineTotal label="Subtotal" value={invoice.totals.subtotal} />
            <LineTotal label="Discount" value={-invoice.totals.discount} />
            <LineTotal
              label="Taxable value"
              value={invoice.totals.taxableValue}
            />
            <LineTotal label="CGST" value={invoice.totals.cgst} />
            <LineTotal label="SGST" value={invoice.totals.sgst} />
            <LineTotal label="IGST" value={invoice.totals.igst} />
            <LineTotal
              label="GST total"
              value={
                invoice.totals.cgst +
                invoice.totals.sgst +
                invoice.totals.igst +
                invoice.totals.cess
              }
            />
            <Separator className="my-2" />
            <LineTotal
              label="Total purchase"
              value={invoice.totals.grandTotal}
              strong
            />
            <LineTotal label="Paid" value={invoice.paidAmount} />
            <LineTotal label="Balance" value={invoice.balanceAmount} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusPill value={billStatus(invoice)} />
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  void downloadGstInvoicePdf(invoice, {
                    companyName: company?.name ?? "TP Group",
                    companyGstin: company?.gstin ?? "32AAAAA0000A1Z5",
                    branchName: branch?.name ?? invoice.branchId,
                    branchAddress: branch?.address ?? "",
                    customerName: customerName ?? invoice.customerId,
                  })
                }
              >
                <icons.Download className="mr-2 size-4" aria-hidden="true" />
                GST Invoice PDF
              </Button>
              <Button onClick={onClose}>Close</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function BillEditDialog({
  invoice,
  customer,
  onClose,
}: {
  invoice: SalesInvoice;
  customer?: { id: string; name: string; phone: string };
  onClose: () => void;
}) {
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [quantities, setQuantities] = useState<string[]>(() =>
    invoice.lines.map((line) => String(line.quantity)),
  );
  const [error, setError] = useState<string | null>(null);
  const updateCustomer = useUpdateCustomer(() => onClose());
  const updateBill = useUpdateBill((saved) => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    if (
      !customer ||
      (trimmedName === customer.name && trimmedPhone === customer.phone)
    ) {
      onClose();
      return;
    }
    updateCustomer.mutate({
      id: saved.customerId,
      patch: { name: trimmedName, phone: trimmedPhone },
    });
  });
  const busy = updateBill.isPending || updateCustomer.isPending;

  function save() {
    setError(null);
    const lines = invoice.lines.map((line, index) => ({
      variantId: line.variantId,
      quantity: Number(quantities[index]),
    }));
    if (
      lines.some(
        (line) => !Number.isFinite(line.quantity) || line.quantity <= 0,
      )
    ) {
      setError("Every product needs a quantity above zero.");
      return;
    }
    if (name.trim().length < 2) {
      setError("Enter the customer name.");
      return;
    }
    updateBill.mutate({ id: invoice.id, request: { lines } });
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogTitle>Edit bill {invoice.invoiceNo}</DialogTitle>
        <DialogDescription>
          Change the customer details or how many of each product the bill
          carries. The price, HSN, GST and discount stay as billed.
        </DialogDescription>

        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="bill-edit-name">Customer name *</Label>
              <Input
                id="bill-edit-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="bill-edit-phone">Customer phone number *</Label>
              <Input
                id="bill-edit-phone"
                value={phone}
                inputMode="tel"
                onChange={(event) => setPhone(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              Products
            </p>
            {invoice.lines.map((line, index) => (
              <div
                key={`${line.variantId}-${index}`}
                className="grid items-end gap-2 rounded-2xl border p-3 sm:grid-cols-[1fr_7rem]"
              >
                <div>
                  <p className="text-sm font-medium">{line.description}</p>
                  <p className="text-muted-foreground text-xs">
                    HSN {line.hsnCode} · {formatINR(line.rate)} ·{" "}
                    {formatINR(line.lineTotal)} billed
                  </p>
                </div>
                <div>
                  <Label htmlFor={`bill-edit-qty-${index}`}>Quantity</Label>
                  <Input
                    id={`bill-edit-qty-${index}`}
                    type="number"
                    min="0.01"
                    step="any"
                    value={quantities[index] ?? ""}
                    onChange={(event) =>
                      setQuantities((current) =>
                        current.map((value, position) =>
                          position === index ? event.target.value : value,
                        ),
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          {updateBill.error ? (
            <p className="text-destructive text-sm">
              {errorText(updateBill.error, "The bill could not be saved.")}
            </p>
          ) : null}
          {updateCustomer.error ? (
            <p className="text-destructive text-sm">
              {errorText(
                updateCustomer.error,
                "The customer details could not be saved.",
              )}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={save} disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function BillDeleteDialog({
  invoice,
  customerName,
  onClose,
}: {
  invoice: SalesInvoice;
  customerName?: string;
  onClose: () => void;
}) {
  const deleteBill = useDeleteBill(onClose);
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-w-md">
        <DialogTitle>Delete bill {invoice.invoiceNo}?</DialogTitle>
        <DialogDescription>
          {customerName ?? invoice.customerId} ·{" "}
          {formatINR(invoice.totals.grandTotal)}. The bill and the receipts that
          paid it are removed from the list; this cannot be undone.
        </DialogDescription>
        {deleteBill.error ? (
          <p className="text-destructive mt-4 text-sm">
            {errorText(deleteBill.error, "The bill could not be deleted.")}
          </p>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={deleteBill.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={() => deleteBill.mutate({ id: invoice.id })}
            disabled={deleteBill.isPending}
          >
            {deleteBill.isPending ? "Deleting…" : "Delete bill"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
