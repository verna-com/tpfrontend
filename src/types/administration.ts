/**
 * Administration Module Types
 *
 * System-wide administration, security, compliance, and operational controls.
 * See docs/ADMINISTRATION-MODULE.md for complete specification.
 */

/** System health check for critical services */
export interface ServiceHealth {
  name: "database" | "cache" | "storage" | "email" | "external-api" | "queue";
  status: "healthy" | "degraded" | "down";
  responseTime?: number; // milliseconds
  lastCheck: string; // ISO timestamp
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

/** Real-time system performance metrics */
export interface SystemMetrics {
  timestamp: string;
  activeUsers: number;
  activeSessions: number;
  databaseSize: number; // bytes
  storageUsed: number; // bytes
  storageLimit: number; // bytes
  storagePercent: number; // 0-100
  apiCallsToday: number;
  errorRatePercent: number; // 0-100
  avgResponseTime: number; // milliseconds
  peakMemoryUsage?: number; // bytes
  cpuUsagePercent?: number; // 0-100
}

/** System alert requiring admin attention */
export interface SystemAlert {
  id: string;
  severity: "critical" | "warning" | "info";
  category:
    "security" | "performance" | "storage" | "integration" | "compliance";
  title: string;
  message: string;
  occurredAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  actionUrl?: string;
  metadata?: Record<string, unknown>;
}

/** Overall system status dashboard data */
export interface SystemStatus {
  timestamp: string;
  overallStatus: "healthy" | "degraded" | "critical";
  services: ServiceHealth[];
  metrics: SystemMetrics;
  recentAlerts: SystemAlert[];
  uptime: {
    current: number; // seconds since last restart
    percentLast30Days: number; // 0-100
  };
}

/** Security event types for audit and threat detection */
export type SecurityEventType =
  | "login-success"
  | "login-failed"
  | "login-locked"
  | "logout"
  | "password-changed"
  | "password-reset"
  | "2fa-enabled"
  | "2fa-disabled"
  | "permission-denied"
  | "role-changed"
  | "data-export"
  | "bulk-delete"
  | "config-change"
  | "api-key-created"
  | "api-key-revoked"
  | "suspicious-activity"
  | "concurrent-session"
  | "unusual-location";

/** Security event log entry */
export interface SecurityEvent {
  id: string;
  eventType: SecurityEventType;
  userId?: string;
  userName?: string;
  ipAddress: string;
  location?: string; // city, country from IP
  device: string; // user agent
  timestamp: string;
  success: boolean;
  details: Record<string, unknown>;
  severity: "low" | "medium" | "high" | "critical";
  resolved: boolean;
  resolvedBy?: string;
  resolvedAt?: string;
  notes?: string;
}

/** Threat detection rule */
export interface ThreatRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  conditions: {
    eventType?: SecurityEventType[];
    failureCount?: number; // threshold
    timeWindowMinutes?: number; // within X minutes
    unusualLocation?: boolean;
    multipleIPs?: boolean;
  };
  action: "alert" | "lock-account" | "require-2fa" | "notify-admin";
  severity: "low" | "medium" | "high" | "critical";
  createdAt: string;
  lastTriggeredAt?: string;
}

/** Backup record */
export interface BackupRecord {
  id: string;
  backupType: "manual" | "scheduled";
  scope: "full" | "company" | "branch" | "module";
  companyId?: string;
  branchId?: string;
  modules?: string[]; // ["products", "inventory", "sales"]
  status: "pending" | "in-progress" | "completed" | "failed";
  triggeredBy: string;
  triggeredAt: string;
  startedAt?: string;
  completedAt?: string;
  durationSeconds?: number;
  sizeBytes?: number;
  location: string; // storage path/URL
  retentionUntil: string;
  verified: boolean;
  verifiedAt?: string;
  errorMessage?: string;
  metadata?: {
    recordCount?: number;
    tablesIncluded?: string[];
    compressionRatio?: number;
  };
}

/** Backup restore request */
export interface RestoreRequest {
  backupId: string;
  restoreType: "full" | "selective";
  targetCompanyId?: string;
  targetBranchId?: string;
  modules?: string[]; // selective restore
  dryRun: boolean; // preview mode
  overwriteExisting: boolean;
  requestedBy: string;
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

/** Restore operation result */
export interface RestoreResult {
  id: string;
  restoreRequestId: string;
  status: "pending" | "in-progress" | "completed" | "failed";
  startedAt: string;
  completedAt?: string;
  durationSeconds?: number;
  recordsRestored?: number;
  warnings: string[];
  errors: string[];
  rollbackAvailable: boolean;
}

/** Integration provider types */
export type IntegrationProvider =
  | "e-invoice"
  | "e-way-bill"
  | "payment-gateway"
  | "sms"
  | "email"
  | "bank-reconciliation"
  | "cloud-storage"
  | "analytics";

/** External integration configuration */
export interface IntegrationConfig {
  id: string;
  name: string;
  provider: IntegrationProvider;
  enabled: boolean;
  mode: "sandbox" | "production";
  credentials: {
    apiKey?: string;
    clientId?: string;
    clientSecret?: string;
    webhookSecret?: string;
    // actual values encrypted, only metadata visible
    credentialsSet: boolean;
    lastRotatedAt?: string;
  };
  endpoints: {
    baseUrl: string;
    webhookUrl?: string;
    callbackUrl?: string;
  };
  rateLimit?: number; // requests per minute
  retryPolicy: {
    maxRetries: number;
    backoffSeconds: number;
    retryOn: number[]; // HTTP status codes
  };
  companyId: string;
  active: boolean;
  createdBy: string;
  createdAt: string;
  lastModifiedBy: string;
  lastModifiedAt: string;
  lastHealthCheck?: {
    timestamp: string;
    status: "healthy" | "degraded" | "down";
    responseTime?: number;
  };
}

/** Integration request/response log */
export interface IntegrationLog {
  id: string;
  integrationId: string;
  integrationName: string;
  operation: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  endpoint: string;
  requestId: string; // correlation ID
  timestamp: string;
  status: "success" | "failed" | "timeout" | "retrying";
  httpStatus?: number;
  responseTime: number; // milliseconds
  errorMessage?: string;
  errorCode?: string;
  retryCount: number;
  requestHeaders?: Record<string, string>;
  requestPayload?: string; // JSON string, potentially large
  responsePayload?: string;
  companyId: string;
  userId?: string;
}

/** Data import/export operation */
export interface DataOperation {
  id: string;
  operationType: "import" | "export" | "migration";
  module: string; // "products", "customers", "invoices", etc.
  scope: {
    companyId?: string;
    branchId?: string;
    dateRange?: { from: string; to: string };
  };
  status:
    | "pending"
    | "validating"
    | "processing"
    | "completed"
    | "failed"
    | "cancelled";
  format: "csv" | "xlsx" | "json" | "xml";
  fileSize?: number; // bytes
  filePath?: string;
  recordsTotal?: number;
  recordsProcessed: number;
  recordsSuccess: number;
  recordsFailed: number;
  validationErrors: Array<{
    row?: number;
    field?: string;
    message: string;
  }>;
  triggeredBy: string;
  triggeredAt: string;
  startedAt?: string;
  completedAt?: string;
  durationSeconds?: number;
  rollbackAvailable: boolean;
  resultUrl?: string; // download link for export or error report
}

/** Data quality issue */
export interface DataQualityIssue {
  id: string;
  issueType:
    "duplicate" | "orphaned" | "invalid" | "inconsistent" | "missing-required";
  module: string;
  entityType: string; // "customer", "product", "invoice"
  entityIds: string[];
  severity: "low" | "medium" | "high";
  description: string;
  affectedRecordCount: number;
  detectedAt: string;
  status: "open" | "in-review" | "resolved" | "ignored";
  resolution?: {
    action: "merge" | "delete" | "fix" | "ignore";
    appliedBy: string;
    appliedAt: string;
    notes: string;
  };
  companyId: string;
}

/** Scheduled job configuration */
export interface ScheduledJob {
  id: string;
  name: string;
  description: string;
  jobType:
    "backup" | "report" | "archival" | "notification" | "cleanup" | "sync";
  schedule: {
    type: "cron" | "interval";
    expression: string; // "0 2 * * *" for daily 2am, or "15m" for every 15 minutes
    timezone: string; // "Asia/Kolkata"
  };
  enabled: boolean;
  parameters: Record<string, unknown>;
  lastRun?: {
    startedAt: string;
    completedAt?: string;
    status: "success" | "failed" | "timeout";
    errorMessage?: string;
    executionTime: number; // milliseconds
  };
  nextRun?: string;
  companyId?: string; // null for system-wide jobs
  createdBy: string;
  createdAt: string;
  lastModifiedAt: string;
}

/** Feature flag for gradual rollout */
export interface FeatureFlag {
  id: string;
  key: string; // "new-invoice-flow", "bulk-operations"
  name: string;
  description: string;
  enabled: boolean;
  rolloutStrategy: "all" | "company" | "branch" | "user" | "percentage";
  rolloutTargets?: {
    companyIds?: string[];
    branchIds?: string[];
    userIds?: string[];
    percentage?: number; // 0-100, gradual rollout
  };
  createdBy: string;
  createdAt: string;
  lastModifiedAt: string;
  expiresAt?: string; // permanent flags have no expiry
}

/** License subscription details */
export interface Subscription {
  id: string;
  plan: "starter" | "professional" | "enterprise" | "custom";
  status: "active" | "trial" | "expired" | "suspended" | "cancelled";
  startDate: string;
  endDate: string;
  trialEndDate?: string;
  autoRenew: boolean;

  // Limits
  limits: {
    maxUsers: number;
    maxCompanies: number;
    maxBranches: number;
    maxStorageGB: number;
    maxApiCallsPerDay: number;
  };

  // Current usage
  usage: {
    activeUsers: number;
    companies: number;
    branches: number;
    storageGB: number;
    apiCallsToday: number;
  };

  // Modules included
  modules: string[]; // ["inventory", "sales", "purchasing", "accounts", "payroll"]

  // Billing
  billingCycle: "monthly" | "quarterly" | "annual";
  amount: number; // in paise
  currency: string;
  lastPaymentDate?: string;
  nextPaymentDate?: string;

  groupId: string;
  createdAt: string;
  lastModifiedAt: string;
}

/** System configuration setting */
export interface SystemConfiguration {
  id: string;
  category:
    | "general"
    | "security"
    | "email"
    | "notifications"
    | "integrations"
    | "performance";
  key: string;
  label: string;
  description: string;
  value: string | number | boolean | Record<string, unknown>;
  dataType: "string" | "number" | "boolean" | "json" | "encrypted";
  editable: boolean;
  restartRequired: boolean;
  companyId?: string; // null for system-wide
  lastModifiedBy: string;
  lastModifiedAt: string;
}

/** DPDP compliance - data subject request */
export interface DataSubjectRequest {
  id: string;
  requestType: "access" | "erasure" | "portability" | "correction";
  subjectType: "customer" | "employee" | "supplier";
  subjectId: string;
  subjectName: string;
  subjectEmail: string;
  requestedBy: string; // admin user
  requestedAt: string;
  status: "pending" | "in-progress" | "completed" | "rejected";
  reason?: string; // for rejection
  dataExportUrl?: string; // for access/portability
  completedBy?: string;
  completedAt?: string;
  notes?: string;
  companyId: string;
}

/** Maintenance mode configuration */
export interface MaintenanceMode {
  enabled: boolean;
  startTime: string;
  endTime?: string;
  message: string;
  allowedUserIds: string[]; // admins who can still access
  enabledBy: string;
  enabledAt: string;
}

/** One record of a user action kept for review (administration audit log). */
export interface AuditEntry {
  id: string;
  /** ISO timestamp of the action. */
  timestamp: string;
  actorId: string;
  actorName: string;
  role: string;
  /** Module the action happened in, e.g. sales, inventory, hr. */
  module: string;
  action: string;
  entityType: string;
  entityId?: string;
  /** Human-readable one-liner shown in the log table. */
  summary: string;
  companyId?: string;
  branchId?: string;
}
