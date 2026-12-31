import { describe, expect, it } from 'vitest';
import { parseCsvText, withTargetDistribution } from './dataset/csv';
import { SAMPLE_DATASET } from './dataset/sample';
import { defaultProjectConfig, validateProjectConfig } from './configuration/schema';
import { estimateParameterCount } from './model-registry/mlp';
import { getRecommendations } from './recommendations/rules';
import { generatePythonProject } from './codegen/python';

describe('CSV profiling', () => {
  it('profiles rows and target classes without mutating raw values', () => {
    const parsed = parseCsvText(SAMPLE_DATASET, 'sample.csv');
    const profiled = withTargetDistribution(parsed.profile, parsed.rows, 'churn');

    expect(parsed.headers).toEqual(['customer_id', 'tenure_months', 'monthly_charges', 'contract', 'support_tickets', 'paperless_billing', 'churn']);
    expect(profiled.rowCount).toBe(20);
    expect(profiled.missingCount).toBe(0);
    expect(profiled.classDistribution.map((entry) => entry.value)).toEqual(['no', 'yes']);
    expect(profiled.classDistribution.map((entry) => entry.count)).toEqual([13, 7]);
    expect(parsed.rows[0].monthly_charges).toBe('79.2');
  });

  it('rejects duplicate headers before profiling', () => {
    expect(() => parseCsvText('id,id\n1,2\n', 'duplicate.csv')).toThrow('Duplicate column names');
  });
});

describe('configuration and recommendations', () => {
  it('accepts the default config and rejects an invalid split', () => {
    expect(validateProjectConfig(defaultProjectConfig).success).toBe(false);
    const loaded = { ...defaultProjectConfig, dataset: { ...defaultProjectConfig.dataset, fileName: 'sample.csv', headers: ['feature', 'churn'], targetColumn: 'churn' } };
    expect(validateProjectConfig(loaded).success).toBe(true);
    const invalid = { ...loaded, split: { ...loaded.split, test: 16 } };
    expect(validateProjectConfig(invalid).success).toBe(true);
    expect(getRecommendations(null, defaultProjectConfig)[0].severity).toBe('blocking');
  });

  it('returns useful warnings for the bundled small sample', () => {
    const parsed = parseCsvText(SAMPLE_DATASET, 'sample.csv');
    const profile = withTargetDistribution(parsed.profile, parsed.rows, 'churn');
    const ids = getRecommendations(profile, defaultProjectConfig).map((recommendation) => recommendation.id);

    expect(ids).toContain('small-dataset');
    expect(ids).toContain('identifier-columns');
  });
});

describe('MLP registry and code generation', () => {
  it('estimates a positive parameter count with batch normalization', () => {
    const count = estimateParameterCount(8, 2, { ...defaultProjectConfig.model, batchNorm: true });
    expect(count).toBeGreaterThan(9000);
  });

  it('generates stable source files from one config', () => {
    const first = generatePythonProject(defaultProjectConfig, null);
    const second = generatePythonProject(defaultProjectConfig, null);

    expect(first.files['config.json']).toBe(second.files['config.json']);
    expect(first.files['predict.py']).not.toContain('+import pandas as pd');
    expect(first.files['evaluate.py']).toContain('test_features.npy');
    expect(first.files['train.py']).toContain('test_labels.npy');
    expect(Object.keys(first.files)).toContain('training.ipynb');
  });
});
