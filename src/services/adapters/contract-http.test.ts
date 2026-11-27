// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApiError, apiConfig, apiFetch } from "@/lib/api/client";
import { httpServices } from "@/services/adapters/http";
import { mockServices } from "@/services/adapters/mock";
import { actions, resources } from "@/services/api/resources";
import { mockAuthService } from "@/services/mock-auth-service";
import { setMockLatency } from "@/services/mock-latency";
import type { CounterSaleRequest } from "@/types/sales";
import type { ListQuery, Scope } from "@/services/ports";
import { useAppStore } from "@/store/use-app-store";

/**
 * The real-backend twin of contract.test.ts (Phase 4 exit gate): with
 * NEXT_PUBLIC_DATA_MODE=http the HTTP adapter is answered by the TP One API
 * (NestJS + PostgreSQL + Prisma) and must return exactly what the in-memory
 * adapter returns. Run against a freshly seeded database:
 *
 *   cd backend && npm run db:seed && npm run start
 *   npm run test:contract:http
 *
 * The suite only runs in http mode; under the default mock mode `npm test`
 * skips it (the backend is not part of the offline check).
 */

apiConfig.baseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";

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
const branchKLP: Scope = { companyId: "company-tp", branchId: "branch-klp" };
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

// Node fetch has no cookie jar, so the backend falls back to the seeded
// owner-admin user for anonymous requests. For role-scoped cases we log in
// over HTTP and inject the returned JWT as a Bearer token.
let authToken: string | null = null;
const originalFetch = globalThis.fetch;

async function loginAs(username: string, password = "demo") {
  const response = await originalFetch(`${apiConfig.baseUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  expect(response.status).toBe(201);
  const setCookie = response.headers.get("set-cookie") ?? "";
  const match = setCookie.match(/access_token=([^;]+)/);
  expect(match).toBeTruthy();
  authToken = decodeURIComponent(match![1]!);
}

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

describe.runIf(apiConfig.mode === "http")(
  "contract against the live backend (http mode)",
  () => {
    beforeAll(async () => {
      globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
        if (authToken) {
          const headers = new Headers(init?.headers);
          if (!headers.has("Authorization"))
            headers.set("Authorization", `Bearer ${authToken}`);
          return originalFetch(input, { ...init, headers });
        }
        return originalFetch(input, init);
      }) as typeof fetch;
      setMockLatency(false);
      // Fail fast (with a clear error) when the API is not reachable.
      await apiFetch("/v1/dashboard", {}, { scope: retail });
    });

    afterAll(() => {
      globalThis.fetch = originalFetch;
    });

    beforeEach(() => {
      authToken = null;
      signInAs("owner-admin");
    });

    describe("list and get return the same data as the in-memory adapter", () => {
      it.each(resourceCases)("$name", async ({ module, member, spec }) => {
        const mock = port(mockServices, module, member);
        const http = port(httpServices, module, member);
        for (const scope of [groupView, retail]) {
          const expected = await mock.list!(query(scope));
          const actual = await http.list!(query(scope));
          expect(actual).toEqual(json(expected));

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
        expect(resourceCases.length).toBe(34);
      });
    });

    describe("query encoding", () => {
      it("preserves search, sort and typed filters", async () => {
        const q = query(retail, {
          search: "tile",
          sort: { id: "name", desc: true },
          filters: { status: "active", missingPrice: false },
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

    describe("actions return the same data as the in-memory adapter", () => {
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
            httpServices.dashboard.snapshot(groupView),
            mockServices.dashboard.snapshot(groupView),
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
        for (const [http, mock] of pairs)
          expect(await http).toEqual(json(await mock));
      });

      it("has a spec entry for every action", () => {
        expect(Object.keys(actions).length).toBe(10);
      });
    });

    describe("permissions come from the session, not the client", () => {
      it("limits a single-company user over HTTP exactly as in memory", async () => {
        await loginAs("cashier@tpgroup.in");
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
        const [template] = (
          await httpServices.catalog.brands.list(query(retail))
        ).rows;
        expect(template).toBeDefined();
        const { id: _ignored, ...data } = template!;
        void _ignored;
        const created = await httpServices.catalog.brands.create(
          { ...data, name: "Contract http brand" },
          retail,
        );
        expect(created.id).toBeTruthy();
        expect(
          await httpServices.catalog.brands.get(created.id, retail),
        ).toEqual(created);

        const updated = await httpServices.catalog.brands.update(
          created.id,
          { name: "Renamed http brand" },
          retail,
        );
        expect(updated.name).toBe("Renamed http brand");

        await httpServices.catalog.brands.delete(created.id, retail);
        expect(
          await httpServices.catalog.brands.get(created.id, retail),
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

    describe("counter sale (PDF 2 §5)", () => {
      it("creates the invoice, stock OUT and payment over HTTP", async () => {
        const created = await httpServices.sales.invoices.create(
          sale(),
          branchKLP,
        );
        expect(created.invoiceNo).toMatch(/^TP\/26-27\/\d{5}$/);
        expect(created.status).toBe("posted");
        expect(created.paymentStatus).toBe("unpaid");
        expect(created.supplyType).toBe("intra-state");

        const movements = await httpServices.inventory.movements.list(
          query(retail, { search: created.id, pageSize: 100 }),
        );
        const saleMovement = movements.rows.find(
          (row) => row.referenceId === created.id,
        );
        expect(saleMovement?.movementType).toBe("SALE");
        expect(saleMovement?.fromLocationId).toBe("branch-klp-main");

        const fetched = await httpServices.sales.invoices.get(
          created.id,
          branchKLP,
        );
        expect(fetched).toEqual(created);
      });

      it("caps discounts at the signed-in user's maxDiscount% over HTTP", async () => {
        await loginAs("cashier@tpgroup.in");
        const error = await httpServices.sales.invoices
          .create(sale(6), branchKLP)
          .catch((caught: unknown) => caught);
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).problem.status).toBe(422);
        expect((error as ApiError).message).toBe(
          "Discount exceeds your 5% limit",
        );
      });

      it("replays idempotent counter-sales (double submit, one invoice)", async () => {
        const idempotencyKey = `http-contract-${Date.now()}`;
        const body = JSON.stringify(sale());
        const first = await apiFetch<{ id: string }>(
          "/v1/sales/invoices",
          { method: "POST", body },
          { idempotencyKey, scope: branchKLP },
        );
        const second = await apiFetch<{ id: string }>(
          "/v1/sales/invoices",
          { method: "POST", body },
          { idempotencyKey, scope: branchKLP },
        );
        expect(second.id).toBe(first.id);
        const matching = await httpServices.sales.invoices.list(
          query(retail, { search: first.id, pageSize: 100 }),
        );
        expect(matching.rows.filter((row) => row.id === first.id).length).toBe(
          1,
        );
      });
    });
  },
);
