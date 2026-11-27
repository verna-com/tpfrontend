# API contract

- **`openapi.yaml`** is generated (`npm run openapi`) from the endpoint table in `src/services/api/resources.ts` and the TypeScript types in `src/types`. It lists every endpoint the frontend calls, and `msw` data mode serves all of them. Do not edit it by hand; CI fails if it is out of date.
- **`planned.openapi.yaml`** is the earlier hand-written design for endpoints the UI does not call yet: `/meta`, `/me`, document posting, approval decisions and jobs.
- **`schema.sql`** and **`fixtures/`** are early backend notes.

Conventions (`docs/API-CONVENTIONS.md`): REST over JSON with camelCase, opaque IDs, RFC 9457 errors, `Idempotency-Key` on writes and `X-Scope-*` headers for the selected company, branch and division. The server derives permissions from the session. See `docs/DATA-LAYER.md` for how the frontend uses this contract.
