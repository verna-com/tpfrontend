import type { IconName } from "@/lib/icons";
import { messages } from "@/lib/messages";

/**
 * The three sign-in methods the login screen offers. A method is a grouping
 * of roles, not an authentication mechanism: picking "Employee" narrows the
 * demo role picker to the staff roles. Live (http) mode ignores methods and
 * signs in with username/password only.
 */

export type LoginMethodId = "admin" | "manager" | "employee";

export interface LoginMethod {
  id: LoginMethodId;
  label: string;
  description: string;
  icon: IconName;
  /** Roles presented under this method, in display order. */
  roleIds: string[];
}

export const loginMethods: LoginMethod[] = [
  {
    id: "admin",
    label: messages.auth.methodAdmin,
    description: messages.auth.methodAdminDescription,
    icon: "ShieldCheck",
    roleIds: ["admin"],
  },
  {
    id: "manager",
    label: messages.auth.methodManager,
    description: messages.auth.methodManagerDescription,
    icon: "Building2",
    roleIds: ["company-manager"],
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

/** The method that presents a role; staff roles fall back to employee. */
export function methodForRole(roleId: string): LoginMethodId {
  return (
    loginMethods.find((method) => method.roleIds.includes(roleId))?.id ??
    "employee"
  );
}
