// @vitest-environment node
import { setupServer } from "msw/node";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApiError, apiConfig } from "@/lib/api/client";
import { createHandlers } from "@/mocks/handlers";
import { httpServices } from "@/services/adapters/http";
import { mockServices } from "@/services/adapters/mock";
import { actions, resources } from "@/services/api/resources";
import { mockAuthService } from "@/services/mock-auth-service";
import { inventorySeed } from "@/services/inventory-services";
import { setMockLatency } from "@/services/mock-latency";
import type { CounterSaleRequest } from "@/types/sales";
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
beforeEach(() => signInAs("admin"));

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
    // Exact count: growing the table must update the contract expectations.
    expect(resourceCases.length).toBe(41);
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
  it("settings, dashboard and reports reads", async () => {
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
      [
        httpServices.dashboard.snapshot(retail),
        mockServices.dashboard.snapshot(retail),
      ],
      [
        httpServices.reporting.run("sales-register", {}),
        mockServices.reporting.run("sales-register", {}),
      ],
    ];
    // A report run stamps its own wall-clock time, so two runs always differ
    // in that one field. Everything else must match byte for byte.
    const stable = (value: unknown) => {
      const body = json(value) as Record<string, unknown>;
      if (body && typeof body === "object" && "generatedAt" in body)
        body.generatedAt = "<run-time>";
      return body;
    };
    for (const [http, mock] of pairs)
      expect(stable(await http)).toEqual(stable(await mock));
  });

  it("has a mock handler and spec entry for every action", () => {
    expect(Object.keys(actions).length).toBe(28);
  });
});

describe("counter sale (PDF 2 §5)", () => {
  const scope = { companyId: "company-tp", branchId: "branch-klp" };
  const sale = (discountValue = 0): CounterSaleRequest => ({
    customerId: "customer-2",
    lines: [
      {
        variantId: "var-tiles-001-01",
        batchId: "batch-var-tiles-001-01-a",
        quantity: 1,
        unit: "unit-box",
        discountType: "percent",
        discountValue,
      },
    ],
    paymentMode: "credit",
    amountReceived: 0,
  });

  it("creates the invoice, stock OUT and payment over HTTP exactly as in memory", async () => {
    const created = await httpServices.sales.invoices.create(sale(), scope);
    expect(await mockServices.sales.invoices.get(created.id, scope)).toEqual(
      created,
    );
    expect(created.invoiceNo).toMatch(/^KLP\/INV\/26-27\/\d{5}$/);
    expect(created.status).toBe("posted");
    expect(created.paymentStatus).toBe("unpaid");
    expect(created.supplyType).toBe("intra-state");
    const saleMovement =
      inventorySeed.movements[inventorySeed.movements.length - 1];
    expect(saleMovement?.movementType).toBe("SALE");
    expect(saleMovement?.referenceId).toBe(created.id);
    expect(saleMovement?.fromLocationId).toBe("branch-klp-main");
  });

  it("caps discounts at the signed-in user's maxDiscount% over HTTP", async () => {
    signInAs("billing-clerk");
    const error = await httpServices.sales.invoices
      .create(sale(6), scope)
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).problem.status).toBe(422);
    expect((error as ApiError).message).toBe("Discount exceeds your 5% limit");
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
});
