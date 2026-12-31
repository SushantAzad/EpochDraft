# Performance notes

The current production bundle is a single Vite client bundle. The latest local build reported approximately 480 kB JavaScript and 24.6 kB CSS before gzip; the JavaScript gzip size was approximately 146 kB. Monaco, Recharts, JSZip, and the patched Zod 4 runtime contribute most of the client weight and are loaded as part of the current application bundle.

The main interaction path is local CSV parsing and synchronous configuration updates. The app caps imported files at 10 MB and 50,000 rows. Large dataset profiling is still browser work and should be profiled with a representative 50,000-row fixture before public launch.

No network performance or Lighthouse score is claimed because no hosted deployment was created. Cloudflare Pages deployment remains a static-build step pending approval.
