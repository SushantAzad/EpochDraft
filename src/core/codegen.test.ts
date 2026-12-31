import { describe, expect, it } from 'vitest';
import { generatePythonProject, toPythonLiteral } from './codegen/python';
import { defaultProjectConfig } from './configuration/schema';

describe('Python project generation', () => {
  it('emits every supported optimizer and scheduler branch', () => {
    const optimizers = ['adam', 'adamw', 'sgd', 'rmsprop'] as const;
    const schedulers = ['none', 'step_lr', 'cosine_annealing', 'reduce_on_plateau'] as const;
    for (const optimizer of optimizers) {
      for (const scheduler of schedulers) {
        const project = generatePythonProject({
          ...defaultProjectConfig,
          optimizer: { ...defaultProjectConfig.optimizer, name: optimizer },
          scheduler: { ...defaultProjectConfig.scheduler, name: scheduler },
        }, null);
        expect(project.files['src/training.py']).toContain(optimizer === 'rmsprop' ? 'torch.optim.RMSprop' : optimizer === 'sgd' ? 'torch.optim.SGD' : optimizer === 'adamw' ? 'torch.optim.AdamW' : 'torch.optim.Adam');
        expect(project.files['src/training.py']).toContain(scheduler === 'none' ? 'scheduler = None' : scheduler === 'step_lr' ? 'StepLR' : scheduler === 'cosine_annealing' ? 'CosineAnnealingLR' : 'ReduceLROnPlateau');
      }
    }
  });

  it('keeps preprocessing and inference boundaries explicit', () => {
    const project = generatePythonProject(defaultProjectConfig, null);
    expect(project.files['src/preprocessing.py']).toContain('DUPLICATE_HANDLING');
    expect(project.files['src/preprocessing.py']).toContain('preprocessor.fit_transform(train_df)');
    expect(project.files['src/preprocessing.py']).toContain('_stratify_values');
    expect(project.files['predict.py']).toContain('drop_columns = [config["dataset"]["targetColumn"]');
    expect(project.files['predict.py']).toContain('probabilities >= 0.5');
    expect(project.files['src/training.py']).toContain('Batch normalization requires at least two training rows');
  });

  it('serializes Python primitives and nested values without converting user strings', () => {
    expect(toPythonLiteral(true)).toBe('True');
    expect(toPythonLiteral(false)).toBe('False');
    expect(toPythonLiteral(null)).toBe('None');
    expect(toPythonLiteral({ enabled: true, missing: null, nested: ['true', 'false', 'null'] })).toBe('{"enabled": True, "missing": None, "nested": ["true", "false", "null"]}');
    expect(toPythonLiteral('true false null')).toBe('"true false null"');
    expect(() => toPythonLiteral(Number.NaN)).toThrow('non-finite');
    expect(() => toPythonLiteral(Number.POSITIVE_INFINITY)).toThrow('non-finite');
  });

  it('emits Python booleans for both SGD Nesterov states', () => {
    for (const nesterov of [true, false]) {
      const project = generatePythonProject({
        ...defaultProjectConfig,
        optimizer: { ...defaultProjectConfig.optimizer, name: 'sgd', nesterov },
      }, null);
      const training = project.files['src/training.py'];
      expect(training).toContain(`nesterov=${nesterov ? 'True' : 'False'}`);
      expect(training).not.toMatch(/nesterov=(?:true|false)/);
    }
  });

  it('keeps JSON configuration valid and notebook cells safely serialized', () => {
    const config = {
      ...defaultProjectConfig,
      project: { ...defaultProjectConfig.project, name: 'true false null "quoted" \\ path' },
      preprocessing: { ...defaultProjectConfig.preprocessing, constantValue: 'true false null' },
    };
    const project = generatePythonProject(config, null);
    expect(JSON.parse(project.files['config.json'])).toEqual(config);
    expect(project.files['config.json']).toContain('"nesterov": false');
    expect(project.files['src/preprocessing.py']).toContain('true false null');

    const notebook = JSON.parse(project.files['training.ipynb']) as { cells: Array<{ cell_type: string; source: string[] }> };
    expect(notebook.cells).toHaveLength(4);
    expect(notebook.cells.filter((cell) => cell.cell_type === 'code')).toHaveLength(3);
    expect(notebook.cells.map((cell) => cell.source.join('')).join('')).toContain('python train.py --data customer_churn.csv');
  });

  it('generates model-specific sklearn projects without PyTorch dependencies', () => {
    for (const model of ['logistic_regression', 'random_forest'] as const) {
      const project = generatePythonProject({
        ...defaultProjectConfig,
        model: { ...defaultProjectConfig.model, id: model },
      }, null);
      expect(project.files['requirements.txt']).not.toContain('torch');
      expect(project.files['src/model.py']).toContain(model === 'logistic_regression' ? 'LogisticRegression' : 'RandomForestClassifier');
      expect(project.files['train.py']).toContain('save_training_artifacts');
      expect(project.files['evaluate.py']).toContain('best_model.joblib');
      expect(project.files['predict.py']).toContain('preprocessor.transform');
    }
  });
});
