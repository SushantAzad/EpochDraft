# Technical audit

## Current architecture

- Static React/TypeScript/Vite client; no API, server, database, auth, telemetry, or paid service.
- Zustand holds only the current in-memory workspace state.
- Papa Parse profiles local CSV text; Zod validates imported/exported configuration.
- Monaco is read-only in Code Preview; JSZip packages generated files in the browser.
- Cloudflare Pages serves the Vite `dist/` output.

## Release review

| Area | Status | Notes |
| --- | --- | --- |
| Build | PASS | Vite production build succeeds locally |
| Static hosting | PASS | Relative Vite base, no server routes, `public/_headers` present |
| Secrets | PASS | No secrets or credentials in source/config |
| External calls | PASS | No runtime network/API calls; local CSV stays in memory |
| Dependency audit | PASS / WARNING | `npm audit --omit=dev` reports 0 vulnerabilities after patching Zod and overriding Monaco’s DOMPurify to 3.5.3; `npm audit` still reports development-tool advisories requiring breaking upgrades |
| Python runtime | PASS | `npm run verify:python` passed the 16 optimizer × scheduler matrix plus the multiclass smoke case in an isolated environment |
| Cloudflare preview | NOT EXECUTED | Requires user approval; no deployment was attempted |

The repository is still on `feature/production-hardening`. No commit, push, or deployment was made.
