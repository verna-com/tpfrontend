import type {
  ApprovalPolicy,
  ApprovalRequest,
  RuleCondition,
  WorkflowDocumentType,
  WorkflowAction,
} from "@/types/workflow";
export function conditionMatches(
  condition: RuleCondition,
  doc: Record<string, unknown>,
) {
  const actual = doc[condition.field];
  const expected = condition.value;
  switch (condition.operator) {
    case ">":
      return Number(actual) > Number(expected);
    case ">=":
      return Number(actual) >= Number(expected);
    case "<":
      return Number(actual) < Number(expected);
    case "<=":
      return Number(actual) <= Number(expected);
    case "=":
      return actual === expected;
    case "!=":
      return actual !== expected;
    case "in":
      return Array.isArray(expected) && expected.includes(actual as never);
    case "not-in":
      return Array.isArray(expected) && !expected.includes(actual as never);
    case "between":
      return (
        Array.isArray(expected) &&
        Number(actual) >= Number(expected[0]) &&
        Number(actual) <= Number(expected[1])
      );
    case "contains":
      return String(actual ?? "")
        .toLowerCase()
        .includes(String(expected).toLowerCase());
    default:
      return false;
  }
}
export function matchesConditions(
  conditions: RuleCondition[],
  doc: Record<string, unknown>,
) {
  // Every AND condition must match; when OR conditions exist, at least one must match.
  const and = conditions.filter((c) => (c.group ?? "AND") === "AND");
  const or = conditions.filter((c) => c.group === "OR");
  return (
    and.every((c) => conditionMatches(c, doc)) &&
    (or.length === 0 || or.some((c) => conditionMatches(c, doc)))
  );
}
export function checkApproval(
  policies: ApprovalPolicy[],
  input: {
    documentType: WorkflowDocumentType;
    action: WorkflowAction;
    document: Record<string, unknown>;
    date?: string;
  },
) {
  const candidates = policies.filter(
    (p) =>
      p.isActive &&
      p.documentType === input.documentType &&
      p.action === input.action &&
      matchesConditions(p.conditions, input.document),
  );
  const policy = [...candidates].sort(
    (a, b) => b.priority - a.priority || b.version - a.version,
  )[0];
  return policy
    ? {
        required: true as const,
        policy,
        steps: policy.steps,
        reasons: policy.conditions.filter((c) =>
          conditionMatches(c, input.document),
        ),
      }
    : { required: false as const };
}
export function createSnapshot(document: unknown) {
  const snapshot = JSON.stringify(document);
  let hash = 0;
  for (const char of snapshot) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return { snapshot, hash: String(hash) };
}
export function isSnapshotValid(request: ApprovalRequest, document: unknown) {
  return createSnapshot(document).hash === request.snapshotHash;
}
export function canDecide(
  request: ApprovalRequest,
  actorId: string,
  requesterId: string,
  selfApprovalAllowed = false,
) {
  if (request.status !== "pending" && request.status !== "escalated")
    return { allowed: false, reason: "Request is no longer pending" };
  if (!selfApprovalAllowed && actorId === requesterId)
    return { allowed: false, reason: "Self-approval is blocked" };
  return { allowed: true };
}
export function automationRunAllowed(
  runs: { ruleId: string; recordRef: string; startedAt: string }[],
  ruleId: string,
  recordRef: string,
  now: string,
  cooldownHours: number,
  limit: number,
) {
  const recent = runs.filter(
    (r) => r.ruleId === ruleId && r.startedAt.slice(0, 10) === now.slice(0, 10),
  );
  const duplicate = recent.some(
    (r) =>
      r.recordRef === recordRef &&
      new Date(now).getTime() - new Date(r.startedAt).getTime() <
        cooldownHours * 3600000,
  );
  return {
    allowed: !duplicate && recent.length < limit,
    duplicate,
    limitReached: recent.length >= limit,
  };
}
