import Papa from 'papaparse';
import type { OperationRecord, StatisticalReport, WorkspaceDataset } from './types';

export function rowsToCsv(headers: string[], rows: Record<string, string>[]) {
  return Papa.unparse(rows.map((row) => Object.fromEntries(headers.map((header) => [header, row[header] ?? '']))), { columns: headers });
}

export function profileDatasetPython(dataset: WorkspaceDataset) {
  return `"""EpochDraft dataset profile for ${dataset.originalFileName}."""
import json
from pathlib import Path

import pandas as pd

df = pd.read_csv(Path(${JSON.stringify(dataset.originalFileName)}))
report = {
    "filename": ${JSON.stringify(dataset.originalFileName)},
    "rows": int(len(df)),
    "columns": int(len(df.columns)),
    "missing_cells": int(df.isna().sum().sum()),
    "duplicate_rows": int(df.duplicated().sum()),
    "columns_by_dtype": {str(key): int(value) for key, value in df.dtypes.astype(str).value_counts().items()},
}
Path("dataset_profile.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
`;
}

export function cleaningReport(dataset: WorkspaceDataset, operations: OperationRecord[]): Record<string, unknown> {
  return {
    reportVersion: 1,
    generatedAt: new Date().toISOString(),
    dataset: { filename: dataset.originalFileName, rows: dataset.rows.length, columns: dataset.headers.length },
    operations: operations.filter((operation) => operation.kind === 'cleaning').map((operation) => ({ id: operation.id, type: operation.type, description: operation.description, parameters: operation.parameters, rowsAffected: operation.affectedRows ?? 0, columnsAffected: operation.affectedColumns ?? [] })),
  };
}

export function featureReport(dataset: WorkspaceDataset, operations: OperationRecord[]): Record<string, unknown> {
  return {
    reportVersion: 1,
    generatedAt: new Date().toISOString(),
    dataset: { filename: dataset.originalFileName, rows: dataset.rows.length, columns: dataset.headers.length },
    features: operations.filter((operation) => operation.kind === 'feature').map((operation) => ({ id: operation.id, type: operation.type, description: operation.description, parameters: operation.parameters, columnsAffected: operation.affectedColumns ?? [] })),
  };
}

export function operationPipelineCode(operations: OperationRecord[], header = '"""EpochDraft transformation pipeline."""') {
  const lines = operations.filter((operation) => operation.enabled && operation.code).map((operation) => `# ${operation.description}\n${operation.code}`);
  return `${header}\nimport numpy as np\nimport pandas as pd\n\n\ndef apply_pipeline(df: pd.DataFrame) -> pd.DataFrame:\n    df = df.copy()\n${lines.length ? lines.map((line) => line.split('\n').map((part) => `    ${part}`).join('\n')).join('\n') : '    return df'}\n    return df\n`;
}

export function preprocessingStageCode() {
  return `"""Standalone preprocessing contract. Configure values in the generated config.json."""
from pathlib import Path
import json

with Path("config.json").open(encoding="utf-8") as config_file:
    config = json.load(config_file)

print("Preprocessing configuration loaded for", config["project"]["name"])
print("Fit data-dependent transformations on the training partition only.")
`;
}

export function statisticalJson(report: StatisticalReport) { return JSON.stringify(report, null, 2); }
