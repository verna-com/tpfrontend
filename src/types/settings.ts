export interface SettingDefinition {
  key: string;
  label: string;
  description: string;
  type: "text" | "number" | "boolean" | "select";
  default: string | number | boolean;
  scope: "group" | "company" | "branch" | "user";
  permission: string;
  requiresApproval: boolean;
  riskLevel: "low" | "medium" | "high";
  affects: string[];
}
export const settingsRegistry: SettingDefinition[] = [
  {
    key: "workflow.approvalExpiryDays",
    label: "Approval expiry",
    description: "Days before an unused approval expires",
    type: "number",
    default: 7,
    scope: "company",
    permission: "workflowSettings:manage",
    requiresApproval: false,
    riskLevel: "medium",
    affects: ["Approvals"],
  },
  {
    key: "group.eliminateInterCompany",
    label: "Eliminate inter-company activity",
    description: "Remove internal activity from group views",
    type: "boolean",
    default: true,
    scope: "group",
    permission: "groupSettings:manage",
    requiresApproval: true,
    riskLevel: "high",
    affects: ["Group reports"],
  },
  {
    key: "appearance.density",
    label: "Interface density",
    description: "Comfortable or compact tables",
    type: "select",
    default: "comfortable",
    scope: "user",
    permission: "settings:view",
    requiresApproval: false,
    riskLevel: "low",
    affects: ["Workspace"],
  },
];
