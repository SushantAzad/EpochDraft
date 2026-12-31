import { describe, expect, it } from 'vitest';
import { parseCsvText } from './dataset/csv';
import { SAMPLE_DATASET } from './dataset/sample';
import { createStatisticalReport } from './pipeline/analysis';
import { applyCleaningOperation, applyFeatureOperation } from './pipeline/operations';
import { concatenateDatasets, joinDatasets } from './pipeline/combine';
import { createWorkspaceManifest } from './pipeline/workspace';
import { WorkspaceManifestSchema } from './pipeline/schema';
import { defaultProjectConfig } from './configuration/schema';
import type { WorkspaceDataset } from './pipeline/types';

describe('modular workspace pipeline', () => {
  it('calculates a descriptive statistical report without requiring a target', () => {
    const parsed = parseCsvText('value,group\n1,a\n2,a\n3,b\n, b\n', 'explore.csv');
    const report = createStatisticalReport(parsed.headers, parsed.rows, parsed.profile);
    expect(report.dataset.rows).toBe(4);
    expect(report.dataset.missingCells).toBe(1);
    expect(report.columns.find((column) => column.name === 'value')?.numerical?.mean).toBe(2);
    expect(report.columns.find((column) => column.name === 'value')?.numerical?.median).toBe(2);
  });

  it('creates immutable-style cleaning results with measurable impact and Python', () => {
    const headers = ['id', 'age'];
    const rows = [{ id: 'a', age: '' }, { id: 'a', age: '20' }, { id: 'b', age: '40' }];
    const result = applyCleaningOperation(headers, rows, 'remove_duplicates', { columns: ['id'], keep: 'first' });
    expect(result.rows).toHaveLength(2);
    expect(result.impact.rowsAffected).toBe(1);
    expect(result.python).toContain('drop_duplicates');
    const filled = applyCleaningOperation(headers, result.rows, 'fill_missing', { columns: ['age'], strategy: 'mean' });
    expect(filled.rows[0].age).toBe('40');
    expect(filled.impact.missingAfter).toBe(0);
  });

  it('allows only declared feature operations and handles division by zero as missing', () => {
    const result = applyFeatureOperation(['income', 'debt'], [{ income: '100', debt: '0' }, { income: '100', debt: '20' }], 'arithmetic', { name: 'ratio', left: 'debt', right: 'income', operator: 'divide' });
    expect(result.headers).toContain('ratio');
    expect(result.rows[0].ratio).toBe('0');
    expect(result.rows[1].ratio).toBe('0.2');
    expect(result.python).toContain('replace(0, np.nan)');
  });

  it('serializes a workspace manifest without raw rows', () => {
    const parsed = parseCsvText(SAMPLE_DATASET, 'sample.csv');
    const dataset: WorkspaceDataset = { id: 'dataset_1', displayName: 'Sample', originalFileName: 'sample.csv', delimiter: ',', headers: parsed.headers, rows: parsed.rows, profile: parsed.profile, role: 'training', parentDatasetIds: [], revision: 1, isSynthetic: true, targetColumn: 'churn' };
    const manifest = createWorkspaceManifest('Test workspace', 'workspace', [dataset], [], defaultProjectConfig);
    expect(WorkspaceManifestSchema.safeParse(manifest).success).toBe(true);
    expect(JSON.stringify(manifest)).not.toContain('"customer_id":"C001"');
    expect(manifest.datasets[0].role).toBe('training');
  });

  it('combines datasets with explicit concatenation and join semantics', () => {
    const left = { id: 'left', displayName: 'Left', originalFileName: 'left.csv', delimiter: ',', headers: ['id', 'value'], rows: [{ id: 'a', value: '1' }, { id: 'b', value: '2' }], profile: parseCsvText('id,value\na,1\nb,2\n', 'left.csv').profile, role: 'primary' as const, parentDatasetIds: [], revision: 1, isSynthetic: false, targetColumn: null };
    const right = { id: 'right', displayName: 'Right', originalFileName: 'right.csv', delimiter: ',', headers: ['id', 'label'], rows: [{ id: 'a', label: 'x' }, { id: 'c', label: 'z' }], profile: parseCsvText('id,label\na,x\nc,z\n', 'right.csv').profile, role: 'reference' as const, parentDatasetIds: [], revision: 1, isSynthetic: false, targetColumn: null };
    const concatenated = concatenateDatasets([left, right]);
    expect(concatenated.rows).toHaveLength(4);
    expect(concatenated.headers).toContain('_source_dataset');
    const joined = joinDatasets(left, right, ['id'], 'left');
    expect(joined.rows).toHaveLength(2);
    expect(joined.rows[1].label).toBe('');
    expect(joined.python).toContain('.merge');
  });
});
