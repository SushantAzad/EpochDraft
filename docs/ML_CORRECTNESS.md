# ML correctness notes

## Leakage boundary

The generated pipeline validates the target before splitting, removes the target and explicitly excluded columns from the feature frame, fits imputation/scaling/one-hot steps on the training partition only, and transforms validation/test rows with that fitted preprocessor. Duplicate removal occurs before splitting when configured.

Feature-type overrides are applied before column selection. Numeric and boolean overrides become numeric values; categorical and unknown overrides remain categorical; datetime overrides become seconds since epoch with invalid values routed through imputation.

## Training and evaluation

The training script uses the configured device, optimizer, scheduler, random seed, early stopping, minimum improvement, and gradient clipping. The best validation-loss checkpoint is restored before test evaluation. Test features and labels are persisted from the untouched transformed test partition, and `evaluate.py` reports accuracy, macro precision/recall/F1, confusion matrix, and binary ROC AUC when both test classes are present.

Binary inference thresholds sigmoid probabilities at 0.5. Multiclass inference uses softmax argmax. Prediction input drops the configured target and excluded columns so a labeled CSV can be used without leaking its target into inference.

BatchNorm is guarded against singleton training batches with an actionable error, and the loader drops only a final singleton batch when a larger safe batch remains. Small or imbalanced datasets automatically fall back from stratification when the requested split cannot represent every class; this avoids a misleading crash while retaining explicit split semantics.

## Known boundaries

- The implemented registry is a tabular PyTorch MLP only.
- The product does not claim a model score before a user runs the generated project.
- The tiny bundled fixture is synthetic and unsuitable for judging model quality.
- Python runtime support is documented as Python 3.11; local verification must use a compatible interpreter.
