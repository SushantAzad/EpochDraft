# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + TypeScript + Vite, with all data processing in the browser and a static `dist/` output for Cloudflare Pages. There is no backend, authentication layer, telemetry, or paid service.

## Users

Primary users are machine-learning engineers and data scientists reviewing training experiments during an active model iteration. They are technically fluent, switching between run tables, metrics, logs, and artifact context while making decisions quickly.

## Product Purpose

EpochDraft is a local-first machine-learning engineering workspace that profiles a CSV, makes preprocessing explicit, configures a reproducible MLP, previews generated Python, and packages the project for local execution. Success means a user can move from raw tabular data to a readable, testable project without uploading the dataset or losing configuration context.

## Positioning

EpochDraft treats a model build as a draft with an evidence trail: the inferred schema, transformation choices, model settings, generated source, and export check stay in one inspectable workspace so the user can review the project before running it.

## Operating Context

Users work at a desk on a desktop browser, often with several experiments in flight. They scan dense tabular data, inspect charts, filter statuses, compare runs, and copy details into tickets or notebooks. This first milestone uses a clearly marked synthetic dataset to make the interaction model testable without inventing production claims.

## Capabilities and Constraints

- Milestone 1: local CSV parsing, schema profiling, target selection, class distribution, limits, warnings, and explicit exclusion controls.
- Milestone 2: preprocessing and split configuration with deterministic recommendations and training-only fit semantics.
- Milestone 3: an implemented PyTorch MLP registry with architecture, optimizer, scheduler, and training controls.
- Milestone 4: deterministic Python project generation with `train.py`, real held-out evaluation, prediction, notebook, tests, and ZIP export.
- All interactions are local to the browser; there is no backend, authentication, persistence, or live telemetry.
- Bundled customer churn data is synthetic and labeled as such; imported CSV content is kept in memory only.
- The app must remain deployable as a static Cloudflare Pages site.
- `EpochDraft` is the only product name.
- Open decision: the eventual data contract and persistence mechanism are not established.

## Brand Commitments

The name EpochDraft is fixed. The voice is calm, precise, and useful to practitioners; it should read like an instrument panel and lab notebook, not marketing copy.

## Evidence on Hand

No production dataset, customer quotes, benchmark claims, or brand assets were provided. The sample experiment rows and charts are illustrative and must not be presented as real performance evidence.

## Product Principles

1. Evidence stays close to the decision.
2. Density should improve scanability, not create noise.
3. Every configuration state should explain what it changes and why it matters.
4. Local-first interactions should be honest about their limits.

## Accessibility & Inclusion

The web surface should target WCAG 2.2 AA patterns: semantic landmarks, keyboard-operable controls, visible focus, sufficient contrast, reduced-motion behavior, responsive layouts, and labels for every control.

## Inferred facts

The repository began without an application codebase. The audience, product purpose, local-only operating model, and MLP-first scope are inferred from the user's master specification and are intentionally kept open to correction.
