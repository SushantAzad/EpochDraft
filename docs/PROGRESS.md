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

## Milestone 2 — MLP model studio and generated project

Status: complete for the first registry model

- Added a versioned Zod configuration schema and Zustand in-memory state model.
- Added a PyTorch MLP registry with configurable hidden layers, activation, dropout, batch normalization, optimizer, scheduler, training, and device settings.
- Added a deterministic Python project generator with source files, requirements, config, notebook, and generated test.
- Added real held-out evaluation generation: training persists transformed test arrays and `evaluate.py` computes accuracy, macro precision/recall/F1, confusion matrix, and binary ROC AUC when supported.
- Added read-only Monaco code preview, JSON config import, individual file downloads, and JSZip export.

Verification:

- `npm run lint` passes.
- `npm test -- --run` passes: 1 file, 6 tests.
- `npm run build` passes with Vite production output.
- Chrome inspection via host-level Vite preview verified Dataset, Preprocessing, Model Studio, Code Preview, Export, dark mode, and ZIP export interaction.
- Manual Impeccable fallback review completed because the skill launcher was unavailable: critique checked hierarchy and empty/loaded states; audit checked labels, focus, contrast, responsive rules, local-only copy, and reduced motion; polish tightened tokens, panel density, and responsive behavior.

Known limits:

- The bundled sample is intentionally tiny and synthetic; training smoke execution is not claimed here.
- The first implemented registry model is tabular PyTorch MLP only.
- The app keeps the current dataset in memory and does not persist it across reloads.
