# EpochDraft architecture

EpochDraft is a client-only React application. The browser owns the current dataset rows, profile, configuration, generated files, and export actions. Nothing is sent to a service.

## Runtime flow

```text
CSV File / bundled sample
          |
          v
   Papa Parse + profileRows
          |
          v
 DatasetState  <---->  ProjectConfig (Zod schema)
          |                    |
          |                    +--> recommendations/rules.ts
          |                    +--> model-registry/mlp.ts
          |                    +--> codegen/python.ts
          |                                      |
          v                                      v
 Dataset / Preprocess / Model / Code / Export screens
                                              |
                                              v
                                  JSZip + browser download
```

## Boundaries

- `src/core/dataset`: parsing, limits, type inference, summaries, and target distributions.
- `src/core/configuration`: the serializable configuration contract and validation.
- `src/core/recommendations`: deterministic, explainable heuristics; these are not model performance claims.
- `src/core/model-registry`: model labels, activation mappings, and parameter estimates.
- `src/core/codegen`: deterministic Python templates. Generated code is intentionally readable and does not use an LLM.
- `src/core/export`: ZIP and individual file downloads.
- `src/store`: ephemeral Zustand state. Raw rows are not persisted.
- `src/components`: step screens, layout shell, and reusable controls.

## Privacy boundary

The CSV text is read with the browser File API and held in memory for profiling. The export contains configuration and generated source, not the original CSV rows. A future persistence or upload feature would require an explicit product decision and a new privacy review.

## Static deployment

Vite produces a self-contained `dist/` directory. Cloudflare Pages serves that directory as static assets; no runtime function or server process is required.
