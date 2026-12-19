"use client";

import { useDeferredValue, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";

import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusPill } from "@/components/shared/status-pill";
import {
  Card,
  CardContent,
  Checkbox,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import { rolePermissions, roles, setRolePermission } from "@/lib/permissions";
import {
  menuPermissionRows,
  type MenuPermissionAction,
} from "@/lib/permission-matrix";
import { formatDate } from "@/lib/formatters";
import { icons } from "@/lib/icons";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { useAppStore } from "@/store/use-app-store";
import type { Permission } from "@/types/domain";

/** Who created each seeded role, for the User role list. */
const roleMeta: Record<string, { createdBy: string; createdAt: string }> = {
  admin: { createdBy: "Thomas Paul", createdAt: "2023-04-01T09:30:00.000Z" },
  "company-manager": {
    createdBy: "Thomas Paul",
    createdAt: "2023-04-02T10:15:00.000Z",
  },
  "sales-executive": {
    createdBy: "Sreejith K",
    createdAt: "2023-06-12T11:00:00.000Z",
  },
  "billing-clerk": {
    createdBy: "Sreejith K",
    createdAt: "2023-06-12T11:20:00.000Z",
  },
  "warehouse-staff": {
    createdBy: "Sreejith K",
    createdAt: "2024-01-08T09:45:00.000Z",
  },
  accountant: {
    createdBy: "Thomas Paul",
    createdAt: "2024-02-19T14:10:00.000Z",
  },
  "hr-manager": {
    createdBy: "Thomas Paul",
    createdAt: "2025-04-01T09:00:00.000Z",
  },
  "payroll-admin": {
    createdBy: "Priya Menon",
    createdAt: "2025-04-01T09:30:00.000Z",
  },
  "it-admin": {
    createdBy: "Thomas Paul",
    createdAt: "2025-11-02T16:20:00.000Z",
  },
};

interface RoleRow {
  id: string;
  name: string;
  status: "active";
  createdBy: string;
  createdAt: string;
  permissionCount: number;
}

/** Administration -> User role: name, status, created by and created at. */
export function UserRolesPage() {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const rows = useMemo<RoleRow[]>(() => {
    const term = deferredSearch.trim().toLowerCase();
    return roles
      .map((role) => ({
        id: role.id,
        name: role.name,
        status: "active" as const,
        createdBy: roleMeta[role.id]?.createdBy ?? "Thomas Paul",
        createdAt: roleMeta[role.id]?.createdAt ?? "2025-04-01T09:30:00.000Z",
        permissionCount: rolePermissions(role.id).includes("*")
          ? -1
          : rolePermissions(role.id).length,
      }))
      .filter(
        (row) =>
          !term ||
          row.name.toLowerCase().includes(term) ||
          row.createdBy.toLowerCase().includes(term),
      );
  }, [deferredSearch]);

  const columns = useMemo<ColumnDef<RoleRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Role name",
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.name}</p>
            <p className="text-muted-foreground text-xs">
              {row.original.permissionCount < 0
                ? "All permissions"
                : `${row.original.permissionCount} permissions`}
            </p>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: () => <StatusPill value="Active" />,
      },
      {
        accessorKey: "createdBy",
        header: "Created by",
      },
      {
        accessorKey: "createdAt",
        header: "Created at",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatDate(row.original.createdAt, "d MMM yyyy")}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="User role"
        description="Every role in the system with its status and who created it."
      />
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold">Roles</p>
            <div className="w-64">
              <label htmlFor="role-search" className="sr-only">
                Search roles
              </label>
              <Input
                id="role-search"
                value={search}
                placeholder="Search role or creator"
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <DataTable
            columns={columns}
            data={rows}
            manualPagination={false}
            initialPageSize={25}
            emptyTitle="No roles"
            emptyDescription="No role matches this search."
          />
        </CardContent>
      </Card>
    </div>
  );
}

/** Administration -> User permission: the menu (left) against View/Add/Edit/Delete. */
export function UserPermissionsPage() {
  const { user } = useEffectiveDemoUser();
  const bumpPermissions = useAppStore((state) => state.bumpPermissions);
  const editableRoles = roles.filter((role) => role.id !== "admin");
  const [roleId, setRoleId] = useState(
    user && user.roleId !== "admin"
      ? user.roleId
      : (editableRoles[0]?.id ?? ""),
  );
  const [grants, setGrants] = useState<Permission[]>(() =>
    rolePermissions(roleId),
  );

  // Super admin is left out of the picker: it always holds every permission.
  const canEdit = roleId !== "";

  const chooseRole = (nextRoleId: string) => {
    setRoleId(nextRoleId);
    setGrants(rolePermissions(nextRoleId));
  };

  const toggle = (permission: Permission, granted: boolean) => {
    setRolePermission(roleId, permission, granted);
    setGrants(rolePermissions(roleId));
    bumpPermissions();
    toast.success(granted ? "Permission granted" : "Permission removed", {
      description: permission,
    });
  };

  const groups = useMemo(() => {
    const map = new Map<string, typeof menuPermissionRows>();
    for (const row of menuPermissionRows) {
      map.set(row.group, [...(map.get(row.group) ?? []), row]);
    }
    return [...map.entries()];
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="User permission"
        description="Give a role the menus it can see and what it may do there: view, add, edit and delete."
      />
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-64 space-y-1">
              <p className="text-xs font-medium">Role</p>
              <Select value={roleId} onValueChange={chooseRole}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a role" />
                </SelectTrigger>
                <SelectContent>
                  {editableRoles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-muted-foreground text-xs">
              Ticking a box saves at once. View opens the menu and the page;
              add, edit and delete are the actions on it. Super admin always
              holds every permission.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr className="text-left">
                  <th className="px-3 py-2 font-medium">Menu</th>
                  <th className="w-20 px-3 py-2 text-center font-medium">
                    View
                  </th>
                  <th className="w-20 px-3 py-2 text-center font-medium">
                    Add
                  </th>
                  <th className="w-20 px-3 py-2 text-center font-medium">
                    Edit
                  </th>
                  <th className="w-20 px-3 py-2 text-center font-medium">
                    Delete
                  </th>
                </tr>
              </thead>
              <tbody>
                {groups.map(([group, rows]) => (
                  <GroupRows
                    key={group}
                    group={group}
                    rows={rows}
                    granted={grants}
                    canEdit={canEdit}
                    onToggle={toggle}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function GroupRows({
  group,
  rows,
  granted,
  canEdit,
  onToggle,
}: {
  group: string;
  rows: (typeof menuPermissionRows)[number][];
  granted: Permission[];
  canEdit: boolean;
  onToggle: (permission: Permission, granted: boolean) => void;
}) {
  const held = new Set(granted);
  return (
    <>
      <tr className="bg-muted/30">
        <td
          colSpan={5}
          className="text-muted-foreground px-3 py-1.5 text-xs font-semibold tracking-wide uppercase"
        >
          <span className="inline-flex items-center gap-1.5">
            <icons.ShieldCheck className="size-3.5" aria-hidden="true" />
            {group}
          </span>
        </td>
      </tr>
      {rows.map((row) => (
        <tr key={row.id} className="border-t">
          <td className="px-3 py-2">
            <p className="font-medium">{row.label}</p>
            <p className="text-muted-foreground text-xs">{row.href}</p>
          </td>
          {(["view", "add", "edit", "remove"] as MenuPermissionAction[]).map(
            (action) => {
              const permission = row[action];
              return (
                <td key={action} className="px-3 py-2 text-center">
                  <Checkbox
                    checked={held.has(permission) || held.has("*")}
                    disabled={!canEdit}
                    aria-label={`${row.label} ${action}`}
                    onCheckedChange={(checked) =>
                      onToggle(permission, checked === true)
                    }
                  />
                </td>
              );
            },
          )}
        </tr>
      ))}
    </>
  );
}
