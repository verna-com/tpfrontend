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
  useOrganisationBranches,
  useOrganisationCompanies,
  useOrganisationDepartments,
  useOrganisationLocations,
  useOrganisationMaps,
  useSaveOrganisationBranch,
  useSaveOrganisationCompany,
  useSaveOrganisationDepartment,
  useSaveOrganisationLocation,
} from "@/hooks/use-organisation-master";
import { useAdminUsers } from "@/hooks/use-admin";
import type { Location } from "@/types/inventory";
import type {
  OrganisationBranch,
  OrganisationCompany,
  OrganisationDepartment,
  OrganisationStatus,
} from "@/types/organisation-master";

const companyTypes = [
  "Private Limited",
  "Public Limited",
  "Partnership",
  "Limited Liability Partnership",
  "Proprietorship",
];

const businessTypes = [
  "Tiles manufacturing",
  "Building materials",
  "Tiles manufacturing / Building materials",
  "Interior fit-out",
  "Trading",
  "Services",
];

function StatusBadge({ status }: { status: OrganisationStatus }) {
  return (
    <Badge variant={status === "active" ? "default" : "outline"}>
      {status === "active" ? "Active" : "Inactive"}
    </Badge>
  );
}

const optionsWith = (options: string[], current: string) =>
  current && !options.includes(current) ? [current, ...options] : options;

/** Company master: the first record to create. */
export function CompanyMasterPage() {
  const query = useOrganisationCompanies();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<OrganisationCompany | null>(null);
  const companies = query.data ?? [];

  return (
    <ModuleScreen
      title="Company master"
      description="Create the company first. Each branch and department belongs to a company."
      query={query}
      action={
        canManage
          ? {
              label: "New company",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Companies ({companies.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={companies.map((company) => ({
              code: company.code,
              name: company.name,
              type: company.companyType,
              business: company.businessType,
              register: company.registerNumber,
              status: company.status,
              _raw: company,
            }))}
            columns={[
              { key: "code", label: "Company code" },
              { key: "name", label: "Company name" },
              { key: "type", label: "Company type" },
              { key: "business", label: "Business type" },
              { key: "register", label: "Register number" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as OrganisationStatus} />
                ),
              },
              ...(canManage
                ? [
                    {
                      key: "_actions",
                      label: "Actions",
                      render: (_: unknown, row: Record<string, unknown>) => (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setEditing(row._raw as OrganisationCompany)
                          }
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
        <CompanyFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <CompanyFormDialog
          key={editing.id}
          open={Boolean(editing)}
          onOpenChange={(open) => !open && setEditing(null)}
          company={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function CompanyFormDialog({
  open,
  onOpenChange,
  company,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company?: OrganisationCompany | null;
}) {
  const isEdit = Boolean(company);
  const [code, setCode] = useState(company?.code ?? "");
  const [name, setName] = useState(company?.name ?? "");
  const [address, setAddress] = useState(company?.address ?? "");
  const [companyType, setCompanyType] = useState(
    company?.companyType ?? "Private Limited",
  );
  const [registerNumber, setRegisterNumber] = useState(
    company?.registerNumber ?? "",
  );
  const [businessType, setBusinessType] = useState(
    company?.businessType ?? "Tiles manufacturing / Building materials",
  );
  const [status, setStatus] = useState<OrganisationStatus>(
    company?.status ?? "active",
  );

  const save = useSaveOrganisationCompany();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(company ? { id: company.id } : {}),
        code: code.trim().toUpperCase(),
        name: name.trim(),
        address: address.trim(),
        companyType,
        registerNumber: registerNumber.trim().toUpperCase(),
        businessType,
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "Company updated" : "Company created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${company?.name}` : "New company"}
      description="Company code and company name are mandatory."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Company code" htmlFor="org-co-code">
            <input
              id="org-co-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Status" htmlFor="org-co-status">
            <select
              id="org-co-status"
              className={workflowSelectClass}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as OrganisationStatus)
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </WorkflowField>
        </div>
        <WorkflowField label="Company name" htmlFor="org-co-name">
          <input
            id="org-co-name"
            className={workflowInputClass}
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </WorkflowField>
        <WorkflowField label="Company address" htmlFor="org-co-address">
          <textarea
            id="org-co-address"
            className={workflowInputClass}
            value={address}
            rows={2}
            required
            onChange={(event) => setAddress(event.target.value)}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Company type" htmlFor="org-co-type">
            <select
              id="org-co-type"
              className={workflowSelectClass}
              value={companyType}
              onChange={(event) => setCompanyType(event.target.value)}
            >
              {optionsWith(companyTypes, companyType).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField
            label="Company register number"
            htmlFor="org-co-register"
          >
            <input
              id="org-co-register"
              className={workflowInputClass}
              value={registerNumber}
              required
              onChange={(event) => setRegisterNumber(event.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowField label="Business type" htmlFor="org-co-business">
          <select
            id="org-co-business"
            className={workflowSelectClass}
            value={businessType}
            onChange={(event) => setBusinessType(event.target.value)}
          >
            {optionsWith(businessTypes, businessType).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </WorkflowField>
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save company" : "Create company"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** Branch master: each branch is created under one company. */
export function BranchMasterPage() {
  const query = useOrganisationBranches();
  const { companyMap } = useOrganisationMaps();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<OrganisationBranch | null>(null);
  const branches = query.data ?? [];

  return (
    <ModuleScreen
      title="Branch master"
      description="Showrooms, factories, warehouses and offices, each linked to its company."
      query={query}
      action={
        canManage
          ? {
              label: "New branch",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Branches ({branches.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={branches.map((branch) => ({
              code: branch.code,
              company:
                companyMap.get(branch.companyId)?.name ?? branch.companyId,
              name: branch.name,
              contact: branch.contactPerson || "—",
              mobile: branch.mobile || "—",
              email: branch.email || "—",
              district: branch.district || "—",
              state: branch.state || "—",
              status: branch.status,
              _raw: branch,
            }))}
            columns={[
              { key: "code", label: "Branch code" },
              { key: "company", label: "Company name" },
              { key: "name", label: "Branch name" },
              { key: "contact", label: "Contact person" },
              { key: "mobile", label: "Mobile number" },
              { key: "email", label: "Email" },
              { key: "district", label: "District" },
              { key: "state", label: "State" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as OrganisationStatus} />
                ),
              },
              ...(canManage
                ? [
                    {
                      key: "_actions",
                      label: "Actions",
                      render: (_: unknown, row: Record<string, unknown>) => (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setEditing(row._raw as OrganisationBranch)
                          }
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
        <BranchFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <BranchFormDialog
          key={editing.id}
          open={Boolean(editing)}
          onOpenChange={(open) => !open && setEditing(null)}
          branch={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function BranchFormDialog({
  open,
  onOpenChange,
  branch,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branch?: OrganisationBranch | null;
}) {
  const isEdit = Boolean(branch);
  const { companies } = useOrganisationMaps();
  const [code, setCode] = useState(branch?.code ?? "");
  const [companyId, setCompanyId] = useState(
    branch?.companyId ?? companies[0]?.id ?? "",
  );
  const [name, setName] = useState(branch?.name ?? "");
  const [contactPerson, setContactPerson] = useState(
    branch?.contactPerson ?? "",
  );
  const [mobile, setMobile] = useState(branch?.mobile ?? "");
  const [email, setEmail] = useState(branch?.email ?? "");
  const [address, setAddress] = useState(branch?.address ?? "");
  const [state, setState] = useState(branch?.state ?? "Kerala");
  const [district, setDistrict] = useState(branch?.district ?? "");
  const [pincode, setPincode] = useState(branch?.pincode ?? "");
  const [status, setStatus] = useState<OrganisationStatus>(
    branch?.status ?? "active",
  );

  const save = useSaveOrganisationBranch();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(branch ? { id: branch.id } : {}),
        code: code.trim().toUpperCase(),
        companyId,
        name: name.trim(),
        contactPerson: contactPerson.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        address: address.trim(),
        state: state.trim(),
        district: district.trim(),
        pincode: pincode.trim(),
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "Branch updated" : "Branch created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${branch?.name}` : "New branch"}
      description="Select the company first, then fill in the branch details."
      className="max-w-2xl"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Branch code" htmlFor="org-br-code">
            <input
              id="org-br-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Company name" htmlFor="org-br-company">
            <select
              id="org-br-company"
              className={workflowSelectClass}
              value={companyId}
              required
              onChange={(event) => setCompanyId(event.target.value)}
            >
              {companies.length === 0 ? (
                <option value="">Create a company first</option>
              ) : null}
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </WorkflowField>
        </div>
        <WorkflowField label="Branch name" htmlFor="org-br-name">
          <input
            id="org-br-name"
            className={workflowInputClass}
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Contact person" htmlFor="org-br-contact">
            <input
              id="org-br-contact"
              className={workflowInputClass}
              value={contactPerson}
              onChange={(event) => setContactPerson(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Mobile number" htmlFor="org-br-mobile">
            <input
              id="org-br-mobile"
              className={workflowInputClass}
              value={mobile}
              onChange={(event) => setMobile(event.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowField label="Email" htmlFor="org-br-email">
          <input
            id="org-br-email"
            type="email"
            className={workflowInputClass}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </WorkflowField>
        <WorkflowField label="Address" htmlFor="org-br-address">
          <textarea
            id="org-br-address"
            className={workflowInputClass}
            value={address}
            rows={2}
            onChange={(event) => setAddress(event.target.value)}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="State" htmlFor="org-br-state">
            <input
              id="org-br-state"
              className={workflowInputClass}
              value={state}
              onChange={(event) => setState(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="District" htmlFor="org-br-district">
            <input
              id="org-br-district"
              className={workflowInputClass}
              value={district}
              onChange={(event) => setDistrict(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Pincode" htmlFor="org-br-pincode">
            <input
              id="org-br-pincode"
              className={workflowInputClass}
              value={pincode}
              maxLength={6}
              onChange={(event) => setPincode(event.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowField label="Status" htmlFor="org-br-status">
          <select
            id="org-br-status"
            className={workflowSelectClass}
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as OrganisationStatus)
            }
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </WorkflowField>
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save branch" : "Create branch"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** Department master: a department sits under one company and one branch. */
export function DepartmentMasterPage() {
  const query = useOrganisationDepartments();
  const { companyMap, branchMap } = useOrganisationMaps();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<OrganisationDepartment | null>(null);
  const departments = query.data ?? [];

  return (
    <ModuleScreen
      title="Department master"
      description="Each department belongs to one company and one of its branches."
      query={query}
      action={
        canManage
          ? {
              label: "New department",
              permission: "masters:manage",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Departments ({departments.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={departments.map((department) => ({
              company:
                companyMap.get(department.companyId)?.name ??
                department.companyId,
              branch:
                branchMap.get(department.branchId)?.name ?? department.branchId,
              code: department.code,
              name: department.name,
              status: department.status,
              _raw: department,
            }))}
            columns={[
              { key: "company", label: "Company name" },
              { key: "branch", label: "Branch name" },
              { key: "code", label: "Department code" },
              { key: "name", label: "Department name" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as OrganisationStatus} />
                ),
              },
              ...(canManage
                ? [
                    {
                      key: "_actions",
                      label: "Actions",
                      render: (_: unknown, row: Record<string, unknown>) => (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setEditing(row._raw as OrganisationDepartment)
                          }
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
        <DepartmentFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <DepartmentFormDialog
          key={editing.id}
          open={Boolean(editing)}
          onOpenChange={(open) => !open && setEditing(null)}
          department={editing}
        />
      ) : null}
    </ModuleScreen>
  );
}

function DepartmentFormDialog({
  open,
  onOpenChange,
  department,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  department?: OrganisationDepartment | null;
}) {
  const isEdit = Boolean(department);
  const { companies, branches } = useOrganisationMaps();
  const [companyId, setCompanyId] = useState(
    department?.companyId ?? companies[0]?.id ?? "",
  );
  const [branchId, setBranchId] = useState(department?.branchId ?? "");
  const [code, setCode] = useState(department?.code ?? "");
  const [name, setName] = useState(department?.name ?? "");
  const [status, setStatus] = useState<OrganisationStatus>(
    department?.status ?? "active",
  );

  const save = useSaveOrganisationDepartment();
  // Only the branches of the chosen company: a department stays inside it.
  const branchOptions = branches.filter(
    (branch) => branch.companyId === companyId,
  );
  const selectedBranch = branchOptions.some((branch) => branch.id === branchId)
    ? branchId
    : (branchOptions[0]?.id ?? "");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(
      {
        ...(department ? { id: department.id } : {}),
        companyId,
        branchId: selectedBranch,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "Department updated" : "Department created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${department?.name}` : "New department"}
      description="The branch list shows only the branches of the chosen company."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <WorkflowField label="Company name" htmlFor="org-dp-company">
          <select
            id="org-dp-company"
            className={workflowSelectClass}
            value={companyId}
            required
            onChange={(event) => setCompanyId(event.target.value)}
          >
            {companies.length === 0 ? (
              <option value="">Create a company first</option>
            ) : null}
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </WorkflowField>
        <WorkflowField label="Branch name" htmlFor="org-dp-branch">
          <select
            id="org-dp-branch"
            className={workflowSelectClass}
            value={selectedBranch}
            required
            onChange={(event) => setBranchId(event.target.value)}
          >
            {branchOptions.length === 0 ? (
              <option value="">Create a branch for this company first</option>
            ) : null}
            {branchOptions.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.code} · {branch.name}
              </option>
            ))}
          </select>
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Department code" htmlFor="org-dp-code">
            <input
              id="org-dp-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Status" htmlFor="org-dp-status">
            <select
              id="org-dp-status"
              className={workflowSelectClass}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as OrganisationStatus)
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </WorkflowField>
        </div>
        <WorkflowField label="Department name" htmlFor="org-dp-name">
          <input
            id="org-dp-name"
            className={workflowInputClass}
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </WorkflowField>
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save department" : "Create department"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

const locationTypes: { value: Location["type"]; label: string }[] = [
  { value: "warehouse", label: "Godown / Warehouse" },
  { value: "showroom", label: "Shop floor" },
  { value: "yard", label: "Yard" },
  { value: "damaged-bay", label: "Damaged bay" },
  { value: "transit", label: "Transit" },
];

const locationTypeLabel = (type: Location["type"]) =>
  locationTypes.find((item) => item.value === type)?.label ?? type;

/** Location / warehouse master: every stock location belongs to one branch. */
export function LocationMasterPage() {
  const query = useOrganisationLocations();
  const { companyMap, branchMap } = useOrganisationMaps();
  const usersQuery = useAdminUsers();
  const canManage = usePermission("masters:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Location | null>(null);
  const locations = query.data ?? [];
  const users = usersQuery.data ?? [];

  return (
    <ModuleScreen
      title="Location / warehouse master"
      description="Shop floors, godowns, yards, damaged bays and transit locations, each linked to its branch."
      query={query}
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
            rows={locations.map((location) => {
              const branch = branchMap.get(location.branchId);
              return {
                code: location.code,
                name: location.name,
                company:
                  companyMap.get(location.companyId)?.name ??
                  location.companyId,
                branch: branch?.name ?? location.branchId,
                type: locationTypeLabel(location.type),
                negativeStock: location.allowNegativeStock ? "Yes" : "No",
                inCharge:
                  users.find((user) => user.id === location.inChargeUserId)
                    ?.name ?? "—",
                status: location.status,
                _raw: location,
              };
            })}
            columns={[
              { key: "code", label: "Location code" },
              { key: "name", label: "Location name" },
              { key: "company", label: "Company name" },
              { key: "branch", label: "Branch name" },
              { key: "type", label: "Type" },
              { key: "negativeStock", label: "Allow negative stock" },
              { key: "inCharge", label: "In-charge" },
              {
                key: "status",
                label: "Status",
                render: (value) => (
                  <StatusBadge status={value as OrganisationStatus} />
                ),
              },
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
          users={users}
        />
      ) : null}
      {editing ? (
        <LocationFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          location={editing}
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
  users,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location?: Location | null;
  users: { id: string; name: string }[];
}) {
  const isEdit = Boolean(location);
  const { companies, branches, companyMap } = useOrganisationMaps();
  const [branchId, setBranchId] = useState(location?.branchId ?? "");
  const [code, setCode] = useState(location?.code ?? "");
  const [name, setName] = useState(location?.name ?? "");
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
  const [status, setStatus] = useState<OrganisationStatus>(
    location?.status ?? "active",
  );

  const save = useSaveOrganisationLocation();
  // Only active branches, plus the branch of the record being edited.
  const branchOptions = branches.filter(
    (branch) => branch.status === "active" || branch.id === branchId,
  );
  const selectedBranch = branchOptions.some((branch) => branch.id === branchId)
    ? branchId
    : (branchOptions[0]?.id ?? "");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const branch = branches.find((row) => row.id === selectedBranch);
    save.mutate(
      {
        ...(location ? { id: location.id } : {}),
        companyId: branch?.companyId ?? companies[0]?.id ?? "",
        branchId: selectedBranch,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        type,
        isSellable,
        allowNegativeStock,
        ...(inChargeUserId ? { inChargeUserId } : {}),
        status,
      },
      {
        onSuccess: () => {
          toast.success(isEdit ? "Location updated" : "Location created");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${location?.name}` : "New location"}
      description="Select the branch first. The location uses the company of that branch."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <WorkflowField label="Branch name" htmlFor="org-loc-branch">
          <select
            id="org-loc-branch"
            className={workflowSelectClass}
            value={selectedBranch}
            required
            onChange={(event) => setBranchId(event.target.value)}
          >
            {branchOptions.length === 0 ? (
              <option value="">Create a branch first</option>
            ) : null}
            {branchOptions.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {companyMap.get(branch.companyId)?.code ?? ""} · {branch.code} ·{" "}
                {branch.name}
              </option>
            ))}
          </select>
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Location code" htmlFor="org-loc-code">
            <input
              id="org-loc-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(event) => setCode(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Location name" htmlFor="org-loc-name">
            <input
              id="org-loc-name"
              className={workflowInputClass}
              value={name}
              required
              onChange={(event) => setName(event.target.value)}
            />
          </WorkflowField>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Type" htmlFor="org-loc-type">
            <select
              id="org-loc-type"
              className={workflowSelectClass}
              value={type}
              required
              onChange={(event) =>
                setType(event.target.value as Location["type"])
              }
            >
              {locationTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Status" htmlFor="org-loc-status">
            <select
              id="org-loc-status"
              className={workflowSelectClass}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as OrganisationStatus)
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </WorkflowField>
        </div>
        <WorkflowField label="In-charge (optional)" htmlFor="org-loc-incharge">
          <select
            id="org-loc-incharge"
            className={workflowSelectClass}
            value={inChargeUserId}
            onChange={(event) => setInChargeUserId(event.target.value)}
          >
            <option value="">— None —</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </WorkflowField>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isSellable}
            onChange={(event) => setIsSellable(event.target.checked)}
          />
          <span>Sellable stock location</span>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={allowNegativeStock}
            onChange={(event) => setAllowNegativeStock(event.target.checked)}
          />
          <span>Allow negative stock</span>
        </label>
        <WorkflowError error={save.error} />
        <WorkflowFormActions
          pending={save.isPending}
          submitLabel={isEdit ? "Save location" : "Create location"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}
