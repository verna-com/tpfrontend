# Authentication design

Recommend a Next.js backend-for-frontend: API tokens stay server-side in Secure, HttpOnly, SameSite cookies with CSRF protection. Direct short-lived access tokens with refresh via HttpOnly cookie are supported as a contract alternative. The frontend must consume `/v1/me` grants only for UI shaping; the server enforces every permission and scope. Demo sign-in with a picked role is mock-only; there is no role switching after sign-in.
