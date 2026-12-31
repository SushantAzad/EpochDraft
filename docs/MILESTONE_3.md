# Milestone 3 — modular machine-learning workspace

Status: in progress; Phase 1 foundation and local data/model stages are implemented, but the full milestone is not release-signed-off.

## Completed in this implementation slice

- Added a version-2 workspace manifest contract with Zod validation and explicit local-dataset re-selection on resume.
- Replaced the single-active-dataset assumption with an in-memory dataset registry supporting multiple CSVs, active switching, display names, roles, immutable source rows, derived revisions, and parent lineage.
- Added operation records, bounded undo/redo history, cleaning revisions, feature revisions, and explicit dataset combination operations.
- Added Data Workspace, Data Explorer, Data Cleaning, Feature Engineering, model-family selection, and independent preprocessing exports to the existing responsive shell.
- Added local statistical JSON and self-contained HTML reports, dataset profiling Python, cleaning CSV/JSON/Python exports, feature CSV/report/Python exports, and workspace JSON export/import.
- Added explicit concatenation and Pandas join generation for active datasets.
- Added model registry entries and generated-project paths for PyTorch MLP, Logistic Regression, and Random Forest. Model-specific dependencies are emitted; non-MLP projects do not require PyTorch.
- Preserved the existing MLP literal serializer, optimizer/scheduler behavior, binary/multiclass behavior, evaluation and prediction paths.

## Verification ledger

| Gate | Status | Evidence |
| --- | --- | --- |
| TypeScript typecheck | PASS | `npm run typecheck` |
| ESLint | PASS | `npm run lint` |
| Unit suite | PASS | `npm test -- --run` — 3 files, 17 tests |
| Production build | PASS | `npm run build`; static Vite output generated, with known non-fatal Zod comment warnings and a chunk-size advisory |
| Generated Python runtime | PASS | `npm run verify:python` — 1 test passed in 1,059.92s; 16 MLP optimizer/scheduler combinations, multiclass MLP, Logistic Regression, and Random Forest completed training, evaluation, and prediction |
| Browser screenshot review | BLOCKED | Managed browser/native preview could not reach the local Vite server (`ERR_CONNECTION_REFUSED`/timeout); no rendered screenshot pass is claimed |
| Impeccable critique/audit/polish commands | BLOCKED | Installed launcher exposes `detect` but not literal `critique`, `audit`, or `polish` commands; `detect 'src'` scanned 37 files and reported only two existing side-tab border findings. Manual source review was recorded instead. |
| Notebook execution | NOT EXECUTED | The current notebook generator still needs the standalone inline execution refactor |
| Browser E2E | NOT EXECUTED | The managed localhost binding prevented a trustworthy browser run |
| Cloudflare Pages preview/deployment | NOT EXECUTED | Explicit approval is required and no deployment was attempted |

## Remaining Milestone 3 work

- Complete standalone notebook generation and execute notebooks with `nbclient` or an equivalent verifier.
- Add the full Data Cleaning operation surface: outlier policies, column reorder, advanced filters, before/after column statistics, spreadsheet-safe CSV mode, and report values for every operation.
- Expand Feature Engineering to the full validated expression tree, dates, aggregations, leakage warnings, and dependency invalidation.
- Add multi-key/different-key join controls, cardinality estimates, risky many-to-many confirmation, and split-role schema validation.
- Finish the unified Export Center with artifact availability checks and selected-artifact ZIPs.
- Resolve the browser runner binding and add the independent workflow E2E scenarios, parity tests, accessibility pass, worker/performance measurements, and CI jobs.
- Add explicit migration handling for importing Milestone 2 configuration into the version-2 workspace contract.

## Impeccable fallback record

The required Impeccable context was loaded and the existing Operate-mode design system was preserved. The launcher reported `Unknown command: "shape"` and exposes `detect` rather than the requested review command names. The source scan completed; full rendered review remains blocked by the local browser connection failure. No visual pass is claimed as complete.
