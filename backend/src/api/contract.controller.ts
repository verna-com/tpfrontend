import {
  All,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import {
  CurrentUser,
  ReqScope,
  type Scope,
  type SessionUser,
} from "../common/scope";
import { notFound } from "../common/problem";
import { ApiService } from "./api.service";

/**
 * Dispatcher for the whole /v1 contract (api-contract/openapi.yaml). Route
 * patterns mirror the resources table: collections, items, composite items
 * (catalog prices) and the action endpoints.
 */
@Controller()
export class ContractController {
  constructor(private readonly api: ApiService) {}

  // ── dashboard ──

  @Get("v1/dashboard")
  snapshot(@ReqScope() scope: Scope) {
    return this.api.snapshot(scope);
  }

  /**
   * URL resource segments are kebab-case while the service table keys use the
   * camelCase port member names; "tax-rates" is the one member whose name
   * differs from its path segment entirely (port member `taxes`).
   */
  private resourceKey(module: string, resource: string): string {
    const camel = resource.replace(/-([a-z])/g, (_, char: string) =>
      char.toUpperCase(),
    );
    return `${module}.${camel === "taxRates" ? "taxes" : camel}`;
  }

  // ── collections (list + GET actions) ──

  @Get("v1/:module/:resource")
  async list(
    @Param("module") module: string,
    @Param("resource") resource: string,
    @Req() request: Request,
    @ReqScope() scope: Scope,
  ) {
    const key = this.resourceKey(module, resource);
    switch (key) {
      case "inventory.settings":
        return this.api.settings("inventory.settings", scope);
      case "sales.settings":
        return this.api.settings("sales.settings", scope);
      case "purchasing.settings":
        return this.api.settings("purchasing.settings", scope);
      case "accounts.settings":
        return this.api.settings("accounts.settings", scope);
      default:
        return this.api.list(key, request, scope);
    }
  }

  // ── items ──

  @Get("v1/:module/:resource/:id")
  get(
    @Param("module") module: string,
    @Param("resource") resource: string,
    @Param("id") id: string,
    @ReqScope() scope: Scope,
  ) {
    return this.api.get(this.resourceKey(module, resource), [id], scope);
  }

  @Get("v1/:module/:resource/:id/:sub")
  getComposite(
    @Param("module") module: string,
    @Param("resource") resource: string,
    @Param("id") id: string,
    @Param("sub") sub: string,
    @ReqScope() scope: Scope,
  ) {
    return this.api.get(this.resourceKey(module, resource), [id, sub], scope);
  }

  // ── writes ──

  @Post("v1/:module/:resource")
  post(
    @Param("module") module: string,
    @Param("resource") resource: string,
    @Req() request: Request,
    @ReqScope() scope: Scope,
    @CurrentUser() user: SessionUser | undefined,
  ) {
    return this.postAction(module, resource, request, scope, user);
  }

  @Post("v1/:module/:resource/:id")
  postNested(
    @Param("module") module: string,
    @Param("resource") resource: string,
    @Param("id") id: string,
    @Req() request: Request,
    @ReqScope() scope: Scope,
    @CurrentUser() user: SessionUser | undefined,
  ) {
    return this.postAction(module, resource, request, scope, user, id);
  }

  private postAction(
    module: string,
    resource: string,
    request: Request,
    scope: Scope,
    user: SessionUser | undefined,
    nested?: string,
  ) {
    const body = (request.body ?? {}) as Record<string, unknown>;
    if (module === "inventory" && resource === "movements")
      return this.api.postMovement(body);
    if (module === "sales" && resource === "invoices")
      return this.api.counterSale(body, scope, user);
    if (module === "reports" && nested === "runs")
      return this.api.runReport(resource, body);
    if (module === "catalog" && resource === "price-adjustments") {
      if (nested === "previews") return this.api.previewBulkAdjustment(body, scope);
      return this.api.confirmBulkAdjustment(body, scope);
    }
    return this.api.create(this.resourceKey(module, resource), body, scope);
  }

  @Patch("v1/:module/:resource/:id")
  patch(
    @Param("module") module: string,
    @Param("resource") resource: string,
    @Param("id") id: string,
    @Req() request: Request,
    @ReqScope() scope: Scope,
  ) {
    return this.api.update(
      this.resourceKey(module, resource),
      [id],
      (request.body ?? {}) as Record<string, unknown>,
      scope,
    );
  }

  @Patch("v1/:module/:resource/:id/:sub")
  patchComposite(
    @Param("module") module: string,
    @Param("resource") resource: string,
    @Param("id") id: string,
    @Param("sub") sub: string,
    @Req() request: Request,
    @ReqScope() scope: Scope,
  ) {
    return this.api.update(
      this.resourceKey(module, resource),
      [id, sub],
      (request.body ?? {}) as Record<string, unknown>,
      scope,
    );
  }

  @Delete("v1/:module/:resource/:id")
  del(
    @Param("module") module: string,
    @Param("resource") resource: string,
    @Param("id") id: string,
    @ReqScope() scope: Scope,
  ) {
    return this.api.delete(this.resourceKey(module, resource), [id], scope);
  }

  @Delete("v1/:module/:resource/:id/:sub")
  delComposite(
    @Param("module") module: string,
    @Param("resource") resource: string,
    @Param("id") id: string,
    @Param("sub") sub: string,
    @ReqScope() scope: Scope,
  ) {
    return this.api.delete(this.resourceKey(module, resource), [id, sub], scope);
  }

  // Catch-all guard: anything reaching here was not part of the contract.
  @All("v1/*path")
  unknown(@Param("path") path: string) {
    throw notFound(`Unknown endpoint: /v1/${path}`);
  }
}
