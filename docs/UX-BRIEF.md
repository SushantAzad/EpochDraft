# EpochDraft UX brief

## Job and audience

An ML engineer or data scientist has a tabular CSV and needs to create a reproducible baseline quickly. They want to understand the data shape, make leakage-safe transformations explicit, configure a compact model, inspect the generated code, and leave with a local project they can run.

## Outcome and proof

Success is a profiled dataset with a confirmed target, valid split, explicit model settings, generated source, and a ZIP that can be run locally. The sample dataset is synthetic and imported rows never leave the browser.

## Selected direction

The visual direction is an original scientific-computing instrument panel: a mineral canvas, dense but calm evidence table, precise rules, semantic teal/orange signals, and a three-zone layout. The focal moment is selecting a run and seeing its history, metrics, and artifact details update together. The implementation consequence is a static app with a real local state model rather than a series of decorative dashboard cards.

## Scope and boundaries

- Desktop-first responsive single-page workspace.
- Functional local interactions: CSV loading, profiling, target selection, exclusion, preprocessing, split validation, model controls, generated code browsing, config import, theme switching, and ZIP export.
- No backend, auth, persistence, remote telemetry, or invented benchmark claims.
- No generic hero section, gradient decoration, excessive card grids, or glassmorphism.

## States and ranges

- Empty state: no dataset loaded, with a bundled synthetic fixture.
- Loaded state: schema metrics, class distribution, warnings, and target selection.
- Blocked state: invalid split percentages or rejected CSVs explain why generation cannot proceed.
- Generated state: a read-only Monaco code surface backed by the same in-memory config used for export.
- Narrow view: compact rail, horizontally scrollable file list, stacked build panels.

## Interaction and layout

- Left rail holds workflow navigation, project identity, and local-only status.
- Main column holds the active step; right panels provide warnings, flow context, architecture, and handoff context.
- Controls are explicit and local; generated code is read-only and comes from deterministic templates.
- Inputs are keyboard-operable with visible focus and semantic labels.

## Constraints and open decisions

React/TypeScript/Vite is the implementation stack for Cloudflare Pages. The app intentionally has no persistence layer or server-backed ingestion; future model registries and supported task types remain open decisions.
