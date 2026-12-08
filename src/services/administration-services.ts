/**
 * In-memory Administration server for the demo. The audit log is a read-only
 * trail of user actions; scope and pagination work like every other mock
 * list service.
 */
import { auditEntries } from "@/mocks/administration-seed";
import { mockDelay } from "@/services/mock-latency";
import { pageOf, rowInScope, type MockListParams } from "@/services/mock-list";

const wait = () => mockDelay(120, 220);

export const auditLogService = {
  list: async (params: MockListParams) => {
    await wait();
    return pageOf(
      auditEntries.filter((row) => rowInScope(row, params)),
      params,
    );
  },
};
