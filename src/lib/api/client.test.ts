import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch, newRequestId } from "@/lib/api/client";
import { useAppStore } from "@/store/use-app-store";

const uuidV4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function respond(
  body: string,
  init: ResponseInit & { contentType?: string } = {},
) {
  const headers = new Headers(init.headers);
  if (init.contentType) headers.set("Content-Type", init.contentType);
  return vi.fn().mockResolvedValue(new Response(body, { ...init, headers }));
}

function sentHeaders(fetchMock: ReturnType<typeof vi.fn>) {
  return (fetchMock.mock.calls[0]?.[1] as RequestInit).headers as Headers;
}

beforeEach(() => {
  useAppStore.setState({ companyId: "co1", branchId: "b1", divisionId: null });
});
afterEach(() => vi.unstubAllGlobals());

describe("newRequestId", () => {
  it("returns a v4 UUID even without crypto.randomUUID", () => {
    expect(newRequestId()).toMatch(uuidV4);
    const getRandomValues = crypto.getRandomValues.bind(crypto);
    vi.stubGlobal("crypto", { getRandomValues });
    expect(newRequestId()).toMatch(uuidV4);
  });
});

describe("apiFetch", () => {
  it("sends scope, correlation and idempotency headers for unsafe requests", async () => {
    const fetchMock = respond('{"ok":true}', {
      contentType: "application/json",
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiFetch("/v1/invoices", { method: "POST" })).resolves.toEqual(
      { ok: true },
    );

    const headers = sentHeaders(fetchMock);
    expect(headers.get("X-Scope-Company")).toBe("co1");
    expect(headers.get("X-Scope-Branch")).toBe("b1");
    expect(headers.has("X-Scope-Division")).toBe(false);
    expect(headers.get("X-Correlation-Id")).toMatch(uuidV4);
    expect(headers.get("Idempotency-Key")).toMatch(uuidV4);
    expect(headers.get("Idempotency-Key")).not.toBe(
      headers.get("X-Correlation-Id"),
    );
  });

  it("omits the idempotency key for safe requests and reuses a supplied one", async () => {
    const getMock = respond("", { status: 204 });
    vi.stubGlobal("fetch", getMock);
    await apiFetch("/v1/me");
    expect(sentHeaders(getMock).has("Idempotency-Key")).toBe(false);

    const postMock = respond("", { status: 204 });
    vi.stubGlobal("fetch", postMock);
    await apiFetch(
      "/v1/invoices",
      { method: "POST" },
      { idempotencyKey: "retry-1" },
    );
    expect(sentHeaders(postMock).get("Idempotency-Key")).toBe("retry-1");
  });

  it("maps problem+json errors without letting the body override the status", async () => {
    vi.stubGlobal(
      "fetch",
      respond('{"status":200,"code":"VERSION_CONFLICT","title":"Changed"}', {
        status: 409,
        contentType: "application/problem+json",
        headers: { "X-Correlation-Id": "server-corr" },
      }),
    );
    const error = await apiFetch("/v1/invoices/1").catch(
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).problem).toMatchObject({
      status: 409,
      code: "VERSION_CONFLICT",
      correlationId: "server-corr",
    });
  });

  it("survives a non-JSON gateway error page", async () => {
    vi.stubGlobal(
      "fetch",
      respond("<html>Bad gateway</html>", {
        status: 502,
        statusText: "Bad Gateway",
        contentType: "text/html",
      }),
    );
    const error = (await apiFetch("/v1/me").catch(
      (reason: unknown) => reason,
    )) as ApiError;
    expect(error.problem).toMatchObject({ status: 502, title: "Bad Gateway" });
  });

  it("reports network failures as ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );
    const error = (await apiFetch("/v1/me").catch(
      (reason: unknown) => reason,
    )) as ApiError;
    expect(error.problem).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });
});
