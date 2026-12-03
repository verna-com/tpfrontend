"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { ModuleScreen, ResourceTable } from "@/components/shared/module-screen";
import {
  WorkflowDialog,
  WorkflowError,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import { usePermission } from "@/components/shared/can";
import {
  useAdminBranches,
  useAdminCompanies,
  useAdminUsers,
  useCreateBranch,
  useCreateUser,
  useUpdateBranch,
  useUpdateCompany,
  useUpdateUser,
} from "@/hooks/use-admin";
import {
  useCreateLocation,
  useLocations,
  useUpdateLocation,
} from "@/hooks/use-inventory";
import { roles } from "@/lib/permissions";
import type { Branch, BranchType, Company, User } from "@/types/domain";
import type { Location } from "@/types/inventory";

export function UsersRolesPage() {
  const usersQuery = useAdminUsers();
  const branchesQuery = useAdminBranches();
  const canManage = usePermission("users:edit");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  const users = usersQuery.data ?? [];
  const branches = branchesQuery.data ?? [];
  const roleMap = new Map(roles.map((r) => [r.id, r]));

  return (
    <ModuleScreen
      title="Users & roles"
      description="Manage user accounts, branch access, max discount caps and role permissions."
      query={usersQuery}
      action={
        canManage
          ? {
              label: "New user",
              permission: "users:edit",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Users ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={users.map((u) => ({
              id: u.id,
              name: u.name,
              email: u.email,
              role: roleMap.get(u.roleId)?.name ?? u.roleId,
              branches: u.branchAccess
                .map((bid) => branches.find((b) => b.id === bid)?.code ?? bid)
                .join(", "),
              maxDiscount:
                u.maxDiscountPct === undefined
                  ? "Unlimited"
                  : `${u.maxDiscountPct}%`,
              _raw: u,
            }))}
            columns={[
              { key: "name", label: "Name" },
              { key: "email", label: "Email" },
              { key: "role", label: "Role" },
              { key: "branches", label: "Branch access" },
              { key: "maxDiscount", label: "Max discount" },
              ...(canManage
                ? [
                    {
                      key: "_actions",
                      label: "Actions",
                      render: (_: unknown, row: Record<string, unknown>) => (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditing(row._raw as User)}
                        >
                          Edit
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Role permission matrix</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <div key={role.id} className="space-y-2 rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{role.name}</span>
                <Badge variant="outline">{role.id}</Badge>
              </div>
              <p className="text-muted-foreground text-xs">
                {role.permissions.includes("*")
                  ? "Full system access (all modules & approvals)"
                  : `${role.permissions.length} explicit permissions: ${role.permissions.slice(0, 6).join(", ")}${role.permissions.length > 6 ? "…" : ""}`}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {createOpen ? (
        <UserFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          branches={branches}
        />
      ) : null}
      {editing ? (
        <UserFormDialog
          key={editing.id}
          open={Boolean(editing)}
          onOpenChange={(open) => !open && setEditing(null)}
          user={editing}
          branches={branches}
        />
      ) : null}
    </ModuleScreen>
  );
}

function UserFormDialog({
  open,
  onOpenChange,
  user,
  branches,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: User | null;
  branches: Branch[];
}) {
  const isEdit = Boolean(user);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [roleId, setRoleId] = useState(user?.roleId ?? "billing-clerk");
  const [branchAccess, setBranchAccess] = useState<string[]>(
    user?.branchAccess ?? branches.map((b) => b.id),
  );
  const [maxDiscountPct, setMaxDiscountPct] = useState(
    user?.maxDiscountPct !== undefined ? String(user.maxDiscountPct) : "",
  );

  const create = useCreateUser(() => {
    toast.success("User created");
    onOpenChange(false);
  });
  const update = useUpdateUser(() => {
    toast.success("User updated");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload: Omit<User, "id"> = {
      name: name.trim(),
      email: email.trim(),
      roleId,
      companyAccess: ["company-tp"],
      branchAccess,
      ...(maxDiscountPct.trim() !== ""
        ? { maxDiscountPct: Number(maxDiscountPct) }
        : {}),
    };
    if (isEdit && user) {
      update.mutate({ id: user.id, patch: payload });
    } else {
      create.mutate(payload);
    }
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${user?.name}` : "New user"}
      description="Assign role, branch access and discount cap."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <WorkflowField label="Full name" htmlFor="usr-name">
          <input
            id="usr-name"
            className={workflowInputClass}
            value={name}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </WorkflowField>
        <WorkflowField label="Email / Login ID" htmlFor="usr-email">
          <input
            id="usr-email"
            type="email"
            className={workflowInputClass}
            value={email}
            required
            onChange={(e) => setEmail(e.target.value)}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Role" htmlFor="usr-role">
            <select
              id="usr-role"
              className={workflowSelectClass}
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField
            label="Max discount % (blank = unlimited)"
            htmlFor="usr-disc"
          >
            <input
              id="usr-disc"
              type="number"
              min="0"
              max="100"
              className={workflowInputClass}
              value={maxDiscountPct}
              onChange={(e) => setMaxDiscountPct(e.target.value)}
            />
          </WorkflowField>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Branch access</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {branches.map((b) => (
              <label
                key={b.id}
                className="flex items-center gap-2 rounded-xl border p-2.5 text-sm"
              >
                <input
                  type="checkbox"
                  checked={branchAccess.includes(b.id)}
                  onChange={(e) =>
                    setBranchAccess((prev) =>
                      e.target.checked
                        ? [...prev, b.id]
                        : prev.filter((id) => id !== b.id),
                    )
                  }
                />
                <span>
                  {b.code} · {b.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <WorkflowError error={create.error ?? update.error} />
        <WorkflowFormActions
          pending={create.isPending || update.isPending}
          submitLabel={isEdit ? "Save user" : "Create user"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function BranchesPage() {
  const companiesQuery = useAdminCompanies();
  const branchesQuery = useAdminBranches();
  const canManage = usePermission("masters:manage");
  const [editCompany, setEditCompany] = useState<Company | null>(null);
  const [createBranch, setCreateBranch] = useState(false);
  const [editBranch, setEditBranch] = useState<Branch | null>(null);

  const company = companiesQuery.data?.[0];
  const branches = branchesQuery.data ?? [];

  return (
    <ModuleScreen
      title="Company & branches"
      description="Manage company legal/GST details and showroom/warehouse branches."
      query={branchesQuery}
      action={
        canManage
          ? {
              label: "New branch",
              permission: "masters:manage",
              onClick: () => setCreateBranch(true),
            }
          : undefined
      }
    >
      {company ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle>{company.name}</CardTitle>
            {canManage ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditCompany(company)}
              >
                Edit company
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Legal name</p>
              <p className="font-medium">{company.legalName}</p>
            </div>
            <div>
              <p className="text-muted-foreground">GSTIN</p>
              <p className="font-medium">{company.gstin}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Invoice prefix</p>
              <p className="font-medium">{company.invoicePrefix}</p>
            </div>
            <div className="sm:col-span-3">
              <p className="text-muted-foreground">Registered address</p>
              <p className="font-medium">{company.address}</p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Branches ({branches.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={branches.map((b) => ({
              code: b.code,
              name: b.name,
              type: b.type,
              district: b.district ?? "—",
              state: b.state ?? "Kerala",
              gstin: b.gstin ?? "—",
              email: b.email ?? "—",
              status: b.status ?? "active",
              _raw: b,
            }))}
            columns={[
              { key: "code", label: "Code" },
              { key: "name", label: "Branch name" },
              { key: "type", label: "Type" },
              { key: "district", label: "District" },
              { key: "state", label: "State" },
              { key: "gstin", label: "GSTIN" },
              { key: "email", label: "Email" },
              { key: "status", label: "Status" },
              ...(canManage
                ? [
                    {
                      key: "_actions",
                      label: "Actions",
                      render: (_: unknown, row: Record<string, unknown>) => (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditBranch(row._raw as Branch)}
                        >
                          Edit
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </CardContent>
      </Card>

      {editCompany ? (
        <CompanyEditDialog
          key={editCompany.id}
          open={Boolean(editCompany)}
          onOpenChange={(open) => !open && setEditCompany(null)}
          company={editCompany}
        />
      ) : null}
      {createBranch ? (
        <BranchFormDialog open={createBranch} onOpenChange={setCreateBranch} />
      ) : null}
      {editBranch ? (
        <BranchFormDialog
          key={editBranch.id}
          open={Boolean(editBranch)}
          onOpenChange={(open) => !open && setEditBranch(null)}
          branch={editBranch}
        />
      ) : null}
    </ModuleScreen>
  );
}

function CompanyEditDialog({
  open,
  onOpenChange,
  company,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: Company;
}) {
  const [name, setName] = useState(company.name);
  const [legalName, setLegalName] = useState(company.legalName);
  const [gstin, setGstin] = useState(company.gstin);
  const [address, setAddress] = useState(company.address);
  const [invoicePrefix, setInvoicePrefix] = useState(company.invoicePrefix);

  const update = useUpdateCompany(() => {
    toast.success("Company updated");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    update.mutate({
      id: company.id,
      patch: {
        name: name.trim(),
        legalName: legalName.trim(),
        gstin: gstin.trim().toUpperCase(),
        address: address.trim(),
        invoicePrefix: invoicePrefix.trim().toUpperCase(),
      },
    });
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit company details"
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <WorkflowField label="Display name" htmlFor="co-name">
          <input
            id="co-name"
            className={workflowInputClass}
            value={name}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </WorkflowField>
        <WorkflowField label="Legal name" htmlFor="co-legal">
          <input
            id="co-legal"
            className={workflowInputClass}
            value={legalName}
            required
            onChange={(e) => setLegalName(e.target.value)}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="GSTIN" htmlFor="co-gstin">
            <input
              id="co-gstin"
              className={workflowInputClass}
              value={gstin}
              required
              maxLength={15}
              onChange={(e) => setGstin(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Invoice prefix" htmlFor="co-prefix">
            <input
              id="co-prefix"
              className={workflowInputClass}
              value={invoicePrefix}
              required
              onChange={(e) => setInvoicePrefix(e.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowField label="Registered address" htmlFor="co-addr">
          <input
            id="co-addr"
            className={workflowInputClass}
            value={address}
            required
            onChange={(e) => setAddress(e.target.value)}
          />
        </WorkflowField>
        <WorkflowError error={update.error} />
        <WorkflowFormActions
          pending={update.isPending}
          submitLabel="Save company"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

function BranchFormDialog({
  open,
  onOpenChange,
  branch,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branch?: Branch | null;
}) {
  const isEdit = Boolean(branch);
  const [code, setCode] = useState(branch?.code ?? "");
  const [name, setName] = useState(branch?.name ?? "");
  const [type, setType] = useState<BranchType>(branch?.type ?? "showroom");
  const [address, setAddress] = useState(branch?.address ?? "");
  const [district, setDistrict] = useState(branch?.district ?? "");
  const [pincode, setPincode] = useState(branch?.pincode ?? "");
  const [gstin, setGstin] = useState(branch?.gstin ?? "");
  const [state, setState] = useState(branch?.state ?? "Kerala");
  const [phone, setPhone] = useState(branch?.phones[0] ?? "");
  const [email, setEmail] = useState(branch?.email ?? "");
  const [bankDetails, setBankDetails] = useState(branch?.bankDetails ?? "");
  const [status, setStatus] = useState<NonNullable<Branch["status"]>>(
    branch?.status ?? "active",
  );

  const create = useCreateBranch(() => {
    toast.success("Branch created");
    onOpenChange(false);
  });
  const update = useUpdateBranch(() => {
    toast.success("Branch updated");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload: Omit<Branch, "id"> = {
      companyId: branch?.companyId ?? "company-tp",
      code: code.trim().toUpperCase(),
      name: name.trim(),
      type,
      address: address.trim(),
      ...(district.trim() ? { district: district.trim() } : {}),
      ...(pincode.trim() ? { pincode: pincode.trim() } : {}),
      ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}),
      state: state.trim(),
      phones: phone.trim() ? [phone.trim()] : [],
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(bankDetails.trim() ? { bankDetails: bankDetails.trim() } : {}),
      status,
    };
    if (isEdit && branch) {
      update.mutate({ id: branch.id, patch: payload });
    } else {
      create.mutate(payload);
    }
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${branch?.name}` : "New branch"}
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Branch code" htmlFor="br-code">
            <input
              id="br-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(e) => setCode(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Branch name" htmlFor="br-name">
            <input
              id="br-name"
              className={workflowInputClass}
              value={name}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Type" htmlFor="br-type">
            <select
              id="br-type"
              className={workflowSelectClass}
              value={type}
              onChange={(e) => setType(e.target.value as BranchType)}
            >
              <option value="showroom">Showroom</option>
              <option value="warehouse">Warehouse</option>
              <option value="office">Office</option>
            </select>
          </WorkflowField>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="GSTIN" htmlFor="br-gstin">
            <input
              id="br-gstin"
              className={workflowInputClass}
              value={gstin}
              maxLength={15}
              onChange={(e) => setGstin(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="State" htmlFor="br-state">
            <input
              id="br-state"
              className={workflowInputClass}
              value={state}
              required
              onChange={(e) => setState(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Phone" htmlFor="br-phone">
            <input
              id="br-phone"
              className={workflowInputClass}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </WorkflowField>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="District" htmlFor="br-district">
            <input
              id="br-district"
              className={workflowInputClass}
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="PIN code" htmlFor="br-pincode">
            <input
              id="br-pincode"
              className={workflowInputClass}
              value={pincode}
              maxLength={6}
              onChange={(e) => setPincode(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Email" htmlFor="br-email">
            <input
              id="br-email"
              type="email"
              className={workflowInputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowField label="Address" htmlFor="br-addr">
          <input
            id="br-addr"
            className={workflowInputClass}
            value={address}
            required
            onChange={(e) => setAddress(e.target.value)}
          />
        </WorkflowField>
        <WorkflowField
          label="Bank details (printed on quotes / invoices)"
          htmlFor="br-bank"
        >
          <textarea
            id="br-bank"
            className={workflowInputClass}
            value={bankDetails}
            rows={2}
            onChange={(e) => setBankDetails(e.target.value)}
          />
        </WorkflowField>
        <WorkflowField label="Status" htmlFor="br-status">
          <select
            id="br-status"
            className={workflowSelectClass}
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as NonNullable<Branch["status"]>)
            }
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </WorkflowField>
        <WorkflowError error={create.error ?? update.error} />
        <WorkflowFormActions
          pending={create.isPending || update.isPending}
          submitLabel={isEdit ? "Save branch" : "Create branch"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function LocationsPage() {
  const locationsQuery = useLocations({ pageSize: 200 });
  const branchesQuery = useAdminBranches();
  const usersQuery = useAdminUsers();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Location | null>(null);

  const branches = branchesQuery.data ?? [];
  const users = usersQuery.data ?? [];
  const locations = locationsQuery.data?.rows ?? [];

  return (
    <ModuleScreen
      title="Locations & warehouses"
      description="Manage shop floors, godowns, yards, damaged bays and transit locations."
      query={locationsQuery}
      action={
        canManage
          ? {
              label: "New location",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Locations ({locations.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={locations.map((l) => ({
              code: l.code,
              name: l.name,
              branch:
                branches.find((b) => b.id === l.branchId)?.name ?? l.branchId,
              type: l.type,
              sellable: l.isSellable ? "Yes" : "No",
              negativeStock: l.allowNegativeStock ? "Yes" : "No",
              inCharge: l.inChargeUserId
                ? (users.find((u) => u.id === l.inChargeUserId)?.name ??
                  l.inChargeUserId)
                : "—",
              status: l.status,
              _raw: l,
            }))}
            columns={[
              { key: "code", label: "Code" },
              { key: "name", label: "Location name" },
              { key: "branch", label: "Branch" },
              { key: "type", label: "Type" },
              { key: "sellable", label: "Sellable" },
              { key: "negativeStock", label: "Neg. stock" },
              { key: "inCharge", label: "In-charge" },
              { key: "status", label: "Status" },
              ...(canManage
                ? [
                    {
                      key: "_actions",
                      label: "Actions",
                      render: (_: unknown, row: Record<string, unknown>) => (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditing(row._raw as Location)}
                        >
                          Edit
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <LocationFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          branches={branches}
          users={users}
        />
      ) : null}
      {editing ? (
        <LocationFormDialog
          key={editing.id}
          open={Boolean(editing)}
          onOpenChange={(open) => !open && setEditing(null)}
          location={editing}
          branches={branches}
          users={users}
        />
      ) : null}
    </ModuleScreen>
  );
}

function LocationFormDialog({
  open,
  onOpenChange,
  location,
  branches,
  users,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location?: Location | null;
  branches: Branch[];
  users: User[];
}) {
  const isEdit = Boolean(location);
  const [code, setCode] = useState(location?.code ?? "");
  const [name, setName] = useState(location?.name ?? "");
  const [branchId, setBranchId] = useState(
    location?.branchId ?? branches[0]?.id ?? "branch-klp",
  );
  const [type, setType] = useState<Location["type"]>(
    location?.type ?? "warehouse",
  );
  const [isSellable, setIsSellable] = useState(location?.isSellable ?? true);
  const [allowNegativeStock, setAllowNegativeStock] = useState(
    location?.allowNegativeStock ?? false,
  );
  const [inChargeUserId, setInChargeUserId] = useState(
    location?.inChargeUserId ?? "",
  );
  const [status, setStatus] = useState<Location["status"]>(
    location?.status ?? "active",
  );

  const create = useCreateLocation(() => {
    toast.success("Location created");
    onOpenChange(false);
  });
  const update = useUpdateLocation(() => {
    toast.success("Location updated");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload: Omit<Location, "id"> = {
      companyId: location?.companyId ?? "company-tp",
      branchId,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      type,
      isSellable,
      allowNegativeStock,
      ...(inChargeUserId ? { inChargeUserId } : {}),
      status,
    };
    if (isEdit && location) {
      update.mutate({ id: location.id, patch: payload });
    } else {
      create.mutate(payload);
    }
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${location?.name}` : "New location"}
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Location code" htmlFor="loc-code">
            <input
              id="loc-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(e) => setCode(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Location name" htmlFor="loc-name">
            <input
              id="loc-name"
              className={workflowInputClass}
              value={name}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Branch" htmlFor="loc-branch">
            <select
              id="loc-branch"
              className={workflowSelectClass}
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Type" htmlFor="loc-type">
            <select
              id="loc-type"
              className={workflowSelectClass}
              value={type}
              onChange={(e) => setType(e.target.value as Location["type"])}
            >
              <option value="showroom">Shop floor</option>
              <option value="warehouse">Godown / Warehouse</option>
              <option value="yard">Yard</option>
              <option value="damaged-bay">Damaged bay</option>
              <option value="transit">Transit</option>
            </select>
          </WorkflowField>
          <WorkflowField label="Status" htmlFor="loc-status">
            <select
              id="loc-status"
              className={workflowSelectClass}
              value={status}
              onChange={(e) => setStatus(e.target.value as Location["status"])}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </WorkflowField>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isSellable}
            onChange={(e) => setIsSellable(e.target.checked)}
          />
          <span>Sellable stock location</span>
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={allowNegativeStock}
            onChange={(e) => setAllowNegativeStock(e.target.checked)}
          />
          <span>Allow negative stock</span>
        </label>

        <WorkflowField label="In-charge (optional)" htmlFor="loc-incharge">
          <select
            id="loc-incharge"
            className={workflowSelectClass}
            value={inChargeUserId}
            onChange={(e) => setInChargeUserId(e.target.value)}
          >
            <option value="">— None —</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </WorkflowField>

        <WorkflowError error={create.error ?? update.error} />
        <WorkflowFormActions
          pending={create.isPending || update.isPending}
          submitLabel={isEdit ? "Save location" : "Create location"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}
