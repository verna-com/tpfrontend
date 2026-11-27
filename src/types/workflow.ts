import type { Paise } from "@/types/money";
export type WorkflowDocumentType =
  | "PRICE_CHANGE"
  | "QUOTATION_DISCOUNT"
  | "INVOICE_DISCOUNT"
  | "INVOICE_BACKDATE"
  | "INVOICE_CANCEL"
  | "CREDIT_LIMIT_OVERRIDE"
  | "OVERDUE_SALE_OVERRIDE"
  | "SALES_RETURN"
  | "CREDIT_NOTE"
  | "DEBIT_NOTE"
  | "STOCK_ADJUSTMENT"
  | "STOCK_COUNT_POST"
  | "STOCK_TRANSFER"
  | "PURCHASE_REQUISITION"
  | "PURCHASE_ORDER"
  | "PO_CANCEL"
  | "GRN_CANCEL"
  | "SUPPLIER_PAYMENT"
  | "RECEIPT_CANCEL"
  | "WRITE_OFF"
  | "REFUND"
  | "SUPPLIER_BANK_CHANGE"
  | "USER_ROLE_CHANGE";
export type WorkflowAction =
  "create" | "post" | "cancel" | "edit-after-post" | "override" | "change";
export type ConditionOperator =
  | ">"
  | ">="
  | "<"
  | "<="
  | "="
  | "!="
  | "in"
  | "not-in"
  | "between"
  | "contains";
export interface RuleCondition {
  field: string;
  operator: ConditionOperator;
  value: string | number | boolean | string[] | [number, number];
  group?: "AND" | "OR";
}
export interface ApprovalStep {
  order: number;
  name: string;
  approverType:
    | "role"
    | "specific-user"
    | "company-manager"
    | "company-manager"
    | "owner"
    | "accountant";
  approverRefs: string[];
  mode: "any-one" | "all" | "n-of-m";
  n?: number;
  amountLimit?: Paise;
  slaHours: number;
  requireComment: "none" | "on approve" | "on reject" | "both";
  allowDelegation: boolean;
}
export interface ApprovalPolicy {
  id: string;
  companyId: string;
  name: string;
  documentType: WorkflowDocumentType;
  action: WorkflowAction;
  conditions: RuleCondition[];
  steps: ApprovalStep[];
  isActive: boolean;
  priority: number;
  version: number;
  effectiveFrom: string;
  createdBy: string;
  notes?: string;
  dummy?: boolean;
}
export interface ApprovalRequest {
  id: string;
  requestNo: string;
  documentType: WorkflowDocumentType;
  action: WorkflowAction;
  documentId: string;
  documentNo: string;
  companyId: string;
  branchId: string;
  requestedBy: string;
  requestedAt: string;
  title: string;
  amount: Paise;
  summary: string;
  snapshot: string;
  snapshotHash: string;
  policyId: string;
  policyVersion: number;
  status:
    | "pending"
    | "approved"
    | "rejected"
    | "withdrawn"
    | "expired"
    | "auto-approved"
    | "invalidated"
    | "escalated";
  currentStepOrder: number;
  priority: "normal" | "urgent";
  reason: string;
  expiresAt: string;
  decidedAt?: string;
  decidedBy?: string;
  outcomeNote?: string;
  appliedAt?: string;
  dummy?: boolean;
}
export interface ApprovalAction {
  id: string;
  requestId: string;
  stepOrder: number;
  actorId: string;
  action:
    | "submitted"
    | "approved"
    | "rejected"
    | "commented"
    | "requested-changes"
    | "escalated"
    | "reassigned"
    | "delegated"
    | "withdrawn"
    | "expired"
    | "invalidated"
    | "reminded";
  comment?: string;
  at: string;
  onBehalfOfId?: string;
}
export interface Delegation {
  id: string;
  fromUserId: string;
  toUserId: string;
  fromDate: string;
  toDate: string;
  scope: "all" | WorkflowDocumentType[];
  status: "active" | "scheduled" | "expired" | "revoked";
  reason: string;
}
export type AutomationEvent =
  | "lead.created"
  | "quotation.sent"
  | "invoice.overdue-by-N-days"
  | "promise-to-pay.broken"
  | "stock.below-reorder"
  | "cheque.pdc-due-in-N-days"
  | "approval.pending-over-sla"
  | "quotation.expiring";
export interface AutomationRule {
  id: string;
  companyId: string;
  name: string;
  description: string;
  isActive: boolean;
  trigger: AutomationEvent;
  conditions: RuleCondition[];
  actions: {
    type:
      | "create-task"
      | "assign-owner"
      | "send-notification"
      | "add-tag"
      | "set-priority"
      | "request-approval"
      | "flag-record"
      | "escalate";
    parameter?: string;
  }[];
  runLimit: number;
  cooldownPerRecordHours: number;
  dryRun: boolean;
  version: number;
  dummy?: boolean;
}
export interface RuleRun {
  id: string;
  ruleId: string;
  recordRef: string;
  startedAt: string;
  status:
    | "success"
    | "skipped-condition"
    | "skipped-cooldown"
    | "skipped-limit"
    | "dry-run"
    | "failed";
  actionsPerformed: string[];
  error?: string;
}
export interface Notification {
  id: string;
  userId: string;
  type:
    | "approval-request"
    | "approval-decision"
    | "approval-reminder"
    | "approval-escalation"
    | "task"
    | "alert"
    | "mention"
    | "system";
  title: string;
  body: string;
  linkedType?: string;
  linkedId?: string;
  priority: "normal" | "urgent";
  createdAt: string;
  readAt?: string;
  archivedAt?: string;
}
export interface WorkflowSettings {
  selfApprovalAllowed: false;
  approvalExpiryDays: number;
  reminderIntervalHours: number;
  maxEscalationLevels: number;
  requireReasonOnRequest: true;
  invalidateOnEdit: true;
  delegationEnabled: boolean;
  automationEnabled: boolean;
  automationDryRunDefault: boolean;
  backdatingLimitDays: number;
}
