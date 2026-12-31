# EpochDraft configuration

The exported `config.json` is the portable contract between the browser UI and the generated Python project. It is validated with Zod before import.

## Top-level fields

| Field | Purpose |
| --- | --- |
| `schemaVersion` | Versioned compatibility marker; currently `1`. |
| `project` | Human-readable name and description. |
| `dataset` | File name, headers, target, exclusions, task, and optional type overrides. |
| `preprocessing` | Imputation, scaling, unknown-category handling, and duplicate-row policy. |
| `split` | Train/validation/test percentages, seed, and stratification. |
| `model` | MLP hidden layer sizes, activation, dropout, and batch normalization. |
| `optimizer` | Optimizer-specific hyperparameters and weight decay. |
| `scheduler` | Learning-rate schedule parameters. |
| `training` | Epochs, batch size, early stopping, clipping, and device preference. |

## Import behavior

Import replaces only the in-memory configuration after the complete object passes schema validation. It does not load a dataset, infer missing headers, or make a network request. If the config points to a file that is not present locally, the generated project will require the user to place that file beside `train.py`.

## Split invariant

The UI blocks the next step unless `train + validation + test = 100`. The schema validates each percentage range; the cross-field total is checked in the preprocessing screen and recommendations layer.
