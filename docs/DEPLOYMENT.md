# Deployment

Use local, staging and production environments with validated config and no secrets in `NEXT_PUBLIC_*`. Authenticated API responses must not be edge-cached. Static assets may be immutable. Run health checks, build both mock and HTTP modes, deploy with a canary, monitor, and rollback to the last verified release. India data residency, hosting, RPO/RTO and backup policy require confirmation.

## Demo deployment (Vercel)

A public demo runs at https://hhys-erp.vercel.app, the Vercel project `hhys-erp` (team "thecyperpunk's projects"). It is not the production hosting decision above.

- Demo data mode (`NEXT_PUBLIC_DATA_MODE=mock`, set on the project), Node 22. Anyone with the link can sign in as any demo role; all data is sample data.
- Deployed from a local checkout, not from Git: the repository belongs to the `verna-com` GitHub organisation, which has no Vercel app installed.
- To redeploy: `npx vercel@65.14.0 login` once, then `npx vercel@65.14.0 deploy --prod` from the project folder. `.vercelignore` keeps build output, test reports and local files out of the upload.
