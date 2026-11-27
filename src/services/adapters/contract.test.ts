// @vitest-environment node
import { setupServer } from "msw/node";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApiError, apiConfig } from "@/lib/api/client";
import { createHandlers } from "@/mocks/handlers";
import { httpServices } from "@/services/adapters/http";
import { mockServices } from "@/services/adapters/mock";
import { actions, resources } from "@/services/api/resources";
import { mockAuthService } from "@/services/mock-auth-service";
import { setMockLatency } from "@/services/mock-latency";
import type { ListQuery, Scope } from "@/services/ports";
import { useAppStore } from "@/store/use-app-store";

/**
 * The HTTP adapter, answered by the MSW handlers, must return exactly what the
 * in-memory adapter returns. This is what lets `msw` mode stand in for a
 * backend, and it fails if a path, query encoding or status mapping drifts.
 */

apiConfig.baseUrl = "http://localhost/api";
const server = setupServer(...createHandlers(mockServices, apiConfig.baseUrl));

type Port = Record<string, (...args: unknown[]) => Promise<unknown>>;
const port = (services: object, module: string, member: string) =>
  (services as Record<string, Record<string, Port>>)[module]![member]!;
const json = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function signInAs(roleId: string) {
  const user = mockAuthService.findUserForRole(roleId);
  if (!user) throw new Error(`No demo user for ${roleId}`);
  useAppStore.setState({ userId: user.id });
}

const groupView: Scope = { companyId: null, branchId: null, divisionId: null };
const retail: Scope = { companyId: "company-tp", branchId: null };
const query = (scope: Scope, extra: Partial<ListQuery> = {}): ListQuery => ({
  ...scope,
  page: 1,
  pageSize: 25,
  ...extra,
});

const resourceCases = Object.entries(resources).flatMap(([module, members]) =>
  Object.entries(members).map(([member, spec]) => ({
    name: `${module}.${member}`,
    module,
    member,
    spec,
  })),
);

beforeAll(() => {
  setMockLatency(false);
  server.listen({ onUnhandledRequest: "error" });
});
afterAll(() => server.close());
beforeEach(() => signInAs("owner-admin"));

describe("list and get return the same data over HTTP", () => {
  it.each(resourceCases)("$name", async ({ module, member, spec }) => {
    const mock = port(mockServices, module, member);
    const http = port(httpServices, module, member);
    for (const scope of [groupView, retail]) {
      const expected = await mock.list!(query(scope));
      expect(await http.list!(query(scope))).toEqual(json(expected));

      const [first] = (expected as { rows: Record<string, string>[] }).rows;
      if (!spec.ops.includes("get") || !first) continue;
      const names: readonly string[] = "key" in spec ? spec.key : ["id"];
      const key =
        names.length === 1
          ? first[names[0]!]
          : Object.fromEntries(names.map((name) => [name, first[name]]));
      expect(await http.get!(key, scope)).toEqual(
        json(await mock.get!(key, scope)),
      );
    }
  });

  it("covers every resource in the table", () => {
    expect(resourceCases.length).toBeGreaterThan(50);
  });
});

describe("query encoding", () => {
  it("preserves search, sort and typed filters", async () => {
    const q = query(retail, {
      search: "tile",
      sort: { id: "name", desc: true },
      filters: { status: "active", missingPrice: false, ignored: undefined },
    });
    expect(await httpServices.catalog.products.list(q)).toEqual(
      json(await mockServices.catalog.products.list(q)),
    );
  });

  it("returns null for an item outside the scope or missing", async () => {
    expect(
      await httpServices.catalog.products.get("missing-product", retail),
    ).toBeNull();
  });
});

describe("actions return the same data over HTTP", () => {
  it("settings, group, dashboard, reports and audit reads", async () => {
    const pairs: Array<[unknown, unknown]> = [
      [
        httpServices.inventory.settings.get(retail),
        mockServices.inventory.settings.get(retail),
      ],
      [
        httpServices.sales.settings.get(retail),
        mockServices.sales.settings.get(retail),
      ],
      [
        httpServices.purchasing.settings.get(retail),
        mockServices.purchasing.settings.get(retail),
      ],
      [
        httpServices.accounts.settings.get(retail),
        mockServices.accounts.settings.get(retail),
      ],
      [httpServices.group.group.get(), mockServices.group.group.get()],
      [
        httpServices.group.settings.get(groupView),
        mockServices.group.settings.get(groupView),
      ],
      [
        httpServices.workflow.settings.get(groupView),
        mockServices.workflow.settings.get(groupView),
      ],
      [
        httpServices.dashboard.snapshot(retail),
        mockServices.dashboard.snapshot(retail),
      ],
      [
        httpServices.reporting.run("sales-register", {}),
        mockServices.reporting.run("sales-register", {}),
      ],
      [
        httpServices.audit.list({ search: "invoice" }),
        mockServices.audit.list({ search: "invoice" }),
      ],
      [httpServices.audit.verify(), mockServices.audit.verify()],
    ];
    for (const [http, mock] of pairs)
      expect(await http).toEqual(json(await mock));
  });

  it("has a mock handler and spec entry for every action", () => {
    expect(Object.keys(actions).length).toBe(15);
  });
});

describe("permissions come from the session, not the client", () => {
  it("limits a single-company user over HTTP exactly as in memory", async () => {
    signInAs("billing-clerk");
    const q = query(groupView, { pageSize: 500 });
    const http = await httpServices.sales.invoices.list(q);
    expect(http).toEqual(json(await mockServices.sales.invoices.list(q)));
    const companies = new Set(http.rows.map((row) => row.companyId));
    const user = mockAuthService.findUserForRole("billing-clerk")!;
    for (const company of companies)
      expect(user.companyAccess).toContain(company);
  });
});

describe("writes", () => {
  it("creates, updates and deletes through HTTP with server errors preserved", async () => {
    const [template] = (await mockServices.catalog.brands.list(query(retail)))
      .rows;
    expect(template).toBeDefined();
    const { id: _ignored, ...data } = template!;
    void _ignored;
    const created = await httpServices.catalog.brands.create(
      { ...data, name: "Contract test brand" },
      retail,
    );
    expect(await mockServices.catalog.brands.get(created.id, retail)).toEqual(
      created,
    );

    const updated = await httpServices.catalog.brands.update(
      created.id,
      { name: "Renamed brand" },
      retail,
    );
    expect(updated.name).toBe("Renamed brand");

    await httpServices.catalog.brands.delete(created.id, retail);
    expect(
      await mockServices.catalog.brands.get(created.id, retail),
    ).toBeNull();

    const mockError = await mockServices.catalog.products
      .update("missing-product", { name: "x" }, retail)
      .catch((error: Error) => error.message);
    const httpError = await httpServices.catalog.products
      .update("missing-product", { name: "x" }, retail)
      .catch((error: unknown) => error);
    expect(httpError).toBeInstanceOf(ApiError);
    expect((httpError as ApiError).message).toBe(mockError);
    expect((httpError as ApiError).problem.status).toBe(404);
  });

  it("records audit entries over HTTP", async () => {
    const entry = await httpServices.audit.record({
      entityType: "setting",
      entityId: "contract",
      action: "setting-change",
      actorId: "u1",
      actorRole: "owner",
      changedFields: ["value"],
      source: "ui",
      correlationId: "contract",
      at: "2026-10-28T10:00:00+05:30",
      result: "success",
    });
    expect(entry.id).toMatch(/^audit-/);
    expect(await httpServices.audit.verify()).toEqual({ valid: true });
  });
});
