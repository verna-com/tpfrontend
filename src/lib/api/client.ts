import { env } from "@/lib/env";
import { useAppStore } from "@/store/use-app-store";

export type ApiProblem = {
  type?: string;
  title?: string;
  status: number;
  code?: string;
  detail?: string;
  correlationId: string;
  fieldErrors?: Record<string, string>;
};
export class ApiError extends Error {
  constructor(public problem: ApiProblem) {
    super(problem.detail ?? problem.title ?? "API request failed");
    this.name = "ApiError";
  }
}

/** RFC 4122 v4 ID. `crypto.randomUUID` only exists in secure contexts, so plain-HTTP LAN access falls back to `getRandomValues`. */
export function newRequestId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

export type ApiConfig = { baseUrl: string; mode: "mock" | "msw" | "http" };
export const apiConfig: ApiConfig = {
  baseUrl: env.NEXT_PUBLIC_API_BASE_URL,
  mode: env.NEXT_PUBLIC_DATA_MODE,
};

export type RequestScope = {
  companyId?: string | null;
  branchId?: string | null;
  divisionId?: string | null;
};

/** Uses the caller's resolved scope, falling back to the stored switcher values. */
function scopeHeaders(headers: Headers, scope?: RequestScope) {
  const { companyId, branchId, divisionId } = scope ?? useAppStore.getState();
  if (companyId) headers.set("X-Scope-Company", companyId);
  if (branchId) headers.set("X-Scope-Branch", branchId);
  if (divisionId) headers.set("X-Scope-Division", divisionId);
}

function parseBody(text: string, contentType: string | null): unknown {
  if (!text) return undefined;
  if (!contentType?.includes("json")) return text;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** A JSON body plus the response metadata a form needs to write back safely. */
export type ApiResponse<T> = { data: T; etag: string | null };

/**
 * Django's CSRF cookie is deliberately readable (only the session cookie is
 * httpOnly), so the double-submit token is read here and echoed in the header.
 * Absent when the backend does not use CSRF cookies, which is harmless.
 */
function csrfToken(): string | null {
  if (typeof document === "undefined") return null;
  const prefix = "csrftoken=";
  return (
    document.cookie
      .split("; ")
      .find((part) => part.startsWith(prefix))
      ?.slice(prefix.length) ?? null
  );
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  options: {
    idempotencyKey?: string;
    etag?: string;
    timeoutMs?: number;
    scope?: RequestScope;
  } = {},
): Promise<T> {
  return (await apiFetchWithMeta<T>(path, init, options)).data;
}

/** `apiFetch`, keeping the response headers callers such as edit forms need. */
export async function apiFetchWithMeta<T>(
  path: string,
  init: RequestInit = {},
  options: {
    idempotencyKey?: string;
    etag?: string;
    timeoutMs?: number;
    scope?: RequestScope;
  } = {},
): Promise<ApiResponse<T>> {
  const correlationId = newRequestId();
  const unsafe = !["GET", "HEAD", "OPTIONS"].includes(
    (init.method ?? "GET").toUpperCase(),
  );
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("X-Correlation-Id", correlationId);
  scopeHeaders(headers, options.scope);
  if (init.body !== undefined && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  if (unsafe) {
    const csrf = csrfToken();
    if (csrf) headers.set("X-CSRFToken", csrf);
    headers.set("Idempotency-Key", options.idempotencyKey ?? newRequestId());
  }
  if (options.etag) headers.set("If-Match", options.etag);
  const timeout = AbortSignal.timeout(options.timeoutMs ?? 15000);
  const signal = init.signal
    ? AbortSignal.any([init.signal, timeout])
    : timeout;

  let response: Response;
  try {
    response = await fetch(`${apiConfig.baseUrl}${path}`, {
      ...init,
      headers,
      credentials: "include",
      signal,
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && timeout.aborted;
    throw new ApiError({
      status: 0,
      code: timedOut ? "TIMEOUT" : "NETWORK_ERROR",
      title: timedOut ? "Request timed out" : "Network request failed",
      correlationId,
    });
  }

  const body = parseBody(
    await response.text(),
    response.headers.get("Content-Type"),
  );
  if (!response.ok) {
    const problem =
      typeof body === "object" && body !== null
        ? (body as Partial<ApiProblem>)
        : {};
    throw new ApiError({
      ...problem,
      title: problem.title ?? response.statusText,
      status: response.status,
      correlationId:
        response.headers.get("X-Correlation-Id") ??
        problem.correlationId ??
        correlationId,
    });
  }
  return { data: body as T, etag: response.headers.get("ETag") };
}
