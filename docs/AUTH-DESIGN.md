# Authentication design

Recommend a Next.js backend-for-frontend: API tokens stay server-side in Secure, HttpOnly, SameSite cookies with CSRF protection. Direct short-lived access tokens with refresh via HttpOnly cookie are supported as a contract alternative. The frontend must consume `/v1/me` grants only for UI shaping; the server enforces every permission and scope. Demo sign-in is mock-only; there is no role switching after sign-in.

## Sign-in methods

The login screen is the same for everyone: email + password, and the account's role shapes the workspace after sign-in. In demo modes the screen additionally offers three method tabs — Admin, Manager and Employee — defined in `src/lib/login-methods.ts`:

| Method   | Roles                                         |
| -------- | --------------------------------------------- |
| Admin    | Admin                                         |
| Manager  | Company Manager                               |
| Employee | Salesperson, Cashier, Storekeeper, Accountant |

A method is a UI grouping, not an authentication mechanism. The tabs only prefill the demo account for that method (`admin@tpgroup.in`, `manager@tpgroup.in`, …); the typed email decides the account, matching the real backend flow. Live (http) mode ignores the grouping entirely and sends no method hint to the backend.
