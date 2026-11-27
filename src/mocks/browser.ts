import { setupWorker } from "msw/browser";
import { apiConfig } from "@/lib/api/client";
import { createHandlers } from "@/mocks/handlers";
import { mockServices } from "@/services/adapters/mock";

/**
 * Starts the MSW service worker for `msw` data mode. Service workers need a
 * secure context, so this mode works on localhost or HTTPS, not plain-HTTP LAN.
 */
export async function startMockApi() {
  const worker = setupWorker(
    ...createHandlers(mockServices, apiConfig.baseUrl),
  );
  await worker.start({
    quiet: true,
    serviceWorker: { url: "/mockServiceWorker.js" },
    onUnhandledRequest(request, print) {
      if (new URL(request.url).pathname.startsWith(apiConfig.baseUrl))
        print.error();
    },
  });
}
