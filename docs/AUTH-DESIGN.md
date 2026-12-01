# Authentication design

Recommend a Next.js backend-for-frontend: API tokens stay server-side in Secure, HttpOnly, SameSite cookies with CSRF protection. Direct short-lived access tokens with refresh via HttpOnly cookie are supported as a contract alternative. The frontend must consume `/v1/me` grants only for UI shaping; the server enforces every permission and scope. Demo sign-in is mock-only; there is no role switching after sign-in.

## Sign-in

The login screen is the same for everyone: email + password, and the account's role shapes the workspace after sign-in. There is no role picker or role switcher.

In demo modes the screen pre-fills and advertises one quick entry: **Super admin** (`admin@tpgroup.in`), the top administrator with `["*"]` permissions. The other seeded accounts (`manager@tpgroup.in`, `sales@tpgroup.in`, `store@tpgroup.in`, `cashier@tpgroup.in`, `accounts@tpgroup.in`) remain available by typing their email so restricted-role views can still be demonstrated, but they are not offered as quick logins.

`src/lib/login-methods.ts` groups roles for workspace icons and labels only; it is not an authentication mechanism. The typed email decides the account in both demo and live modes, matching the real backend flow.
