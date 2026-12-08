import { http, HttpResponse, type HttpHandler } from "msw";
import {
  actions,
  resources,
  type ActionId,
  type ActionSpec,
  type ResourceSpec,
} from "@/services/api/resources";
import type {
  InventoryQuery,
  Scope,
  Services,
  WriteOptions,
} from "@/services/ports";

/**
 * A mock /v1 API answered by an in-memory implementation of the ports. The
 * HTTP adapter cannot tell it apart from a real server, so `msw` mode and the
 * contract tests exercise the exact requests a backend will receive.
 */

type Operation = (...args: unknown[]) => Promise<unknown>;
type Implementation = Partial<Record<string, Operation>>;

interface RequestContext {
  request: Request;
  url: URL;
  scope: Scope;
  params: Record<string, string>;
  body: unknown;
  options: WriteOptions;
}

function scopeFrom(request: Request): Scope {
  return {
    companyId: request.headers.get("X-Scope-Company"),
    branchId: request.headers.get("X-Scope-Branch"),
    divisionId: request.headers.get("X-Scope-Division"),
  };
}

function listQuery(url: URL, scope: Scope): InventoryQuery {
  const search = url.searchParams;
  const sort = search.get("sort");
  const filter = search.get("filter");
  return {
    ...scope,
    page: Number(search.get("page") ?? 1),
    pageSize: Number(search.get("pageSize") ?? 50),
    ...(search.has("search") ? { search: search.get("search") ?? "" } : {}),
    sort: sort
      ? { id: sort.replace(/^-/, ""), desc: sort.startsWith("-") }
      : null,
    ...(filter
      ? { filters: JSON.parse(filter) as InventoryQuery["filters"] }
      : {}),
    ...(search.has("locationId")
      ? { locationId: search.get("locationId") }
      : {}),
  };
}

function problem(request: Request, status: number, detail: string) {
  const titles: Record<number, string> = {
    403: "Forbidden",
    404: "Not found",
    409: "Conflict",
    422: "Unprocessable content",
  };
  return HttpResponse.json(
    {
      type: "about:blank",
      title: titles[status] ?? "Request failed",
      status,
      detail,
      correlationId: request.headers.get("X-Correlation-Id") ?? "mock",
    },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

/** Mock service errors are plain Errors; map them to the statuses a server would use. */
function statusFor(message: string) {
  if (/idempotency key/i.test(message)) return 409;
  if (/not found/i.test(message)) return 404;
  if (
    /outside the (current organization|permitted) scope|permission/i.test(
      message,
    )
  )
    return 403;
  return 422;
}

async function respond(
  request: Request,
  run: () => Promise<unknown>,
  success = 200,
) {
  try {
    const result = await run();
    if (result instanceof Response) return result;
    if (result === undefined) return new HttpResponse(null, { status: 204 });
    if (result === null) return problem(request, 404, "Not found.");
    return HttpResponse.json(result, { status: success });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Request failed.";
    return problem(request, statusFor(detail), detail);
  }
}

async function contextOf(
  request: Request,
  params: Record<string, string | readonly string[] | undefined>,
): Promise<RequestContext> {
  const text = request.method === "GET" ? "" : await request.text();
  return {
    request,
    url: new URL(request.url),
    scope: scopeFrom(request),
    params: Object.fromEntries(
      Object.entries(params).map(([name, value]) => [name, String(value)]),
    ),
    body: text ? JSON.parse(text) : undefined,
    options: {
      ...(request.headers.get("Idempotency-Key")
        ? { idempotencyKey: request.headers.get("Idempotency-Key")! }
        : {}),
    },
  };
}

function itemKey(spec: ResourceSpec, params: Record<string, string>) {
  const names = spec.key ?? ["id"];
  return names.length === 1
    ? params[names[0]!]!
    : Object.fromEntries(names.map((name) => [name, params[name]]));
}

function resourceHandlers(
  baseUrl: string,
  spec: ResourceSpec,
  impl: Implementation,
): HttpHandler[] {
  const collection = `${baseUrl}${spec.path}`;
  const item = `${collection}${(spec.key ?? ["id"]).map((name) => `/:${name}`).join("")}`;
  const handlers: HttpHandler[] = [];
  const call = (name: string) => {
    const operation = impl[name];
    if (!operation) throw new Error(`Port is missing ${spec.path} ${name}`);
    return operation;
  };
  if (spec.ops.includes("list"))
    handlers.push(
      http.get(collection, async ({ request, params }) => {
        const context = await contextOf(request, params);
        return respond(request, () =>
          call("list")(listQuery(context.url, context.scope)),
        );
      }),
    );
  if (spec.ops.includes("get"))
    handlers.push(
      http.get(item, async ({ request, params }) => {
        const context = await contextOf(request, params);
        return respond(request, () =>
          call("get")(itemKey(spec, context.params), context.scope),
        );
      }),
    );
  if (spec.ops.includes("create"))
    handlers.push(
      http.post(collection, async ({ request, params }) => {
        const context = await contextOf(request, params);
        return respond(
          request,
          () => call("create")(context.body, context.scope),
          201,
        );
      }),
    );
  if (spec.ops.includes("update"))
    handlers.push(
      http.patch(item, async ({ request, params }) => {
        const context = await contextOf(request, params);
        return respond(request, () =>
          call("update")(
            itemKey(spec, context.params),
            context.body,
            context.scope,
          ),
        );
      }),
    );
  if (spec.ops.includes("delete"))
    handlers.push(
      http.delete(item, async ({ request, params }) => {
        const context = await contextOf(request, params);
        return respond(request, () =>
          call("delete")(itemKey(spec, context.params), context.scope),
        );
      }),
    );
  return handlers;
}

/** One entry per action, so a new action without a mock handler fails typecheck. */
function actionHandlers(
  services: Services,
): Record<ActionId, (context: RequestContext) => Promise<unknown>> {
  const { catalog, inventory, sales, purchasing, accounts, attendance } =
    services;
  return {
    "catalog.prices.previewBulkAdjustment": (c) =>
      catalog.prices.previewBulkAdjustment(c.body as never, c.scope),
    "catalog.prices.confirmBulkAdjustment": (c) =>
      catalog.prices.confirmBulkAdjustment(c.body as never, c.scope),
    "inventory.movements.post": (c) =>
      inventory.movements.post(c.body as never, c.scope),
    "inventory.settings.get": (c) => inventory.settings.get(c.scope),
    "sales.settings.get": (c) => sales.settings.get(c.scope),
    "sales.invoices.counterSale": (c) =>
      sales.invoices.create(c.body as never, c.scope, c.options),
    "sales.invoices.createDraft": (c) =>
      sales.invoices.createDraft(c.body as never, c.scope, c.options),
    "sales.invoices.confirm": (c) =>
      sales.invoices.confirm(
        c.params.id ?? "",
        c.body as never,
        c.scope,
        c.options,
      ),
    "sales.invoices.update": (c) =>
      sales.invoices.update(
        c.params.id ?? "",
        c.body as never,
        c.scope,
        c.options,
      ),
    "sales.invoices.remove": (c) =>
      sales.invoices.remove(c.params.id ?? "", c.scope, c.options),
    "purchasing.settings.get": (c) => purchasing.settings.get(c.scope),
    "purchasing.goods-receipts.create": (c) =>
      purchasing.goodsReceipts.create(c.body as never, c.scope, c.options),
    "purchasing.goods-receipts.confirm": (c) =>
      purchasing.goodsReceipts.confirm(
        c.params.id ?? "",
        c.body as never,
        c.scope,
        c.options,
      ),
    "purchasing.supplier-bills.create": (c) =>
      purchasing.supplierBills.create(c.body as never, c.scope, c.options),
    "purchasing.supplier-bills.confirm": (c) =>
      purchasing.supplierBills.confirm(
        c.params.id ?? "",
        c.body as never,
        c.scope,
        c.options,
      ),
    "accounts.settings.get": (c) => accounts.settings.get(c.scope),
    "accounts.receipts.record": (c) =>
      accounts.receipts.record(c.body as never, c.scope, c.options),
    "accounts.payments.record": (c) =>
      accounts.payments.record(c.body as never, c.scope, c.options),
    "accounts.payments.allocate": (c) =>
      accounts.payments.allocate(
        c.params.id ?? "",
        c.body as never,
        c.scope,
        c.options,
      ),
    "accounts.reconciliation.get": (c) => accounts.reconcile(c.scope),
    "attendance.punches.record": (c) =>
      attendance.punches.record(c.body as never, c.scope, c.options),
    "attendance.leaves.apply": (c) =>
      attendance.leaves.apply(c.body as never, c.scope, c.options),
    "attendance.leaves.decide": (c) =>
      attendance.leaves.decide(
        c.params.id ?? "",
        c.body as never,
        c.scope,
        c.options,
      ),
    "attendance.permissions.apply": (c) =>
      attendance.permissions.apply(c.body as never, c.scope, c.options),
    "attendance.permissions.decide": (c) =>
      attendance.permissions.decide(
        c.params.id ?? "",
        c.body as never,
        c.scope,
        c.options,
      ),
    "attendance.comp-offs.apply": (c) =>
      attendance.compOffs.apply(c.body as never, c.scope, c.options),
    "attendance.comp-offs.decide": (c) =>
      attendance.compOffs.decide(
        c.params.id ?? "",
        c.body as never,
        c.scope,
        c.options,
      ),
    "identity.me": (c) => services.identity.get(c.scope),
    "reporting.run": (c) =>
      services.reporting.run(c.params.id ?? "", c.body as never),
    "dashboard.snapshot": (c) => services.dashboard.snapshot(c.scope),
  };
}

export function createHandlers(
  services: Services,
  baseUrl: string,
): HttpHandler[] {
  const byPort = services as unknown as Record<
    string,
    Record<string, Implementation>
  >;
  const handlers = Object.entries(resources).flatMap(([module, members]) =>
    Object.entries(members).map(([member, spec]) => {
      const impl = byPort[module]?.[member];
      if (!impl)
        throw new Error(`No port implementation for ${module}.${member}`);
      return resourceHandlers(baseUrl, spec, impl);
    }),
  );
  const implementations = actionHandlers(services);
  const actionList = (Object.keys(actions) as ActionId[]).map((id) => {
    const spec: ActionSpec = actions[id];
    const path = `${baseUrl}${spec.path.replace(/\{(\w+)\}/g, ":$1")}`;
    const method = spec.method === "get" ? http.get : http.post;
    return method(path, async ({ request, params }) => {
      const context = await contextOf(request, params);
      return respond(
        request,
        () => implementations[id](context),
        spec.successStatus ?? 200,
      );
    });
  });
  // Actions first: "/v1/inventory/movements" POST must not be shadowed.
  return [...actionList, ...handlers.flat()];
}
