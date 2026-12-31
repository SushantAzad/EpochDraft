import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCsvText, withTargetDistribution } from '../src/core/dataset/csv';
import { SAMPLE_DATASET } from '../src/core/dataset/sample';
import { defaultProjectConfig } from '../src/core/configuration/schema';
import { generatePythonProject } from '../src/core/codegen/python';

const parsed = parseCsvText(SAMPLE_DATASET, 'customer_churn_sample.csv');
const profile = withTargetDistribution(parsed.profile, parsed.rows, 'churn');
const MULTICLASS_DATASET = [
  'feature,segment,label',
  ...Array.from({ length: 30 }, (_, index) => `${index + 1},segment_${index % 3},class_${index % 3}`),
].join('\n');
const multiclassParsed = parseCsvText(MULTICLASS_DATASET, 'multiclass_sample.csv');
const multiclassProfile = withTargetDistribution(multiclassParsed.profile, multiclassParsed.rows, 'label');
const baseConfig = {
  ...defaultProjectConfig,
  project: { ...defaultProjectConfig.project, name: 'EpochDraft generated smoke' },
  dataset: { ...defaultProjectConfig.dataset, fileName: 'customer_churn_sample.csv', headers: parsed.headers, targetColumn: 'churn' },
  model: { ...defaultProjectConfig.model, hiddenLayers: [8], dropout: 0, batchNorm: false },
  training: { ...defaultProjectConfig.training, epochs: 1, batchSize: 4, earlyStopping: false },
};

function run(python: string, args: string[], cwd: string) {
  return execFileSync(python, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 600_000 });
}

function writeProject(directory: string, files: Record<string, string>) {
  for (const [relativePath, contents] of Object.entries(files)) {
    const absolutePath = join(directory, relativePath);
    mkdirSync(join(absolutePath, '..'), { recursive: true });
    writeFileSync(absolutePath, contents, 'utf8');
  }
  writeFileSync(join(directory, 'customer_churn_sample.csv'), SAMPLE_DATASET, 'utf8');
  writeFileSync(join(directory, 'prediction_input.csv'), [
    'customer_id,tenure_months,monthly_charges,contract,support_tickets,paperless_billing',
    'new-1,18,79.5,Enterprise,2,true',
  ].join('\n'), 'utf8');
}

describe('generated Python project', () => {
  it('executes the optimizer and scheduler matrix in an isolated environment', () => {
    const root = mkdtempSync(join(tmpdir(), 'epochdraft-python-'));
    try {
      const python = process.env.EPOCHDRAFT_PYTHON ?? 'python';
      run(python, ['-m', 'venv', join(root, '.venv')], root);
      const venvPython = join(root, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
      const firstProject = generatePythonProject(baseConfig, profile);
      writeProject(root, firstProject.files);
      run(venvPython, ['-m', 'pip', 'install', '--disable-pip-version-check', '-r', 'requirements.txt'], root);

      const optimizers = ['adam', 'adamw', 'sgd', 'rmsprop'] as const;
      const schedulers = ['none', 'step_lr', 'cosine_annealing', 'reduce_on_plateau'] as const;
      for (const optimizer of optimizers) {
        for (const scheduler of schedulers) {
          process.stdout.write(`Python smoke: ${optimizer}/${scheduler}\n`);
          const config = {
            ...baseConfig,
            optimizer: { ...baseConfig.optimizer, name: optimizer },
            scheduler: { ...baseConfig.scheduler, name: scheduler },
          };
          const project = generatePythonProject(config, profile);
          writeProject(root, project.files);
          run(venvPython, ['-m', 'py_compile', 'train.py', 'evaluate.py', 'predict.py', 'src/preprocessing.py', 'src/model.py', 'src/training.py'], root);
          run(venvPython, ['train.py', '--data', 'customer_churn_sample.csv', '--device', 'cpu'], root);
          run(venvPython, ['evaluate.py', '--data', 'customer_churn_sample.csv'], root);
          run(venvPython, ['predict.py', '--data', 'prediction_input.csv'], root);
          const metrics = JSON.parse(readFileSync(join(root, 'artifacts', 'metrics.json'), 'utf8')) as { accuracy: number };
          expect(Number.isFinite(metrics.accuracy)).toBe(true);
          expect(readFileSync(join(root, 'predictions.csv'), 'utf8')).toContain('prediction');
        }
      }

      const modelFamilies = ['logistic_regression', 'random_forest'] as const;
      for (const model of modelFamilies) {
        process.stdout.write(`Python smoke: model/${model}\n`);
        const config = { ...baseConfig, model: { ...baseConfig.model, id: model } };
        writeProject(root, generatePythonProject(config, profile).files);
        run(venvPython, ['-m', 'py_compile', 'train.py', 'evaluate.py', 'predict.py', 'src/preprocessing.py', 'src/model.py', 'src/training.py'], root);
        run(venvPython, ['train.py', '--data', 'customer_churn_sample.csv'], root);
        run(venvPython, ['evaluate.py', '--data', 'customer_churn_sample.csv'], root);
        run(venvPython, ['predict.py', '--data', 'prediction_input.csv'], root);
        const metrics = JSON.parse(readFileSync(join(root, 'artifacts', 'metrics.json'), 'utf8')) as { accuracy: number };
        expect(Number.isFinite(metrics.accuracy)).toBe(true);
        expect(readFileSync(join(root, 'predictions.csv'), 'utf8')).toContain('prediction');
      }

      const multiclassConfig = {
        ...baseConfig,
        dataset: { ...baseConfig.dataset, fileName: 'multiclass_sample.csv', headers: multiclassParsed.headers, targetColumn: 'label', task: 'multiclass_classification' as const },
      };
      process.stdout.write('Python smoke: multiclass/adamw/none\n');
      writeProject(root, generatePythonProject(multiclassConfig, multiclassProfile).files);
      writeFileSync(join(root, 'multiclass_sample.csv'), MULTICLASS_DATASET, 'utf8');
      writeFileSync(join(root, 'prediction_input.csv'), 'feature,segment\n31,segment_unseen\n', 'utf8');
      run(venvPython, ['-m', 'py_compile', 'train.py', 'evaluate.py', 'predict.py', 'src/preprocessing.py', 'src/model.py', 'src/training.py'], root);
      run(venvPython, ['train.py', '--data', 'multiclass_sample.csv', '--device', 'cpu'], root);
      run(venvPython, ['evaluate.py', '--data', 'multiclass_sample.csv'], root);
      run(venvPython, ['predict.py', '--data', 'prediction_input.csv'], root);
      const multiclassMetrics = JSON.parse(readFileSync(join(root, 'artifacts', 'metrics.json'), 'utf8')) as { confusion_matrix: number[][] };
      expect(multiclassMetrics.confusion_matrix).toHaveLength(3);
      expect(readFileSync(join(root, 'predictions.csv'), 'utf8')).toContain('prediction');
    } finally {
      try {
        rmSync(root, { recursive: true, force: true });
      } catch (error) {
        console.warn(`Temporary Python smoke directory could not be removed on this Windows host: ${String(error)}`);
      }
    }
  }, 1_800_000);
});
