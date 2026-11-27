import type { AuditEntry } from "@/types/audit";
let entries: AuditEntry[] = [];
function digest(value: string) {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return String(hash);
}
export const auditService = {
  record(input: Omit<AuditEntry, "id" | "previousHash" | "hash">) {
    const previousHash = entries.at(-1)?.hash ?? "GENESIS";
    const id = `audit-${entries.length + 1}`;
    const hash = digest(JSON.stringify({ ...input, id, previousHash }));
    const entry = { ...input, id, previousHash, hash };
    entries.push(entry);
    return entry;
  },
  list(filters: { search?: string } = {}) {
    const rows = entries.filter(
      (x) =>
        !filters.search ||
        JSON.stringify(x).toLowerCase().includes(filters.search.toLowerCase()),
    );
    return Promise.resolve({ rows, total: rows.length });
  },
  verify() {
    let previous = "GENESIS";
    for (const entry of entries) {
      const expected = digest(
        JSON.stringify({ ...entry, hash: undefined, previousHash: previous }),
      );
      if (entry.previousHash !== previous || entry.hash !== expected)
        return { valid: false, brokenEntryId: entry.id };
      previous = entry.hash;
    }
    return { valid: true };
  },
  clearDemo() {
    entries = [];
  },
  seed() {
    if (entries.length) return;
    for (let i = 0; i < 120; i++)
      this.record({
        entityType: i % 2 ? "invoice" : "setting",
        entityId: `record-${i + 1}`,
        action: i % 2 ? "post" : "setting-change",
        actorId: `user-${(i % 12) + 1}`,
        actorRole: "demo",
        changedFields: i % 2 ? ["status"] : ["value"],
        source: "system",
        correlationId: `corr-${i + 1}`,
        at: "2026-10-23T10:00:00+05:30",
        result: "success",
        dummy: true,
      });
  },
};
auditService.seed();
export function auditDiff(
  before: Record<string, unknown> = {},
  after: Record<string, unknown> = {},
) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
}
