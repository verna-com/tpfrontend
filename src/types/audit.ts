export type AuditAction =
  | "create"
  | "update"
  | "delete-attempt"
  | "status-change"
  | "post"
  | "cancel"
  | "reverse"
  | "approve"
  | "reject"
  | "login"
  | "logout"
  | "failed-login"
  | "permission-denied"
  | "export"
  | "print"
  | "view-sensitive"
  | "setting-change"
  | "import"
  | "merge"
  | "switch-scope";
export interface AuditEntry {
  id: string;
  entityType: string;
  entityId: string;
  entityNo?: string;
  action: AuditAction;
  companyId?: string;
  branchId?: string;
  actorId: string;
  actorRole: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  changedFields: string[];
  reason?: string;
  source: "ui" | "automation" | "system" | "import";
  correlationId: string;
  at: string;
  previousHash: string;
  hash: string;
  result: "success" | "blocked" | "failed";
  note?: string;
  archived?: boolean;
  dummy?: boolean;
}

/** Fields a client supplies; the server assigns the ID and hash chain. */
export type AuditEntryInput = Omit<AuditEntry, "id" | "previousHash" | "hash">;

export interface AuditVerification {
  valid: boolean;
  brokenEntryId?: string;
}
