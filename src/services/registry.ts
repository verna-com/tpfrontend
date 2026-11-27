import { apiConfig } from "@/lib/api/client";
import { httpServices } from "@/services/adapters/http";
import type { Services } from "@/services/ports";

let mockServices: Services | undefined;
const loadMockServices = () =>
  import("@/services/adapters/mock").then(
    (module) => (mockServices = module.mockServices),
  );

/**
 * Stands in for the mock services until their chunk (every seed and engine)
 * has loaded. Every port method returns a promise, so each call simply waits
 * for the load first. Pages that never fetch never download the mock data.
 */
function lazyServices(path: string[] = []): unknown {
  return new Proxy(() => undefined, {
    // `then` must stay undefined, or awaiting a port would call into it.
    get: (_, key) =>
      typeof key === "string" && key !== "then"
        ? lazyServices([...path, key])
        : undefined,
    apply: async (_, __, args: unknown[]) => {
      const root = mockServices ?? (await loadMockServices());
      const owner = path
        .slice(0, -1)
        .reduce<Record<string, unknown>>(
          (node, key) => node[key] as Record<string, unknown>,
          root as unknown as Record<string, unknown>,
        );
      const method = owner[path.at(-1)!] as (...input: unknown[]) => unknown;
      return method.apply(owner, args);
    },
  });
}

/**
 * The one place a data mode is chosen. "mock" calls the in-memory services
 * directly; "msw" and "http" go through the HTTP adapter, answered by the MSW
 * worker or a real backend. UI code reaches data only through hooks that use
 * this object.
 */
export const services: Services =
  apiConfig.mode === "mock" ? (lazyServices() as Services) : httpServices;

/** Resolves once requests can be served (starts the MSW worker in msw mode). */
export async function prepareDataLayer(): Promise<void> {
  if (apiConfig.mode === "mock") {
    await loadMockServices();
    return;
  }
  if (apiConfig.mode !== "msw") return;
  const { startMockApi } = await import("@/mocks/browser");
  await startMockApi();
}
