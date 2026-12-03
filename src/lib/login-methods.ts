import type { IconName } from "@/lib/icons";
import { messages } from "@/lib/messages";

/**
 * Role grouping used for role icons and labels in the signed-in workspace.
 * It is not a login selector: the typed email decides the account, and there
 * is no role switching after sign-in.
 */

export type LoginMethodId = "admin" | "manager" | "employee";

export interface LoginMethod {
  id: LoginMethodId;
  label: string;
  description: string;
  icon: IconName;
  /** Roles that belong to this grouping, in display order. */
  roleIds: string[];
}

export const loginMethods: LoginMethod[] = [
  {
    id: "admin",
    label: messages.auth.methodAdmin,
    description: messages.auth.methodAdminDescription,
    icon: "ShieldCheck",
    roleIds: ["admin", "it-admin"],
  },
  {
    id: "manager",
    label: messages.auth.methodManager,
    description: messages.auth.methodManagerDescription,
    icon: "Building2",
    roleIds: ["company-manager", "hr-manager", "payroll-admin"],
  },
  {
    id: "employee",
    label: messages.auth.methodEmployee,
    description: messages.auth.methodEmployeeDescription,
    icon: "Users",
    roleIds: [
      "sales-executive",
      "billing-clerk",
      "warehouse-staff",
      "accountant",
    ],
  },
];

/** The grouping that presents a role; staff roles fall back to employee. */
export function methodForRole(roleId: string): LoginMethodId {
  return (
    loginMethods.find((method) => method.roleIds.includes(roleId))?.id ??
    "employee"
  );
}
