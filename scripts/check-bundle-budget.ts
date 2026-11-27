/**
 * Fails when a route's first-load JavaScript, or any single chunk, grows
 * past the budgets in performance-budgets.json. Reads the route stats that
 * `next build` writes, and measures gzip sizes as a browser downloads them.
 *
 *   npm run build && npm run budget
 */
import { existsSync, readFileSync } from "node:fs";
import { normalize } from "node:path";
import { gzipSync } from "node:zlib";

type RouteStats = { route: string; firstLoadChunkPaths: string[] };
type Budgets = {
  bundle: {
    firstLoadGzipKb: Record<string, number> & { default: number };
    largestChunkGzipKb: number;
  };
};

const statsPath = ".next/diagnostics/route-bundle-stats.json";
if (!existsSync(statsPath)) {
  console.error(`${statsPath} not found. Run \`npm run build\` first.`);
  process.exit(1);
}
const stats = JSON.parse(readFileSync(statsPath, "utf8")) as RouteStats[];
const { bundle } = JSON.parse(
  readFileSync("performance-budgets.json", "utf8"),
) as Budgets;

const gzipKb = new Map<string, number>();
const sizeOf = (chunk: string) => {
  const path = normalize(chunk.replaceAll("\\", "/"));
  if (!gzipKb.has(path))
    gzipKb.set(path, gzipSync(readFileSync(path), { level: 9 }).length / 1024);
  return gzipKb.get(path)!;
};

const routes = stats
  .map(({ route, firstLoadChunkPaths }) => {
    const kb = firstLoadChunkPaths.reduce(
      (sum, chunk) => sum + sizeOf(chunk),
      0,
    );
    const budget =
      bundle.firstLoadGzipKb[route] ?? bundle.firstLoadGzipKb.default;
    return { route, kb, budget };
  })
  .sort((a, b) => b.kb - a.kb);

const over = routes.filter((route) => route.kb > route.budget);
const chunks = [...gzipKb].sort((a, b) => b[1] - a[1]);
const bigChunks = chunks.filter(([, kb]) => kb > bundle.largestChunkGzipKb);
const kb = (value: number) => `${value.toFixed(1)} KB`.padStart(9);

console.log("First-load JS (gzip), largest routes:");
for (const route of routes.slice(0, 10))
  console.log(
    `${kb(route.kb)} of ${kb(route.budget)}  ${route.route}${route.kb > route.budget ? "  OVER" : ""}`,
  );
console.log(
  `${routes.length} routes; smallest ${kb(routes.at(-1)?.kb ?? 0)}; largest chunk ${kb(chunks[0]?.[1] ?? 0)} of ${kb(bundle.largestChunkGzipKb)}`,
);

for (const route of over)
  console.error(
    `Over budget: ${route.route} loads ${kb(route.kb).trim()}, budget ${route.budget} KB`,
  );
for (const [path, size] of bigChunks)
  console.error(
    `Chunk over budget: ${path} is ${kb(size).trim()}, budget ${bundle.largestChunkGzipKb} KB`,
  );
if (over.length || bigChunks.length) {
  console.error(
    "Lazy-load what the first paint does not need (see docs/PERFORMANCE-REPORT.md), or raise the budget in performance-budgets.json with a reason in the PR.",
  );
  process.exit(1);
}
console.log("Bundle budgets met.");
