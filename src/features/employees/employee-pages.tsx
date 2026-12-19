"use client";

import { useDeferredValue, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import { usePermission } from "@/components/shared/can";
import {
  useOrganisationBranches,
  useOrganisationCompanies,
  useOrganisationLocations,
} from "@/hooks/use-organisation-master";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusPill } from "@/components/shared/status-pill";
import {
  Button,
  Card,
  CardContent,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import {
  useDeleteEmployee,
  useDeleteMasterRow,
  useEmployeeRows,
  useMasterRows,
  useSaveEmployee,
  useSaveMasterRow,
} from "@/hooks/use-employee-master";
import { icons } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  EmployeeDocument,
  EmployeeInput,
  EmployeeRecord,
  MasterKind,
  MasterRecord,
} from "@/types/employee-master";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const emptyEmployee: EmployeeInput = {
  employeeCode: "",
  fullName: "",
  designation: "",
  department: "",
  companyId: "",
  companyName: "",
  locationId: "",
  location: "",
  branchId: "",
  branchCode: "",
  biometricId: "",
  attendanceLocation: "Kalpetta – Head office",
  email: "",
  phone: "",
  bloodGroup: "O+",
  statusId: "",
  typeId: "",
  documents: [],
};

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/** One card holding the page title, the search box and the list. */
function SectionCard({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold">{title}</p>
            {description ? (
              <p className="text-muted-foreground mt-1 text-xs">
                {description}
              </p>
            ) : null}
          </div>
          {actions}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

/** Employee management -> Employee list. */
export function EmployeeListPage() {
  const employees = useEmployeeRows();
  const statuses = useMasterRows("statuses");
  const types = useMasterRows("types");
  const documents = useMasterRows("documents");
  const saveEmployee = useSaveEmployee();
  const deleteEmployee = useDeleteEmployee();
  const canCreate = usePermission("employees:create");
  const canEdit = usePermission("employees:edit");

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [statusFilter, setStatusFilter] = useState("all");
  const [form, setForm] = useState<EmployeeInput | null>(null);
  const [removing, setRemoving] = useState<EmployeeRecord | null>(null);

  const statusMap = useMemo(
    () => new Map((statuses.data ?? []).map((row) => [row.id, row])),
    [statuses.data],
  );
  const typeMap = useMemo(
    () => new Map((types.data ?? []).map((row) => [row.id, row])),
    [types.data],
  );
  const documentMap = useMemo(
    () => new Map((documents.data ?? []).map((row) => [row.id, row])),
    [documents.data],
  );

  const rows = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    return (employees.data ?? []).filter((row) => {
      if (statusFilter !== "all" && row.statusId !== statusFilter) return false;
      if (!term) return true;
      return [
        row.fullName,
        row.employeeCode,
        row.designation,
        row.department,
        row.email,
        row.phone,
        row.biometricId,
      ].some((value) => value.toLowerCase().includes(term));
    });
  }, [deferredSearch, employees.data, statusFilter]);

  const columns = useMemo<ColumnDef<EmployeeRecord>[]>(
    () => [
      {
        id: "employee",
        accessorKey: "fullName",
        header: "Employee",
        cell: ({ row }) => (
          <div className="min-w-40">
            <p className="font-medium">{row.original.fullName}</p>
            <p className="text-muted-foreground text-xs">
              {[row.original.employeeCode, row.original.designation]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {row.original.department ? (
              <p className="text-muted-foreground text-xs">
                {row.original.department}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "documents",
        header: "Documents",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex max-w-52 flex-wrap gap-1">
            {row.original.documents.length ? (
              row.original.documents.map((document) => (
                <span
                  key={document.id}
                  className="bg-muted rounded-md px-1.5 py-0.5 text-xs"
                  title={document.number}
                >
                  {documentMap.get(document.documentId)?.name ?? "Document"}
                </span>
              ))
            ) : (
              <span className="text-muted-foreground text-xs">—</span>
            )}
          </div>
        ),
      },
      {
        accessorKey: "companyName",
        header: "Company",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{row.original.companyName}</span>
        ),
      },
      {
        accessorKey: "location",
        header: "Location",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{row.original.location}</span>
        ),
      },
      {
        accessorKey: "branchCode",
        header: "Branch",
        cell: ({ row }) => (
          <span className="font-medium tabular-nums">
            {row.original.branchCode}
          </span>
        ),
      },
      {
        accessorKey: "biometricId",
        header: "Biometric ID",
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.biometricId}</span>
        ),
      },
      {
        accessorKey: "email",
        header: "Email",
        cell: ({ row }) => (
          <span className="text-xs whitespace-nowrap">
            {row.original.email}
          </span>
        ),
      },
      {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ row }) => (
          <span className="text-xs whitespace-nowrap">
            {row.original.phone}
          </span>
        ),
      },
      {
        accessorKey: "bloodGroup",
        header: "Blood",
        cell: ({ row }) => row.original.bloodGroup || "—",
      },
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => (
          <StatusPill
            value={statusMap.get(row.original.statusId)?.name ?? "—"}
          />
        ),
      },
      {
        id: "type",
        header: "Type",
        enableSorting: false,
        cell: ({ row }) =>
          typeMap.get(row.original.typeId)?.name ?? (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1.5">
            <Button
              size="icon-sm"
              variant="outline"
              disabled={!canEdit}
              aria-label={`Edit ${row.original.fullName}`}
              title="Edit"
              onClick={() => setForm(row.original)}
            >
              <icons.FilePen className="size-4" aria-hidden="true" />
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              disabled={!canEdit}
              aria-label={`Delete ${row.original.fullName}`}
              title="Delete"
              onClick={() => setRemoving(row.original)}
            >
              <icons.Trash2 className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ),
      },
    ],
    [canEdit, documentMap, statusMap, typeMap],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee list"
        description="Every employee with their company, location, branch, biometric ID, contact details, blood group and documents."
      />
      <SectionCard
        title="Employees"
        description={`${rows.length} employee${rows.length === 1 ? "" : "s"} in this list.`}
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="employee-search" className="sr-only">
                Search employees
              </label>
              <Input
                id="employee-search"
                value={search}
                placeholder="Search name, code, biometric ID"
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {(statuses.data ?? []).map((status) => (
                  <SelectItem key={status.id} value={status.id}>
                    {status.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={() => setForm({ ...emptyEmployee })}
              disabled={!canCreate}
            >
              <icons.Plus className="mr-1 size-4" aria-hidden="true" />
              New employee
            </Button>
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={rows}
          isLoading={employees.isLoading}
          manualPagination={false}
          initialPageSize={25}
          emptyTitle="No employees"
          emptyDescription="Add an employee to see them in this list."
        />
      </SectionCard>

      {form ? (
        <EmployeeFormDialog
          key={form.id ?? "new"}
          value={form}
          statuses={statuses.data ?? []}
          types={types.data ?? []}
          documents={documents.data ?? []}
          saving={saveEmployee.isPending}
          onClose={() => setForm(null)}
          onSave={(input) =>
            saveEmployee.mutate(input, {
              onSuccess: () => {
                toast.success(input.id ? "Employee updated" : "Employee added");
                setForm(null);
              },
              onError: (error) =>
                toast.error(errorText(error, "Could not save")),
            })
          }
        />
      ) : null}

      {removing ? (
        <Dialog
          open
          onOpenChange={(open) => (open ? undefined : setRemoving(null))}
        >
          <DialogContent className="max-w-md">
            <DialogTitle>Delete {removing.fullName}?</DialogTitle>
            <DialogDescription>
              The employee and their documents are removed from the list.
            </DialogDescription>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRemoving(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={deleteEmployee.isPending}
                onClick={() =>
                  deleteEmployee.mutate(removing.id, {
                    onSuccess: () => {
                      toast.success("Employee deleted");
                      setRemoving(null);
                    },
                    onError: (error) =>
                      toast.error(errorText(error, "Could not delete")),
                  })
                }
              >
                Delete
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

/** Add or edit one employee, with any number of documents. */
function EmployeeFormDialog({
  value,
  statuses,
  types,
  documents,
  saving,
  onClose,
  onSave,
}: {
  value: EmployeeInput;
  statuses: MasterRecord[];
  types: MasterRecord[];
  documents: MasterRecord[];
  saving: boolean;
  onClose: () => void;
  onSave: (input: EmployeeInput) => void;
}) {
  const [form, setForm] = useState<EmployeeInput>({
    ...value,
    statusId: value.statusId || statuses[0]?.id || "",
    typeId: value.typeId || types[0]?.id || "",
  });
  const patch = (changes: Partial<EmployeeInput>) =>
    setForm((current) => ({ ...current, ...changes }));

  const companies = useOrganisationCompanies().data ?? [];
  const branches = useOrganisationBranches().data ?? [];
  const locations = useOrganisationLocations().data ?? [];
  // A selected inactive record stays visible while editing so it can be kept.
  const companyOptions = companies.filter(
    (company) => company.status === "active" || company.id === form.companyId,
  );
  const branchOptions = branches.filter(
    (branch) =>
      branch.companyId === form.companyId &&
      (branch.status === "active" || branch.id === form.branchId),
  );
  const locationOptions = locations.filter(
    (location) =>
      location.branchId === form.branchId &&
      (location.status === "active" || location.id === form.locationId),
  );

  const selectCompany = (companyId: string) => {
    const company = companies.find((item) => item.id === companyId);
    patch({
      companyId,
      companyName: company?.name ?? "",
      branchId: "",
      branchCode: "",
      locationId: "",
      location: "",
    });
  };

  const selectBranch = (branchId: string) => {
    const branch = branches.find((item) => item.id === branchId);
    patch({
      branchId,
      branchCode: branch?.code ?? "",
      locationId: "",
      location: "",
    });
  };

  const selectLocation = (locationId: string) => {
    const location = locations.find((item) => item.id === locationId);
    patch({ locationId, location: location?.name ?? "" });
  };

  const setDocument = (id: string, changes: Partial<EmployeeDocument>) =>
    patch({
      documents: form.documents.map((document) =>
        document.id === id ? { ...document, ...changes } : document,
      ),
    });

  const addDocument = () =>
    patch({
      documents: [
        ...form.documents,
        {
          id: `doc-${Date.now()}`,
          documentId: documents[0]?.id ?? "",
          number: "",
        },
      ],
    });

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
        <DialogTitle>{form.id ? "Edit employee" : "New employee"}</DialogTitle>
        <DialogDescription>
          Three parts: basic details, company details with the attendance
          location, and contact details with the documents held for the
          employee. Add as many documents as needed.
        </DialogDescription>

        <EmployeeSection
          title="Basic details"
          summary="Name, code, designation, department, status and type"
          icon={<icons.User className="size-4" aria-hidden="true" />}
          defaultOpen
          className="mt-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Employee name">
              <Input
                value={form.fullName}
                onChange={(event) => patch({ fullName: event.target.value })}
              />
            </Field>
            <Field label="Employee code">
              <Input
                value={form.employeeCode}
                placeholder="EMP0011"
                onChange={(event) =>
                  patch({ employeeCode: event.target.value })
                }
              />
            </Field>
            <Field label="Designation">
              <Input
                value={form.designation}
                onChange={(event) => patch({ designation: event.target.value })}
              />
            </Field>
            <Field label="Department">
              <Input
                value={form.department}
                onChange={(event) => patch({ department: event.target.value })}
              />
            </Field>
            <Field label="Employee status">
              <Select
                value={form.statusId}
                onValueChange={(statusId) => patch({ statusId })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map((status) => (
                    <SelectItem key={status.id} value={status.id}>
                      {status.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Employee type">
              <Select
                value={form.typeId}
                onValueChange={(typeId) => patch({ typeId })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  {types.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        </EmployeeSection>

        <EmployeeSection
          title="Company details"
          summary={`${form.companyName || "No company"} · ${form.location || "No location"} · ${form.attendanceLocation || "No attendance location"}`}
          icon={<icons.Building2 className="size-4" aria-hidden="true" />}
          defaultOpen
          className="mt-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Entry company">
              <Select
                value={form.companyId}
                onValueChange={selectCompany}
                disabled={companyOptions.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select company" />
                </SelectTrigger>
                <SelectContent>
                  {companyOptions.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Branch">
              <Select
                value={form.branchId}
                onValueChange={selectBranch}
                disabled={!form.companyId}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      form.companyId
                        ? "Select branch"
                        : "Select a company first"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {branchOptions.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.code} · {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Location">
              <Select
                value={form.locationId}
                onValueChange={selectLocation}
                disabled={!form.branchId}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      form.branchId
                        ? "Select location"
                        : "Select a branch first"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {locationOptions.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Biometric ID">
              <Input
                value={form.biometricId}
                onChange={(event) => patch({ biometricId: event.target.value })}
              />
            </Field>
            <Field label="Attendance location" className="sm:col-span-2">
              <SearchSelect
                value={form.attendanceLocation}
                onChange={(attendanceLocation) => patch({ attendanceLocation })}
                options={attendanceOptions}
                placeholder="Select the attendance location"
                searchPlaceholder="Search office or site"
                emptyText="No attendance location found."
              />
              <p className="text-muted-foreground text-xs">
                The office or site where this employee punches attendance.
              </p>
            </Field>
          </div>
        </EmployeeSection>

        <EmployeeSection
          title="Contact and documents"
          summary={`${form.phone || "No phone"} · ${form.email || "No email"} · ${form.documents.length} document${form.documents.length === 1 ? "" : "s"}`}
          icon={<icons.Contact className="size-4" aria-hidden="true" />}
          className="mt-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Email">
              <Input
                type="email"
                value={form.email}
                onChange={(event) => patch({ email: event.target.value })}
              />
            </Field>
            <Field label="Phone">
              <Input
                value={form.phone}
                onChange={(event) => patch({ phone: event.target.value })}
              />
            </Field>
            <Field label="Blood group">
              <Select
                value={form.bloodGroup}
                onValueChange={(bloodGroup) => patch({ bloodGroup })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Blood group" />
                </SelectTrigger>
                <SelectContent>
                  {bloodGroups.map((group) => (
                    <SelectItem key={group} value={group}>
                      {group}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="mt-3 space-y-2 rounded-xl border p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Documents</p>
              <Button size="sm" variant="outline" onClick={addDocument}>
                <icons.Plus className="mr-1 size-3.5" aria-hidden="true" />
                Add document
              </Button>
            </div>
            {form.documents.length === 0 ? (
              <p className="text-muted-foreground text-xs">
                No documents yet. Aadhaar, PAN, licence and any other document
                from the document master can be added here.
              </p>
            ) : null}
            {form.documents.map((document) => (
              <div
                key={document.id}
                className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
              >
                <Select
                  value={document.documentId}
                  onValueChange={(documentId) =>
                    setDocument(document.id, { documentId })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Document" />
                  </SelectTrigger>
                  <SelectContent>
                    {documents.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={document.number}
                  placeholder="Number"
                  onChange={(event) =>
                    setDocument(document.id, { number: event.target.value })
                  }
                />
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Remove document"
                  title="Remove"
                  onClick={() =>
                    patch({
                      documents: form.documents.filter(
                        (item) => item.id !== document.id,
                      ),
                    })
                  }
                >
                  <icons.Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        </EmployeeSection>

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={saving || !form.fullName.trim()}
            onClick={() =>
              onSave({
                ...form,
                fullName: form.fullName.trim(),
                employeeCode:
                  form.employeeCode.trim() || form.biometricId || "EMP",
              })
            }
          >
            {saving ? "Saving…" : "Save employee"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** The attendance locations an employee can punch at. */
const attendanceOptions: SearchOption[] = [
  {
    value: "Kalpetta – Head office",
    label: "Kalpetta – Head office",
    hint: "General shift · 9:00 to 18:00",
  },
  {
    value: "Sulthan Bathery – Branch office",
    label: "Sulthan Bathery – Branch office",
    hint: "General shift · 9:00 to 18:00",
  },
  {
    value: "Calicut – Branch office",
    label: "Calicut – Branch office",
    hint: "General shift · 9:00 to 18:00",
  },
  {
    value: "Manjeri – Site office",
    label: "Manjeri – Site office",
    hint: "Site shift · 8:00 to 17:00",
  },
  {
    value: "Any company location",
    label: "Any company location",
    hint: "The employee can punch at any office or site",
  },
];

interface SearchOption {
  value: string;
  label: string;
  hint?: string;
}

/** One part of the employee form. It folds away and shows a summary. */
function EmployeeSection({
  title,
  summary,
  icon,
  defaultOpen = false,
  className,
  children,
}: {
  title: string;
  summary: string;
  icon: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className={cn("rounded-xl border", className)}
    >
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="hover:bg-muted/50 flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="bg-muted text-muted-foreground grid size-8 shrink-0 place-items-center rounded-full">
              {icon}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{title}</span>
              {open ? null : (
                <span className="text-muted-foreground block truncate text-xs">
                  {summary}
                </span>
              )}
            </span>
          </span>
          <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs">
            {open ? "Hide details" : "More details"}
            <icons.ChevronDown
              className={cn(
                "size-4 transition-transform",
                open && "rotate-180",
              )}
              aria-hidden="true"
            />
          </span>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t px-3 py-3">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** A drop-down with a search box, for long option lists. */
function SearchSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SearchOption[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
}) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const selected = options.find((option) => option.value === value);
  const needle = term.trim().toLowerCase();
  const matches = options.filter((option) =>
    option.label.toLowerCase().includes(needle),
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setTerm("");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={placeholder}
          className="h-10 w-full justify-between gap-2 rounded-full px-4 font-normal"
        >
          <span
            className={cn("truncate", !selected && "text-muted-foreground")}
          >
            {selected?.label ?? placeholder}
          </span>
          <icons.ChevronsUpDown
            className="size-4 shrink-0 opacity-60"
            aria-hidden="true"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] p-2"
      >
        <div className="relative">
          <icons.Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            autoFocus
            value={term}
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            className="pl-9"
            onChange={(event) => setTerm(event.target.value)}
          />
        </div>
        <div
          role="listbox"
          className="mt-2 max-h-56 space-y-0.5 overflow-y-auto"
        >
          {matches.length === 0 ? (
            <p className="text-muted-foreground px-2 py-3 text-xs">
              {emptyText}
            </p>
          ) : null}
          {matches.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
                setTerm("");
              }}
              className={cn(
                "hover:bg-muted flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm",
                option.value === value && "bg-muted",
              )}
            >
              <span className="min-w-0">
                <span className="block truncate">{option.label}</span>
                {option.hint ? (
                  <span className="text-muted-foreground block truncate text-xs">
                    {option.hint}
                  </span>
                ) : null}
              </span>
              {option.value === value ? (
                <icons.Check className="size-4 shrink-0" aria-hidden="true" />
              ) : null}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

const masterCopy: Record<
  MasterKind,
  { title: string; cardTitle: string; description: string; placeholder: string }
> = {
  statuses: {
    title: "Employee status",
    cardTitle: "Statuses",
    description:
      "Permanent, contract and the other statuses an employee record can hold.",
    placeholder: "Permanent",
  },
  types: {
    title: "Employee type",
    cardTitle: "Types",
    description:
      "Contractor, worker, employee and any other way of engaging staff.",
    placeholder: "Contractor",
  },
  documents: {
    title: "Document master",
    cardTitle: "Documents",
    description:
      "Aadhaar, PAN and every other document the employee list can hold.",
    placeholder: "Aadhaar",
  },
};

/** One of the three name-only masters: status, type or document. */
function EmployeeMasterPage({ kind }: { kind: MasterKind }) {
  const query = useMasterRows(kind);
  const save = useSaveMasterRow(kind);
  const remove = useDeleteMasterRow(kind);
  const canManageMasters = usePermission("masters:manage");
  const canCreateEmployees = usePermission("employees:create");
  const canEdit = canManageMasters || canCreateEmployees;
  const [editing, setEditing] = useState<{ id?: string; name: string } | null>(
    null,
  );
  const [removing, setRemoving] = useState<MasterRecord | null>(null);
  const copy = masterCopy[kind];

  const columns = useMemo<ColumnDef<MasterRecord>[]>(
    () => [
      { accessorKey: "name", header: "Name" },
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => (
          <StatusPill value={row.original.active ? "Active" : "Inactive"} />
        ),
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1.5">
            <Button
              size="icon-sm"
              variant="outline"
              disabled={!canEdit}
              aria-label={`Edit ${row.original.name}`}
              title="Edit"
              onClick={() =>
                setEditing({ id: row.original.id, name: row.original.name })
              }
            >
              <icons.FilePen className="size-4" aria-hidden="true" />
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              disabled={!canEdit}
              aria-label={`Delete ${row.original.name}`}
              title="Delete"
              onClick={() => setRemoving(row.original)}
            >
              <icons.Trash2 className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ),
      },
    ],
    [canEdit],
  );

  return (
    <SectionCard
      title={copy.cardTitle}
      description={copy.description}
      actions={
        <Button disabled={!canEdit} onClick={() => setEditing({ name: "" })}>
          <icons.Plus className="mr-1 size-4" aria-hidden="true" />
          Add
        </Button>
      }
    >
      <DataTable
        columns={columns}
        data={query.data ?? []}
        isLoading={query.isLoading}
        manualPagination={false}
        initialPageSize={25}
        emptyTitle={`No ${copy.title.toLowerCase()} yet`}
        emptyDescription="Add the first one to use it on the employee list."
      />

      {editing ? (
        <Dialog
          open
          onOpenChange={(open) => (open ? undefined : setEditing(null))}
        >
          <DialogContent className="max-w-md">
            <DialogTitle>
              {editing.id
                ? `Edit ${copy.title.toLowerCase()}`
                : `Add ${copy.title.toLowerCase()}`}
            </DialogTitle>
            <DialogDescription>{copy.description}</DialogDescription>
            <div className="mt-4 space-y-2">
              <Label className="text-xs">Name</Label>
              <Input
                value={editing.name}
                placeholder={copy.placeholder}
                autoFocus
                onChange={(event) =>
                  setEditing({ ...editing, name: event.target.value })
                }
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button
                disabled={save.isPending || !editing.name.trim()}
                onClick={() =>
                  save.mutate(
                    { id: editing.id, name: editing.name.trim(), active: true },
                    {
                      onSuccess: () => {
                        toast.success("Saved");
                        setEditing(null);
                      },
                      onError: (error) =>
                        toast.error(errorText(error, "Could not save")),
                    },
                  )
                }
              >
                Save
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}

      {removing ? (
        <Dialog
          open
          onOpenChange={(open) => (open ? undefined : setRemoving(null))}
        >
          <DialogContent className="max-w-md">
            <DialogTitle>Delete {removing.name}?</DialogTitle>
            <DialogDescription>
              It is removed from this master and no longer offered on the
              employee form.
            </DialogDescription>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRemoving(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={remove.isPending}
                onClick={() =>
                  remove.mutate(removing.id, {
                    onSuccess: () => {
                      toast.success("Deleted");
                      setRemoving(null);
                    },
                    onError: (error) =>
                      toast.error(errorText(error, "Could not delete")),
                  })
                }
              >
                Delete
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </SectionCard>
  );
}

export function EmployeeStatusMasterPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee status"
        description="Master of the statuses an employee record can hold."
      />
      <EmployeeMasterPage kind="statuses" />
    </div>
  );
}

export function EmployeeTypeMasterPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee type"
        description="Master of the ways staff are engaged: contractor, worker, employee."
      />
      <EmployeeMasterPage kind="types" />
    </div>
  );
}

export function DocumentMasterPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Document master"
        description="Master of the documents collected for an employee, such as Aadhaar and PAN."
      />
      <EmployeeMasterPage kind="documents" />
    </div>
  );
}
