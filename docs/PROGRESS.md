# Development progress

## Milestone 0 — product and interaction contract

Status: complete

- Confirmed the product name as EpochDraft and removed any dependency on the legacy identity.
- Added persistent project instructions in `AGENTS.md`.
- Captured inferred product truth in `PRODUCT.md`.
- Established the operate-mode UX brief and visual system in `DESIGN.md`.

Verification:

- Repository inspected; no pre-existing app or build configuration was present.
- Impeccable launcher was unavailable from the provided workspace path, so the skill references were read directly and the fallback workflow is recorded.

## Milestone 1 — local CSV profiling and workspace shell

Status: complete

- Replaced the earlier experiment-shell prototype with the EpochDraft React/TypeScript/Vite workflow.
- Added local CSV parsing with size, row, column, cell, malformed, and duplicate-header checks.
- Added real schema inference, missing/duplicate/identifier/high-cardinality warnings, target selection, class distribution, and column exclusion.
- Added bundled customer churn sample data with explicit synthetic labeling.
- Added preprocessing controls, split validation, leakage-safe copy, and deterministic recommendations.
- Added dark/light theme switching, responsive layout, reduced-motion support, semantic labels, and visible focus styling.

## Milestone 2 — MLP model studio, production hardening, and verification

Status: in progress; frontend stabilization is complete, release gates are being recorded

- Added a versioned Zod configuration schema and Zustand in-memory state model.
- Added a PyTorch MLP registry with configurable hidden layers, activation, dropout, batch normalization, optimizer, scheduler, training, and device settings.
- Added a deterministic Python project generator with source files, requirements, config, notebook, and generated test.
- Added real held-out evaluation generation: training persists transformed test arrays and `evaluate.py` computes accuracy, macro precision/recall/F1, confusion matrix, and binary ROC AUC when supported.
- Added read-only Monaco code preview, JSON config import, individual file downloads, and JSZip export.
- Reproduced and fixed the optimizer/training settings overlap in the actual production preview using shared form-field primitives, responsive auto-fit grids, and explicit dynamic-section spacing.
- Corrected optimizer-specific UI controls, including RMSprop Alpha/Momentum/Epsilon and Adam/AdamW Beta 1/Beta 2.
- Hardened generated Python preprocessing, training, evaluation, and inference for small datasets, duplicate handling, type overrides, BatchNorm singleton batches, numeric constant imputation, and binary probability thresholds.
- Added isolated Python verification, Playwright layout regression coverage, and GitHub Actions CI.

Verification:

- `npm run lint` passes.
- `npm test -- --run` passes: 1 file, 6 tests.
- `npm run build` passes with Vite production output.
- `npm audit --omit=dev` reports 0 production vulnerabilities after the Zod upgrade and DOMPurify override.
- `npm run verify:python` is BLOCKED in this managed Windows environment: one escalated binary run reached its assertions but failed cleanup, and later multiclass-inclusive reruns did not produce a clean exit.
- `npm run test:e2e` is BLOCKED in the managed runner after Chromium installation because the Playwright process hangs before reporting a result; manual Chrome verification passed.
- Chrome production-preview inspection after a fresh bundle reload verified separated RMSprop and StepLR controls at the actual rendered viewport.
- Chrome inspection via host-level Vite preview verified Dataset, Preprocessing, Model Studio, Code Preview, Export, dark mode, and ZIP export interaction.
- Manual Impeccable fallback review completed because the skill launcher was unavailable: critique checked hierarchy and empty/loaded states; audit checked labels, focus, contrast, responsive rules, local-only copy, and reduced motion; polish tightened tokens, panel density, and responsive behavior.

Known limits:

- The bundled sample is intentionally tiny and synthetic; it is not a model-quality benchmark.
- The first implemented registry model is tabular PyTorch MLP only.
- The app keeps the current dataset in memory and does not persist it across reloads.
- Cloudflare Pages preview/deployment has not been run because deployment requires explicit user approval.
- The application is not release-signed-off while the Python runtime and automated browser gates remain blocked.
