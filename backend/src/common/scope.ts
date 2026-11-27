import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { Request } from "express";

/** The org scope of a request, from X-Scope-* headers (see lib/api/client.ts). */
export interface Scope {
  companyId: string | null;
  branchId: string | null;
  divisionId: string | null;
  /** Company/branch ids the signed-in user may see (empty = unrestricted). */
  allowedCompanyIds: string[];
  allowedBranchIds: string[];
}

export interface SessionUser {
  id: string;
  name: string;
  roleId: string;
  username?: string;
  maxDiscountPct?: number;
  companyAccess: string[];
  branchAccess: string[];
}

export interface ScopedRequest extends Request {
  sessionUser?: SessionUser;
  scope?: Scope;
}

export function readScope(request: Request, user?: SessionUser): Scope {
  const header = (name: string) => {
    const value = request.headers[name.toLowerCase()];
    return typeof value === "string" && value ? value : null;
  };
  return {
    companyId: header("X-Scope-Company"),
    branchId: header("X-Scope-Branch"),
    divisionId: header("X-Scope-Division"),
    allowedCompanyIds: user?.companyAccess ?? [],
    allowedBranchIds: user?.branchAccess ?? [],
  };
}

export const ReqScope = createParamDecorator(
  (_data: unknown, context: ExecutionContext): Scope => {
    const request = context.switchToHttp().getRequest<ScopedRequest>();
    return (
      request.scope ??
      (request.scope = readScope(request, request.sessionUser))
    );
  },
);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionUser | undefined =>
    context.switchToHttp().getRequest<ScopedRequest>().sessionUser,
);
