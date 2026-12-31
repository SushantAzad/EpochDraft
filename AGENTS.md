# EpochDraft project instructions

## Product identity

- The product is officially named **EpochDraft**.
- Never introduce the legacy product name in UI copy, documentation, code comments, or metadata; use **EpochDraft** everywhere.

## Frontend workflow

- Use the Impeccable skill for all frontend work.
- Treat `PRODUCT.md` as product truth and `DESIGN.md` as the durable visual system.
- Update `docs/PROGRESS.md` at the end of each milestone with what changed and what was verified.
- After each major frontend milestone, run the equivalent of Impeccable critique, audit, and polish. If the Impeccable launcher is unavailable, record the fallback evidence and perform the checks manually.

## Engineering constraints

- Keep the app deployable as a static site through Cloudflare Pages.
- Do not add paid services, a backend, or dependencies unless a later product decision requires them.
- Keep functionality real: controls should change the local UI state, never pretend to persist or fetch remote data.
- Synthetic sample data must be labeled as synthetic in the experience and documentation.
- Use semantic HTML, keyboard-visible focus, responsive layouts, and reduced-motion support.
- Do not push changes or deploy without explicit user approval.

## Change discipline

- Work in the repository root; do not create a nested project directory.
- Preserve existing configuration and installed skills.
- Prefer small, reversible changes and verify each milestone before starting the next.
