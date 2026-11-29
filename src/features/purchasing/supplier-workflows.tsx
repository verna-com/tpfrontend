"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import {
  CatalogLinePicker,
  WorkflowDialog,
  WorkflowError,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import { useLocations } from "@/hooks/use-inventory";
import { useBranch } from "@/hooks/use-org-context";
import {
  useCreatePurchaseOrder,
  useCreatePurchaseReturn,
  useCreateSupplier,
  useSuppliers,
  useUpdateSupplier,
} from "@/hooks/use-purchasing";
import { useQueryScope } from "@/hooks/use-query-scope";
import { toPaise, toRupees } from "@/lib/money";
import type { Product } from "@/types/product-master";
import type {
  PurchaseOrder,
  PurchaseReturn,
  Supplier,
  SupplierType,
} from "@/types/purchasing";

const STATES = [
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "29", name: "Karnataka" },
  { code: "27", name: "Maharashtra" },
];

export function SupplierFormDialog({
  open,
  onOpenChange,
  supplier,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: Supplier | null;
}) {
  const isEdit = Boolean(supplier);
  const [code, setCode] = useState(
    () => supplier?.code ?? `SUP-${String(Date.now()).slice(-4)}`,
  );
  const [name, setName] = useState(supplier?.name ?? "");
  const [type, setType] = useState<SupplierType>(
    supplier?.type ?? "distributor",
  );
  const [contact, setContact] = useState(supplier?.contactPersons[0] ?? "");
  const [phone, setPhone] = useState(supplier?.phones[0] ?? "");
  const [email, setEmail] = useState(supplier?.email ?? "");
  const [gstin, setGstin] = useState(supplier?.gstin ?? "");
  const [pan, setPan] = useState(supplier?.pan ?? "");
  const [address, setAddress] = useState(supplier?.billingAddress ?? "");
  const [stateCode, setStateCode] = useState(supplier?.stateCode ?? "32");
  const [paymentTerms, setPaymentTerms] = useState(
    supplier ? String(supplier.paymentTerms) : "30",
  );
  const [creditLimit, setCreditLimit] = useState(
    supplier ? String(toRupees(supplier.creditLimit)) : "100000",
  );
  const [leadTimeDays, setLeadTimeDays] = useState(
    supplier ? String(supplier.leadTimeDays) : "7",
  );
  const [status, setStatus] = useState<Supplier["status"]>(
    supplier?.status ?? "active",
  );

  const create = useCreateSupplier(() => {
    toast.success("Supplier created");
    onOpenChange(false);
  });
  const update = useUpdateSupplier(() => {
    toast.success("Supplier updated");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const stateObj = STATES.find((s) => s.code === stateCode) ?? STATES[0]!;
    const payload: Omit<Supplier, "id"> = {
      code: code.trim(),
      name: name.trim(),
      type,
      contactPersons: [contact.trim() || name.trim()],
      phones: [phone.trim()],
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}),
      ...(pan.trim() ? { pan: pan.trim().toUpperCase() } : {}),
      billingAddress: address.trim(),
      state: stateObj.name,
      stateCode: stateObj.code,
      paymentTerms: Number(paymentTerms) || 0,
      creditLimit: toPaise(Number(creditLimit) || 0),
      defaultCurrency: "INR",
      divisionIds: supplier?.divisionIds ?? ["tiles"],
      brandIds: supplier?.brandIds ?? [],
      leadTimeDays: Number(leadTimeDays) || 0,
      status,
      rating: supplier?.rating ?? 4,
      documents: supplier?.documents ?? [],
    };
    if (isEdit && supplier) {
      update.mutate({ id: supplier.id, patch: payload });
    } else {
      create.mutate(payload);
    }
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${supplier?.name}` : "New supplier"}
      description="Supplier master, GST state (CGST/SGST vs IGST) and payment terms."
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Supplier code" htmlFor="sup-code">
            <input
              id="sup-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(e) => setCode(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Supplier name" htmlFor="sup-name">
            <input
              id="sup-name"
              className={workflowInputClass}
              value={name}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Supplier type" htmlFor="sup-type">
            <select
              id="sup-type"
              className={workflowSelectClass}
              value={type}
              onChange={(e) => setType(e.target.value as SupplierType)}
            >
              <option value="manufacturer">Manufacturer</option>
              <option value="distributor">Distributor</option>
              <option value="brand-principal">Brand Principal</option>
              <option value="local-trader">Local Trader</option>
            </select>
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Contact person" htmlFor="sup-contact">
            <input
              id="sup-contact"
              className={workflowInputClass}
              value={contact}
              required
              onChange={(e) => setContact(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Phone" htmlFor="sup-phone">
            <input
              id="sup-phone"
              className={workflowInputClass}
              value={phone}
              required
              onChange={(e) => setPhone(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Email" htmlFor="sup-email">
            <input
              id="sup-email"
              type="email"
              className={workflowInputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="GSTIN" htmlFor="sup-gstin">
            <input
              id="sup-gstin"
              className={workflowInputClass}
              value={gstin}
              maxLength={15}
              onChange={(e) => setGstin(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="PAN" htmlFor="sup-pan">
            <input
              id="sup-pan"
              className={workflowInputClass}
              value={pan}
              maxLength={10}
              onChange={(e) => setPan(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="State" htmlFor="sup-state">
            <select
              id="sup-state"
              className={workflowSelectClass}
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
            >
              {STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
          </WorkflowField>
        </div>

        <WorkflowField label="Billing address" htmlFor="sup-addr">
          <input
            id="sup-addr"
            className={workflowInputClass}
            value={address}
            required
            onChange={(e) => setAddress(e.target.value)}
          />
        </WorkflowField>

        <div className="grid gap-3 sm:grid-cols-4">
          <WorkflowField label="Payment terms (days)" htmlFor="sup-terms">
            <input
              id="sup-terms"
              type="number"
              min="0"
              className={workflowInputClass}
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Credit limit (₹)" htmlFor="sup-limit">
            <input
              id="sup-limit"
              type="number"
              min="0"
              className={workflowInputClass}
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Lead time (days)" htmlFor="sup-lead">
            <input
              id="sup-lead"
              type="number"
              min="0"
              className={workflowInputClass}
              value={leadTimeDays}
              onChange={(e) => setLeadTimeDays(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Status" htmlFor="sup-status">
            <select
              id="sup-status"
              className={workflowSelectClass}
              value={status}
              onChange={(e) => setStatus(e.target.value as Supplier["status"])}
            >
              <option value="active">Active</option>
              <option value="on-hold">On hold</option>
              <option value="blocked">Blocked</option>
            </select>
          </WorkflowField>
        </div>

        <WorkflowError error={create.error ?? update.error} />
        <WorkflowFormActions
          pending={create.isPending || update.isPending}
          submitLabel={isEdit ? "Save supplier" : "Create supplier"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

interface POLineDraft {
  key: number;
  variantId: string;
  description: string;
  hsnCode: string;
  taxId: string;
  unit: string;
  qty: string;
  rate: string;
}

const newPOLine = (): POLineDraft => ({
  key: Date.now() + Math.random(),
  variantId: "",
  description: "",
  hsnCode: "6907",
  taxId: "tax-18",
  unit: "",
  qty: "10",
  rate: "0",
});

export function PurchaseOrderCreateDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { scope } = useQueryScope();
  const { accessibleBranches } = useBranch();
  const suppliers = useSuppliers({ pageSize: 500 });
  const locations = useLocations({ pageSize: 100 });

  const [branchId, setBranchId] = useState(
    scope.branchId ??
      (accessibleBranches.length === 1 ? accessibleBranches[0]!.id : ""),
  );
  const [supplierId, setSupplierId] = useState("");
  const [deliveryLocationId, setDeliveryLocationId] = useState("");
  const [expectedDate, setExpectedDate] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  );
  const [lines, setLines] = useState<POLineDraft[]>([newPOLine()]);
  const [notes, setNotes] = useState("");

  const create = useCreatePurchaseOrder(() => {
    toast.success("Purchase order created");
    setSupplierId("");
    setLines([newPOLine()]);
    setNotes("");
    onOpenChange(false);
  });

  function updateLine(key: number, patch: Partial<POLineDraft>) {
    setLines((rows) =>
      rows.map((r) => (r.key === key ? { ...r, ...patch } : r)),
    );
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!branchId) {
      toast.error("Select a branch");
      return;
    }
    const supplier = suppliers.data?.rows.find((s) => s.id === supplierId);
    const data: Omit<PurchaseOrder, "id" | "poNo" | "revision"> = {
      companyId: scope.companyId ?? "company-tp",
      branchId,
      supplierId,
      orderDate: new Date().toISOString(),
      expectedDate: new Date(expectedDate).toISOString(),
      deliveryLocationId,
      supplyType:
        supplier?.stateCode && supplier.stateCode !== "32"
          ? "inter-state"
          : "intra-state",
      status: "approved",
      lines: lines.map((l) => ({
        variantId: l.variantId,
        description: l.description || "Purchase item",
        hsnCode: l.hsnCode,
        purchaseUnit: l.unit,
        orderedQty: Number(l.qty) || 1,
        receivedQty: 0,
        rejectedQty: 0,
        billedQty: 0,
        rate: toPaise(Number(l.rate) || 0),
        discount: 0,
        taxId: l.taxId,
      })),
      freight: 0,
      otherCharges: 0,
      paymentTerms: supplier?.paymentTerms ?? 30,
      terms: "Standard supplier terms",
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      approvalRequired: false,
    };
    create.mutate({ data, scopeOverride: { ...scope, branchId } });
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New purchase order"
      description="Create a purchase order to a supplier for delivery to a branch location."
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <WorkflowField label="Branch" htmlFor="po-branch">
            <select
              id="po-branch"
              className={workflowSelectClass}
              value={branchId}
              required
              onChange={(e) => {
                setBranchId(e.target.value);
                setDeliveryLocationId("");
              }}
            >
              <option value="">Select branch</option>
              {accessibleBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Supplier" htmlFor="po-supplier">
            <select
              id="po-supplier"
              className={workflowSelectClass}
              value={supplierId}
              required
              onChange={(e) => setSupplierId(e.target.value)}
            >
              <option value="">Select supplier</option>
              {(suppliers.data?.rows ?? [])
                .filter((s) => s.status === "active")
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.name}
                  </option>
                ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Delivery location" htmlFor="po-loc">
            <select
              id="po-loc"
              className={workflowSelectClass}
              value={deliveryLocationId}
              required
              onChange={(e) => setDeliveryLocationId(e.target.value)}
            >
              <option value="">Select location</option>
              {(locations.data?.rows ?? [])
                .filter((l) => l.branchId === branchId && l.status === "active")
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Expected delivery" htmlFor="po-exp">
            <input
              id="po-exp"
              type="date"
              className={workflowInputClass}
              value={expectedDate}
              required
              onChange={(e) => setExpectedDate(e.target.value)}
            />
          </WorkflowField>
        </div>

        <div className="space-y-3">
          {lines.map((line, idx) => (
            <div key={line.key} className="space-y-3 rounded-2xl border p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Line {idx + 1}</p>
                {lines.length > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setLines((rows) => rows.filter((r) => r.key !== line.key))
                    }
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <CatalogLinePicker
                labelPrefix={`Line ${idx + 1}`}
                variantId={line.variantId}
                batchId=""
                unit={line.unit}
                unitType="purchase"
                onVariantChange={(variantId, product: Product) =>
                  updateLine(line.key, {
                    variantId,
                    description: product.name,
                    hsnCode: product.hsnCode,
                    taxId: product.taxId,
                    unit: product.purchaseUnit,
                  })
                }
                onBatchChange={() => {}}
                onUnitChange={(unit) => updateLine(line.key, { unit })}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <WorkflowField
                  label="Ordered quantity"
                  htmlFor={`po-qty-${line.key}`}
                >
                  <input
                    id={`po-qty-${line.key}`}
                    type="number"
                    min="1"
                    className={workflowInputClass}
                    value={line.qty}
                    required
                    onChange={(e) =>
                      updateLine(line.key, { qty: e.target.value })
                    }
                  />
                </WorkflowField>
                <WorkflowField
                  label="Purchase rate (₹)"
                  htmlFor={`po-rate-${line.key}`}
                >
                  <input
                    id={`po-rate-${line.key}`}
                    type="number"
                    min="0"
                    step="0.01"
                    className={workflowInputClass}
                    value={line.rate}
                    required
                    onChange={(e) =>
                      updateLine(line.key, { rate: e.target.value })
                    }
                  />
                </WorkflowField>
              </div>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setLines((rows) => [...rows, newPOLine()])}
        >
          Add line
        </Button>

        <WorkflowField label="Notes" htmlFor="po-notes">
          <input
            id="po-notes"
            className={workflowInputClass}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </WorkflowField>

        <WorkflowError error={create.error} />
        <WorkflowFormActions
          pending={create.isPending}
          submitLabel="Create purchase order"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function PurchaseReturnCreateDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { scope } = useQueryScope();
  const { accessibleBranches } = useBranch();
  const suppliers = useSuppliers({ pageSize: 500 });
  const [branchId, setBranchId] = useState(
    scope.branchId ??
      (accessibleBranches.length === 1 ? accessibleBranches[0]!.id : ""),
  );
  const [supplierId, setSupplierId] = useState("");
  const [reason, setReason] = useState<PurchaseReturn["reason"]>("damaged");
  const [settlementMode, setSettlementMode] = useState<
    PurchaseReturn["settlementMode"]
  >("credit-note-expected");
  const [variantId, setVariantId] = useState("");
  const [unit, setUnit] = useState("");
  const [description, setDescription] = useState("");
  const [hsnCode, setHsnCode] = useState("6907");
  const [taxId, setTaxId] = useState("tax-18");
  const [qty, setQty] = useState("1");
  const [rate, setRate] = useState("0");

  const create = useCreatePurchaseReturn(() => {
    toast.success("Purchase return created");
    setSupplierId("");
    setVariantId("");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!branchId) {
      toast.error("Select a branch");
      return;
    }
    const qtyNum = Number(qty) || 1;
    create.mutate({
      data: {
        supplierId,
        reason,
        settlementMode,
        status: "posted",
        replacementTracking: settlementMode === "replacement",
        lines: [
          {
            variantId,
            description: description || "Returned item",
            hsnCode,
            purchaseUnit: unit,
            orderedQty: qtyNum,
            receivedQty: qtyNum,
            acceptedQty: 0,
            damagedQty: qtyNum,
            shortQty: 0,
            excessQty: 0,
            rejectedQty: qtyNum,
            billedQty: 0,
            rate: toPaise(Number(rate) || 0),
            discount: 0,
            taxId,
            serialNumbers: [],
          },
        ],
      },
      scopeOverride: { ...scope, branchId },
    });
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New purchase return"
      description="Return damaged, wrong or excess goods to supplier and issue a debit note."
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Branch" htmlFor="prn-branch">
            <select
              id="prn-branch"
              className={workflowSelectClass}
              value={branchId}
              required
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select branch</option>
              {accessibleBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Supplier" htmlFor="prn-supplier">
            <select
              id="prn-supplier"
              className={workflowSelectClass}
              value={supplierId}
              required
              onChange={(e) => setSupplierId(e.target.value)}
            >
              <option value="">Select supplier</option>
              {(suppliers.data?.rows ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Reason" htmlFor="prn-reason">
            <select
              id="prn-reason"
              className={workflowSelectClass}
              value={reason}
              onChange={(e) =>
                setReason(e.target.value as PurchaseReturn["reason"])
              }
            >
              <option value="damaged">Damaged</option>
              <option value="wrong-item">Wrong item</option>
              <option value="shade-mismatch">Shade mismatch</option>
              <option value="quality">Quality issue</option>
              <option value="excess">Excess</option>
              <option value="other">Other</option>
            </select>
          </WorkflowField>
          <WorkflowField label="Settlement mode" htmlFor="prn-settle">
            <select
              id="prn-settle"
              className={workflowSelectClass}
              value={settlementMode}
              onChange={(e) =>
                setSettlementMode(
                  e.target.value as PurchaseReturn["settlementMode"],
                )
              }
            >
              <option value="credit-note-expected">Credit note expected</option>
              <option value="adjust-bill">Adjust bill</option>
              <option value="refund">Refund</option>
              <option value="replacement">Replacement</option>
            </select>
          </WorkflowField>
        </div>

        <CatalogLinePicker
          labelPrefix="Return item"
          variantId={variantId}
          batchId=""
          unit={unit}
          unitType="purchase"
          onVariantChange={(id, product: Product) => {
            setVariantId(id);
            setUnit(product.purchaseUnit);
            setDescription(product.name);
            setHsnCode(product.hsnCode);
            setTaxId(product.taxId);
          }}
          onBatchChange={() => {}}
          onUnitChange={setUnit}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Return quantity" htmlFor="prn-qty">
            <input
              id="prn-qty"
              type="number"
              min="1"
              className={workflowInputClass}
              value={qty}
              required
              onChange={(e) => setQty(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Rate (₹)" htmlFor="prn-rate">
            <input
              id="prn-rate"
              type="number"
              min="0"
              step="0.01"
              className={workflowInputClass}
              value={rate}
              required
              onChange={(e) => setRate(e.target.value)}
            />
          </WorkflowField>
        </div>

        <WorkflowError error={create.error} />
        <WorkflowFormActions
          pending={create.isPending}
          submitLabel="Create return"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}
