import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

function apiOrigin() {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? "").origin;
  } catch {
    return ""; // Relative base URL: same origin, already covered by 'self'.
  }
}

// Next.js and next-themes inject inline scripts, so 'unsafe-inline' stays until
// a nonce-based CSP is added through proxy.ts (see docs/FRONTEND-PLAN.md).
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin()}${isDev ? " ws:" : ""}`.trim(),
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  poweredByHeader: false,
  output: "standalone",
  // The default bottom-left spot covers the page rail's Sign out button.
  devIndicators: { position: "bottom-right" },
  // Duplicate placeholder pages merged during the role-based redesign.
  async redirects() {
    return [
      ["/goods-received", "/goods-receipt"],
      ["/audit-log", "/audit"],
      ["/inter-company", "/group/inter-company"],
      ["/companies-branches", "/group/companies"],
      ["/payments-ledger", "/receipts"],
    ].map(([source, destination]) => ({
      source: source!,
      destination: destination!,
      permanent: true,
    }));
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
