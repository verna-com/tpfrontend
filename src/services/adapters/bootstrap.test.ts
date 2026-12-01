// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { apiConfig } from "@/lib/api/client";
import { createHandlers } from "@/mocks/handlers";
import { httpServices } from "@/services/adapters/http";
import { mockServices } from "@/services/adapters/mock";
import { mockAuthService } from "@/services/mock-auth-service";
import { setMockLatency } from "@/services/mock-latency";
import { useAppStore } from "@/store/use-app-store";

/**
 * The /v1/me bootstrap and the ETag path are what let `http` mode replace seed
 * data and protect concurrent edits. Both must survive the adapter boundary.
 */

apiConfig.baseUrl = "http://localhost/api";

const seen: { ifMatch: string | null } = { ifMatch: null };
const base = apiConfig.baseUrl;

// Custom handlers first: MSW uses the first match, and these stand in for a
// backend that sends version tokens the in-memory store does not have.
const versioned = [
  http.get(`${base}/v1/catalog/products/:id`, () =>
    HttpResponse.json({ id: "product-1" }, { headers: { ETag: '"v1"' } }),
  ),
  http.patch(`${base}/v1/catalog/products/:id`, ({ request }) => {
    seen.ifMatch = request.headers.get("If-Match");
    return HttpResponse.json(
      { id: "product-1" },
      { headers: { ETag: '"v2"' } },
    );
  }),
];

const server = setupServer(...versioned, ...createHandlers(mockServices, base));

const json = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

beforeAll(() => {
  setMockLatency(false);
  server.listen({ onUnhandledRequest: "error" });
  const user = mockAuthService.findUserForRole("admin");
  if (!user) throw new Error("No demo user for admin");
  useAppStore.setState({ userId: user.id });
});
afterAll(() => server.close());

describe("organization bootstrap", () => {
  it("returns the signed-in user and their permitted companies over HTTP", async () => {
    const user = mockAuthService.findUserForRole("admin");
    const local = await mockServices.identity.get({ companyId: null });
    const remote = await httpServices.identity.get({ companyId: null });

    expect(remote).toEqual(json(local));
    expect(remote.user.id).toBe(user?.id);
    expect(remote.companies.length).toBeGreaterThan(0);
    expect(
      remote.companies.every((company) =>
        (user?.companyAccess ?? []).includes(company.id),
      ),
    ).toBe(true);
    expect(
      remote.branches.every((branch) =>
        remote.companies.some((company) => company.id === branch.companyId),
      ),
    ).toBe(true);
  });
});

describe("optimistic concurrency", () => {
  it("reads the record version and sends it back as If-Match", async () => {
    const scope = { companyId: "company-tp", branchId: null };
    const record = await httpServices.catalog.products.getWithMeta?.(
      "product-1",
      scope,
    );
    expect(record?.etag).toBe('"v1"');

    await httpServices.catalog.products.update(
      "product-1",
      { name: "Edited" },
      scope,
      { etag: record?.etag ?? undefined },
    );
    expect(seen.ifMatch).toBe('"v1"');
  });

  it("sends no If-Match when the store has no version token", async () => {
    seen.ifMatch = null;
    await httpServices.catalog.products.update(
      "product-1",
      { name: "Edited" },
      { companyId: "company-tp" },
    );
    expect(seen.ifMatch).toBeNull();
  });
});
