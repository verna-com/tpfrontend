import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { IS_PUBLIC } from "./public.decorator";
import type { Scope, ScopedRequest, SessionUser } from "../common/scope";

interface JwtPayload {
  sub: string;
  username: string;
  roleId: string;
}

/**
 * JWT auth (plan Phase 4): the access token travels in an httpOnly cookie or
 * an Authorization header. While AUTH_REQUIRED is not "true" (local dev /
 * contract runs), requests without a session fall back to the seeded
 * owner-admin demo user, mirroring the frontend demo session.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest<ScopedRequest>();
    const token = this.readToken(request);
    let user: SessionUser | null = null;
    if (token) {
      try {
        const payload = await this.jwt.verifyAsync<JwtPayload>(token);
        user = await this.loadUser(payload.sub);
      } catch {
        user = null;
      }
    }
    if (!user && isPublic) return true;
    if (!user && process.env.AUTH_REQUIRED === "true") {
      throw new UnauthorizedException("Sign in to continue");
    }
    const sessionUser = user ?? (await this.loadUser("user-01"));
    if (!sessionUser) throw new UnauthorizedException("No demo session available");
    request.sessionUser = sessionUser;
    request.scope = await this.deriveScope(request, sessionUser);
    return true;
  }

  /**
   * Mirrors the frontend `demoGrants` (services/demo-session.ts): the branches
   * a request may see are the user's accessible branches of the SELECTED
   * company — and none at all when the request has no company scope. This is
   * what makes group-scope queries behave identically over HTTP and in memory.
   */
  private async deriveScope(
    request: Request,
    user: SessionUser,
  ): Promise<Scope> {
    const companyId = this.header(request, "x-scope-company");
    let allowedBranchIds: string[] = [];
    if (companyId) {
      const rows = await this.prisma.branch.findMany({
        where: { id: { in: user.branchAccess }, companyId },
        select: { id: true },
      });
      allowedBranchIds = rows.map((row) => row.id);
    }
    return {
      companyId,
      branchId: this.header(request, "x-scope-branch"),
      divisionId: this.header(request, "x-scope-division"),
      allowedCompanyIds: user.companyAccess,
      allowedBranchIds,
    };
  }

  private header(request: Request, name: string): string | null {
    const value = request.headers[name.toLowerCase()];
    return typeof value === "string" && value ? value : null;
  }

  private readToken(request: Request): string | null {
    const cookie = request.headers.cookie;
    if (cookie) {
      const match = cookie.match(/(?:^|;\s*)access_token=([^;]+)/);
      if (match) return decodeURIComponent(match[1]!);
    }
    const authorization = request.headers.authorization;
    if (authorization?.startsWith("Bearer ")) return authorization.slice(7);
    return null;
  }

  private async loadUser(id: string): Promise<SessionUser | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      roleId: row.roleId,
      username: row.username,
      maxDiscountPct: row.maxDiscountPct,
      companyAccess: (row.companyAccess as string[] | null) ?? [],
      branchAccess: (row.branchAccess as string[] | null) ?? [],
    };
  }
}
