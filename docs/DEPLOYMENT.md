# Cloudflare Pages deployment

EpochDraft is deployable as a static Vite site without a backend.

## Build settings

Use these Cloudflare Pages settings:

- Framework preset: `Vite`
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: repository root
- Node version: `20` or newer

No secrets or paid services are required. The generated Python projects are downloaded by the browser and are not executed by Cloudflare Pages.

## Local verification

```bash
npm install
npm run lint
npm run typecheck
npm test -- --run
npm run build
npm run preview
```

The preview command serves the production build locally. The app does not depend on a server-side route, API endpoint, or database.

Before a production release, also run `npm run test:e2e` and `npm run verify:python`. The generated Python smoke test needs a Python 3.11-compatible interpreter and network access to install its declared dependencies. CI runs both the frontend and generated-project gates. No Pages preview or deployment is performed by this repository workflow without explicit approval.

## Headers

`public/_headers` contains conservative static response headers for Pages. Review them if a future deployment adds external fonts, analytics, or embedded workers.
