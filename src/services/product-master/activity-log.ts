import type { ActivityLog } from "@/types/product-master";
import type { ServiceScope } from "@/services/contracts";
import {
  activityLogs,
  beginRequest,
  clone,
  products,
  setProductMasterErrorState,
} from "@/services/product-master/store";
import {
  asReadable,
  listResult,
  productInScope,
} from "@/services/product-master/query";
import type { ActivityLogService } from "@/services/product-master/types";

function activityInScope(log: ActivityLog, scope: ServiceScope): boolean {
  const product = products.find((item) => item.id === log.productId);
  return product ? productInScope(product, scope) : false;
}

export const activityLogService: ActivityLogService = {
  setErrorState: setProductMasterErrorState,
  async list(params) {
    await beginRequest();
    return listResult(
      activityLogs.filter((log) => activityInScope(log, params)),
      params,
      (log) => `${log.action} ${log.actor} ${log.details} ${log.productId}`,
      (log, key) => asReadable(log)[key],
    );
  },
  async get(id, scope) {
    await beginRequest();
    const log = activityLogs.find((item) => item.id === id);
    return log && activityInScope(log, scope) ? clone(log) : null;
  },
};

export const productMasterActivityLogService = activityLogService;
