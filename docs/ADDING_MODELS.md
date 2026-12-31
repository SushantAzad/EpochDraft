# Adding a model registry entry

The first registry entry is the tabular PyTorch MLP. New models should keep the same principles: explicit configuration, deterministic source templates, honest capability boundaries, and no fake preview state.

## Recommended sequence

1. Add a model-specific configuration schema in `src/core/configuration/schema.ts` or a discriminated model union.
2. Add labels and safe code mappings in `src/core/model-registry/<model>.ts`.
3. Add controls to `ModelStudioStep` only for settings the generator supports.
4. Add deterministic templates to `src/core/codegen/python.ts`, or split the templates into a model-specific generator once the file becomes difficult to scan.
5. Add recommendations for invalid or risky combinations.
6. Add tests for schema validation, parameter estimates, generated imports, and representative source snippets.
7. Add the model to this document and the export README template.

## Guardrails

- Do not expose a selector for a model whose generated project cannot run.
- Do not display estimated metrics as if they came from the uploaded dataset.
- Keep allowlists for activation, optimizer, scheduler, and device strings; never interpolate arbitrary executable code from CSV values.
- Preserve training-only fitting for any data-dependent preprocessing.
- Update `docs/PROGRESS.md` with the verification evidence for the new entry.
