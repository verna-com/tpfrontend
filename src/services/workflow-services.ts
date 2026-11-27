import { scopedPage, type MockListParams } from "@/services/mock-list";
import { companies, branches } from "@/mocks/seed";
import type {
  ApprovalAction,
  ApprovalPolicy,
  ApprovalRequest,
  AutomationRule,
  Delegation,
  Notification,
  RuleRun,
  WorkflowSettings,
} from "@/types/workflow";
import { createSnapshot } from "@/services/workflow-engine";
const companyId = companies[0]!.id;
const branchId = branches[0]!.id;
const date = "2026-10-23T10:00:00+05:30";
const types = [
  "INVOICE_DISCOUNT",
  "PRICE_CHANGE",
  "PURCHASE_ORDER",
  "STOCK_ADJUSTMENT",
  "SUPPLIER_PAYMENT",
  "WRITE_OFF",
  "INVOICE_CANCEL",
  "CREDIT_LIMIT_OVERRIDE",
  "SALES_RETURN",
  "RECEIPT_CANCEL",
  "SUPPLIER_BANK_CHANGE",
  "USER_ROLE_CHANGE",
] as const;
export const policies: ApprovalPolicy[] = types.map((documentType, i) => ({
  id: `policy-${i + 1}`,
  companyId,
  name: `${documentType.replaceAll("_", " ")} control`,
  documentType,
  action:
    documentType === "PRICE_CHANGE"
      ? "change"
      : documentType.includes("CANCEL")
        ? "cancel"
        : "post",
  conditions: [
    // Thresholds compare against amounts in paise.
    {
      field: "amount",
      operator: ">=",
      value: (i + 1) * 100000 * 100,
      group: "AND",
    },
  ],
  steps: [
    {
      order: 1,
      name: "Manager review",
      approverType: i % 3 ? "company-manager" : "accountant",
      approverRefs: [],
      mode: "any-one",
      slaHours: 8,
      allowDelegation: true,
      requireComment: "on reject",
    },
    ...(i % 4 === 0
      ? [
          {
            order: 2,
            name: "Owner review",
            approverType: "owner" as const,
            approverRefs: [],
            mode: "any-one" as const,
            slaHours: 24,
            allowDelegation: false,
            requireComment: "on reject" as const,
          },
        ]
      : []),
  ],
  isActive: true,
  priority: i % 4,
  version: 1,
  effectiveFrom: "2026-01-01",
  createdBy: "seed",
  notes: "Placeholder threshold; confirm with finance.",
  dummy: true,
}));
const requests: ApprovalRequest[] = Array.from({ length: 520 }, (_, i) => {
  const status = (
    [
      "pending",
      "approved",
      "rejected",
      "withdrawn",
      "expired",
      "escalated",
      "invalidated",
      "auto-approved",
    ] as const
  )[i % 8]!;
  const document = {
    amount: (100000 + i * 1000) * 100,
    documentNo: `DOC-${i + 1}`,
  };
  const snap = createSnapshot(document);
  return {
    id: `approval-${i + 1}`,
    requestNo: `APR-${String(i + 1).padStart(5, "0")}`,
    documentType: types[i % types.length]!,
    action: "post",
    documentId: `document-${i + 1}`,
    documentNo: document.documentNo,
    companyId,
    branchId,
    requestedBy: `user-${(i % 12) + 1}`,
    requestedAt: date,
    title: `Approval request ${i + 1}`,
    amount: document.amount,
    summary: "Dummy approval request for workflow demonstration",
    snapshot: snap.snapshot,
    snapshotHash: snap.hash,
    policyId: policies[i % policies.length]!.id,
    policyVersion: 1,
    status,
    currentStepOrder: 1,
    priority: i % 10 === 0 ? "urgent" : "normal",
    reason: "Threshold exceeded; demo justification",
    expiresAt: "2026-11-23T10:00:00+05:30",
    dummy: true,
  };
});
export const actions: ApprovalAction[] = Array.from(
  { length: 2100 },
  (_, i) => ({
    id: `approval-action-${i + 1}`,
    requestId: requests[i % requests.length]!.id,
    stepOrder: 1,
    actorId: `user-${(i % 12) + 1}`,
    action: (
      ["submitted", "approved", "rejected", "commented", "reminded"] as const
    )[i % 5]!,
    at: date,
    comment: i % 5 === 2 ? "Needs correction" : undefined,
  }),
);
export const delegations: Delegation[] = Array.from({ length: 15 }, (_, i) => ({
  id: `delegation-${i + 1}`,
  fromUserId: `user-${(i % 12) + 1}`,
  toUserId: `user-${((i + 1) % 12) + 1}`,
  fromDate: "2026-10-01",
  toDate: "2026-10-31",
  scope: i % 3 ? "all" : ["INVOICE_DISCOUNT"],
  status: i < 8 ? "active" : i < 12 ? "scheduled" : "expired",
  reason: "Out of office",
}));
export const rules: AutomationRule[] = Array.from({ length: 25 }, (_, i) => ({
  id: `rule-${i + 1}`,
  companyId,
  name: [
    "New lead task",
    "Quotation follow-up",
    "Overdue invoice collection",
    "Broken promise task",
    "Reorder alert",
    "PDC reminder",
    "Approval escalation",
  ][i % 7]!,
  description: "Seeded workflow automation",
  isActive: i % 4 !== 0,
  trigger: (
    [
      "lead.created",
      "quotation.sent",
      "invoice.overdue-by-N-days",
      "promise-to-pay.broken",
      "stock.below-reorder",
      "cheque.pdc-due-in-N-days",
      "approval.pending-over-sla",
    ] as const
  )[i % 7]!,
  conditions: [],
  actions: [{ type: "create-task", parameter: "Follow up" }],
  runLimit: 100,
  cooldownPerRecordHours: 24,
  dryRun: i % 5 === 0,
  version: 1,
  dummy: true,
}));
export const runs: RuleRun[] = Array.from({ length: 3200 }, (_, i) => ({
  id: `rule-run-${i + 1}`,
  ruleId: rules[i % rules.length]!.id,
  recordRef: `record-${i % 400}`,
  startedAt: date,
  status: (
    [
      "success",
      "skipped-condition",
      "skipped-cooldown",
      "skipped-limit",
      "dry-run",
      "failed",
    ] as const
  )[i % 6]!,
  actionsPerformed: i % 6 === 0 ? ["create-task"] : [],
  error: i % 6 === 5 ? "Demo execution error" : undefined,
}));
export const notifications: Notification[] = Array.from(
  { length: 2200 },
  (_, i) => ({
    id: `notification-${i + 1}`,
    userId: `user-${(i % 12) + 1}`,
    type: i % 3 ? "approval-request" : "task",
    title: i % 3 ? "Approval waiting" : "Task created",
    body: "A workflow item needs your attention.",
    linkedType: i % 3 ? "approval" : "task",
    linkedId: `approval-${(i % requests.length) + 1}`,
    priority: i % 11 === 0 ? "urgent" : "normal",
    createdAt: date,
  }),
);
export const settings: WorkflowSettings = {
  selfApprovalAllowed: false,
  approvalExpiryDays: 7,
  reminderIntervalHours: 8,
  maxEscalationLevels: 2,
  requireReasonOnRequest: true,
  invalidateOnEdit: true,
  delegationEnabled: true,
  automationEnabled: true,
  automationDryRunDefault: true,
  backdatingLimitDays: 7,
};
type Params = MockListParams;
// Simple read-only lists share the mock server's scope rules.
function list<T extends object>(rows: T[], params: Params) {
  return Promise.resolve(scopedPage(rows, params));
}
export const approvalPolicyService = { list: (p: Params) => list(policies, p) };
export const approvalRequestService = {
  list: (p: Params) => list(requests, p),
  get: async (id: string) => requests.find((r) => r.id === id),
};
export const approvalActionService = { list: (p: Params) => list(actions, p) };
export const delegationService = { list: (p: Params) => list(delegations, p) };
export const automationRuleService = { list: (p: Params) => list(rules, p) };
export const ruleRunService = { list: (p: Params) => list(runs, p) };
export const notificationService = {
  list: (p: Params) => list(notifications, p),
};
export const workflowSettingsService = { get: async () => settings };
