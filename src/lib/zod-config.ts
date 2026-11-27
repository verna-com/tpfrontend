import { config } from "zod/v4/core";

// The CSP forbids eval. Without this, zod probes for it with `Function("")`
// and the browser reports a CSP violation. Every module that defines schemas
// imports this file; `import { z } from "zod"` itself stays direct so the
// bundler can drop the parts of zod a page never uses.
config({ jitless: true });
