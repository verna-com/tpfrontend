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
