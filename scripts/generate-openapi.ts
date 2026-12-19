/**
 * Generates api-contract/openapi.yaml from the endpoint table in
 * src/services/api/resources.ts and the TypeScript types in src/types.
 *
 *   npm run openapi         write the file
 *   npm run openapi:check   fail if the committed file is out of date (CI)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createGenerator } from "ts-json-schema-generator";
import { stringify } from "yaml";
import {
  actions,
  resources,
  type ActionSpec,
  type ResourceSpec,
} from "../src/services/api/resources.ts";

type Schema = Record<string, unknown>;
const outputPath = "api-contract/openapi.yaml";
const typeFiles =
  "src/types/{accounts,administration,attendance,domain,employee-management,employee-master,inventory,money,organisation-master,product-master,product-tax-master,purchasing,reporting,sales}.ts";

const resourceList = Object.entries(resources).flatMap(([module, members]) =>
  Object.entries(members).map(
    ([member, spec]) => [module, member, spec as ResourceSpec] as const,
  ),
);
const actionList = Object.entries(actions) as Array<[string, ActionSpec]>;

/* ---------- component schemas from TypeScript ---------- */

const generator = createGenerator({
  path: typeFiles,
  tsconfig: "tsconfig.json",
  expose: "export",
  jsDoc: "extended",
  skipTypeCheck: true,
  sortProps: true,
});

const rootTypes = [
  ...new Set([
    ...resourceList.map(([, , spec]) => spec.schema),
    ...actionList.flatMap(([, spec]) =>
      spec.request ? [spec.request, spec.response] : [spec.response],
    ),
  ]),
].sort();

const rawDefinitions: Record<string, Schema> = {};
for (const name of rootTypes) {
  const schema = generator.createSchema(name);
  Object.assign(rawDefinitions, schema.definitions as Record<string, Schema>);
}

/** OpenAPI component names allow only [A-Za-z0-9._-]. */
const componentName = (name: string) => name.replace(/[^A-Za-z0-9._-]+/g, "_");
const schemaRef = (name: string) => ({
  $ref: `#/components/schemas/${componentName(name)}`,
});

function rewriteRefs(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(rewriteRefs);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) =>
      key === "$ref" && typeof inner === "string"
        ? [
            key,
            schemaRef(decodeURIComponent(inner.replace("#/definitions/", "")))
              .$ref,
          ]
        : [key, rewriteRefs(inner)],
    ),
  );
}

const schemas: Record<string, Schema> = Object.fromEntries(
  Object.entries(rawDefinitions)
    .map(([name, schema]) => [
      componentName(name),
      rewriteRefs(schema) as Schema,
    ])
    .sort(([a], [b]) => String(a).localeCompare(String(b))),
);

/** Patch bodies: every property optional (JSON merge patch). */
function patchSchema(name: string): Schema {
  const base = schemas[componentName(name)] ?? {};
  const { required: _required, ...rest } = base;
  void _required;
  return {
    ...rest,
    description: `Partial ${name}; omitted fields are unchanged.`,
  };
}

/** Create bodies: the server assigns `id`; a single natural key is optional. */
function createSchema(name: string, key: readonly string[]): Schema {
  const base = schemas[componentName(name)] ?? {};
  const properties = { ...(base.properties as Record<string, unknown>) };
  if (key.length === 1 && key[0] === "id") delete properties.id;
  const required = ((base.required as string[] | undefined) ?? []).filter(
    (field) => !(key.length === 1 && field === key[0]),
  );
  return { ...base, properties, required };
}

function pageSchema(name: string): Schema {
  return {
    type: "object",
    required: ["rows", "page", "pageSize", "total"],
    properties: {
      rows: { type: "array", items: schemaRef(name) },
      page: { type: "integer", minimum: 1 },
      pageSize: { type: "integer", minimum: 1 },
      total: { type: "integer", minimum: 0 },
    },
  };
}

/* ---------- paths ---------- */

const json = (schema: unknown) => ({ "application/json": { schema } });
const problemResponses = {
  "403": { $ref: "#/components/responses/Problem" },
  "404": { $ref: "#/components/responses/Problem" },
  "422": { $ref: "#/components/responses/Problem" },
};
const scopeParameters = [
  { $ref: "#/components/parameters/ScopeCompany" },
  { $ref: "#/components/parameters/ScopeBranch" },
  { $ref: "#/components/parameters/ScopeDivision" },
  { $ref: "#/components/parameters/CorrelationId" },
];
const listParameters = [
  { $ref: "#/components/parameters/Page" },
  { $ref: "#/components/parameters/PageSize" },
  { $ref: "#/components/parameters/Search" },
  { $ref: "#/components/parameters/Sort" },
  { $ref: "#/components/parameters/Filter" },
];
const idempotency = { $ref: "#/components/parameters/IdempotencyKey" };
const pathParameter = (name: string) => ({
  name,
  in: "path",
  required: true,
  schema: { type: "string" },
});
const tag = (module: string) => module[0]!.toUpperCase() + module.slice(1);

const paths: Record<string, Record<string, unknown>> = {};
const addOperation = (path: string, method: string, operation: unknown) => {
  paths[path] = { ...paths[path], [method]: operation };
};

for (const [module, member, spec] of resourceList) {
  const key = spec.key ?? ["id"];
  const itemPath = `${spec.path}${key.map((name) => `/{${name}}`).join("")}`;
  const itemParameters = key.map(pathParameter);
  const id = `${module}.${member}`;
  const tags = [tag(module)];
  if (spec.ops.includes("list")) {
    if (!schemas[`${componentName(spec.schema)}Page`])
      schemas[`${componentName(spec.schema)}Page`] = pageSchema(spec.schema);
    addOperation(spec.path, "get", {
      operationId: `${id}.list`,
      tags,
      summary: `List ${member}`,
      parameters: [
        ...scopeParameters,
        ...listParameters,
        ...(spec.inventoryQuery
          ? [{ $ref: "#/components/parameters/LocationId" }]
          : []),
      ],
      responses: {
        "200": {
          description: "One page of results",
          content: json({
            $ref: `#/components/schemas/${componentName(spec.schema)}Page`,
          }),
        },
        ...problemResponses,
      },
    });
  }
  if (spec.ops.includes("get"))
    addOperation(itemPath, "get", {
      operationId: `${id}.get`,
      tags,
      summary: `Get one item from ${member}`,
      parameters: [...itemParameters, ...scopeParameters],
      responses: {
        "200": {
          description: "The item",
          content: json(schemaRef(spec.schema)),
        },
        ...problemResponses,
      },
    });
  if (spec.ops.includes("create")) {
    const name = `${componentName(spec.schema)}Create`;
    schemas[name] = createSchema(spec.schema, key);
    addOperation(spec.path, "post", {
      operationId: `${id}.create`,
      tags,
      summary: `Create in ${member}`,
      parameters: [...scopeParameters, idempotency],
      requestBody: {
        required: true,
        content: json({ $ref: `#/components/schemas/${name}` }),
      },
      responses: {
        "201": {
          description: "Created",
          content: json(schemaRef(spec.schema)),
        },
        ...problemResponses,
      },
    });
  }
  if (spec.ops.includes("update")) {
    const name = `${componentName(spec.schema)}Patch`;
    schemas[name] = patchSchema(spec.schema);
    addOperation(itemPath, "patch", {
      operationId: `${id}.update`,
      tags,
      summary: `Update one item in ${member}`,
      parameters: [...itemParameters, ...scopeParameters, idempotency],
      requestBody: {
        required: true,
        content: json({ $ref: `#/components/schemas/${name}` }),
      },
      responses: {
        "200": {
          description: "Updated",
          content: json(schemaRef(spec.schema)),
        },
        ...problemResponses,
      },
    });
  }
  if (spec.ops.includes("delete"))
    addOperation(itemPath, "delete", {
      operationId: `${id}.delete`,
      tags,
      summary: `Delete one item from ${member}`,
      parameters: [...itemParameters, ...scopeParameters, idempotency],
      responses: { "204": { description: "Deleted" }, ...problemResponses },
    });
}

for (const [id, spec] of actionList) {
  const pathParameters = [...spec.path.matchAll(/\{(\w+)\}/g)].map((match) =>
    pathParameter(match[1]!),
  );
  const response = spec.listResponse
    ? {
        type: "object",
        required: ["rows", "total"],
        properties: {
          rows: { type: "array", items: schemaRef(spec.response) },
          total: { type: "integer", minimum: 0 },
        },
      }
    : schemaRef(spec.response);
  addOperation(spec.path, spec.method, {
    operationId: id,
    tags: [tag(id.split(".")[0]!)],
    summary: spec.summary,
    parameters: [
      ...pathParameters,
      ...scopeParameters,
      ...(spec.method === "post" ? [idempotency] : []),
      ...(id === "audit.list"
        ? [{ $ref: "#/components/parameters/Search" }]
        : []),
    ],
    ...(spec.request
      ? {
          requestBody: {
            required: true,
            content: json(schemaRef(spec.request)),
          },
        }
      : {}),
    responses: {
      [String(spec.successStatus ?? (id === "audit.record" ? 201 : 200))]: {
        description: "Success",
        content: json(response),
      },
      ...problemResponses,
    },
  });
}

/* ---------- document ---------- */

const header = (name: string, description: string, required = false) => ({
  name,
  in: "header",
  required,
  description,
  schema: { type: "string" },
});

const document = {
  openapi: "3.1.0",
  info: {
    title: "TP Group ERP API",
    version: "1.0.0",
    description: [
      "Generated from src/services/api/resources.ts and src/types by scripts/generate-openapi.ts. Do not edit by hand.",
      "",
      "Every operation listed here is used by the frontend and served by the backend API.",
      "The server derives permitted companies and branches from the session; the client only sends the selected scope headers.",
      "Errors use RFC 9457 problem+json. Planned endpoints not yet used by the UI are in planned.openapi.yaml.",
    ].join("\n"),
  },
  servers: [
    { url: "/api", description: "Same origin (Next.js backend-for-frontend)" },
  ],
  paths: Object.fromEntries(
    Object.entries(paths).sort(([a], [b]) => a.localeCompare(b)),
  ),
  components: {
    parameters: {
      ScopeCompany: header(
        "X-Scope-Company",
        "Selected company; omitted for the group view",
      ),
      ScopeBranch: header(
        "X-Scope-Branch",
        "Selected branch; omitted for all branches",
      ),
      ScopeDivision: header(
        "X-Scope-Division",
        "Selected division; omitted for all divisions",
      ),
      CorrelationId: header(
        "X-Correlation-Id",
        "Client-generated UUID echoed in errors and logs",
      ),
      IdempotencyKey: header(
        "Idempotency-Key",
        "UUID; retries with the same key must not repeat the write",
        true,
      ),
      Page: {
        name: "page",
        in: "query",
        schema: { type: "integer", minimum: 1, default: 1 },
      },
      PageSize: {
        name: "pageSize",
        in: "query",
        schema: { type: "integer", minimum: 1, maximum: 5000, default: 50 },
      },
      Search: { name: "search", in: "query", schema: { type: "string" } },
      Sort: {
        name: "sort",
        in: "query",
        description: "Field name; prefix with - for descending",
        schema: { type: "string" },
      },
      Filter: {
        name: "filter",
        in: "query",
        description: 'JSON object of field filters, e.g. {"status":"active"}',
        schema: { type: "string" },
      },
      LocationId: {
        name: "locationId",
        in: "query",
        schema: { type: "string" },
      },
    },
    responses: {
      Problem: {
        description: "RFC 9457 problem",
        content: {
          "application/problem+json": {
            schema: { $ref: "#/components/schemas/Problem" },
          },
        },
      },
    },
    schemas: {
      ...Object.fromEntries(
        Object.entries(schemas).sort(([a], [b]) => a.localeCompare(b)),
      ),
      Problem: {
        type: "object",
        required: ["status", "correlationId"],
        properties: {
          type: { type: "string" },
          title: { type: "string" },
          status: { type: "integer" },
          code: { type: "string" },
          detail: { type: "string" },
          correlationId: { type: "string" },
          fieldErrors: {
            type: "object",
            additionalProperties: { type: "string" },
          },
        },
      },
    },
  },
};

const dangling = [
  ...JSON.stringify(document).matchAll(/"#\/components\/(\w+)\/([^"]+)"/g),
].filter(([, kind, name]) => {
  const group = (
    document.components as Record<string, Record<string, unknown>>
  )[kind!];
  return !group || !(name! in group);
});
if (dangling.length) {
  console.error("Unresolved references:", [
    ...new Set(dangling.map(([ref]) => ref)),
  ]);
  process.exit(1);
}

const output = `# Generated by scripts/generate-openapi.ts. Do not edit by hand.\n${stringify(document, { lineWidth: 0 })}`;

if (process.argv.includes("--check")) {
  let current = "";
  try {
    current = readFileSync(outputPath, "utf8");
  } catch {
    // Missing file counts as out of date.
  }
  if (current.replace(/\r\n/g, "\n") !== output) {
    console.error(`${outputPath} is out of date. Run: npm run openapi`);
    process.exit(1);
  }
  console.log(`${outputPath} is up to date.`);
} else {
  writeFileSync(outputPath, output);
  console.log(
    `Wrote ${outputPath}: ${Object.keys(paths).length} paths, ${Object.keys(document.components.schemas).length} schemas.`,
  );
}
