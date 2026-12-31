import type { ProjectConfig } from '../../types';

export const activationLabels = { relu: 'ReLU', gelu: 'GELU', tanh: 'Tanh', leaky_relu: 'LeakyReLU', silu: 'SiLU' } as const;
export const optimizerLabels = { adam: 'Adam', adamw: 'AdamW', sgd: 'SGD', rmsprop: 'RMSprop' } as const;
export const schedulerLabels = { none: 'None', step_lr: 'StepLR', cosine_annealing: 'CosineAnnealingLR', reduce_on_plateau: 'ReduceLROnPlateau' } as const;
export const modelFamilyLabels = { mlp: 'PyTorch MLP', logistic_regression: 'Logistic Regression', random_forest: 'Random Forest' } as const;
export const modelFamilyDescriptions = {
  mlp: 'Flexible neural baseline with explicit layers, activation, dropout and PyTorch optimizers.',
  logistic_regression: 'Interpretable linear classifier with regularization and solver controls.',
  random_forest: 'Tree ensemble that usually does not require numerical scaling.',
} as const;

export function estimateParameterCount(inputFeatures: number, outputClasses: number, config: ProjectConfig['model']): number {
  const layerSizes = [Math.max(0, inputFeatures), ...config.hiddenLayers, Math.max(1, outputClasses)];
  let parameters = 0;
  for (let index = 1; index < layerSizes.length; index += 1) parameters += (layerSizes[index - 1] * layerSizes[index]) + layerSizes[index];
  if (config.batchNorm) parameters += config.hiddenLayers.reduce((sum, size) => sum + (size * 2), 0);
  return parameters;
}

export function activationPython(name: keyof typeof activationLabels) {
  return ({ relu: 'nn.ReLU()', gelu: 'nn.GELU()', tanh: 'nn.Tanh()', leaky_relu: 'nn.LeakyReLU()', silu: 'nn.SiLU()' } as const)[name];
}
