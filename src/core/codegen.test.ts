import { describe, expect, it } from 'vitest';
import { generatePythonProject } from './codegen/python';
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
});
