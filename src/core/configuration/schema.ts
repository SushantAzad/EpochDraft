import { z } from 'zod';
import type { ProjectConfig } from '../../types';

export const ActivationSchema = z.enum(['relu', 'gelu', 'tanh', 'leaky_relu', 'silu']);
export const OptimizerSchema = z.enum(['adam', 'adamw', 'sgd', 'rmsprop']);
export const SchedulerSchema = z.enum(['none', 'step_lr', 'cosine_annealing', 'reduce_on_plateau']);
export const ScalerSchema = z.enum(['standard', 'minmax', 'robust', 'none']);
export const ImputationSchema = z.enum(['mean', 'median', 'most_frequent', 'constant', 'reject']);
export const ModelIdSchema = z.enum(['mlp', 'logistic_regression', 'random_forest']);

export const ProjectConfigSchema = z.object({
  schemaVersion: z.literal(1),
  project: z.object({ name: z.string().min(1).max(120), description: z.string().max(500) }),
  dataset: z.object({
    fileName: z.string().min(1).max(255),
    headers: z.array(z.string().min(1)).max(100),
    targetColumn: z.string().min(1),
    excludedColumns: z.array(z.string()),
    featureTypeOverrides: z.record(z.string(), z.enum(['number', 'categorical', 'boolean', 'datetime', 'unknown'])),
    task: z.enum(['binary_classification', 'multiclass_classification']),
    positiveClass: z.string().nullable(),
  }),
  preprocessing: z.object({
    numericalImputation: ImputationSchema,
    categoricalImputation: ImputationSchema,
    constantValue: z.string(),
    scaler: ScalerSchema,
    oneHotHandleUnknown: z.literal(true),
    duplicateHandling: z.enum(['keep', 'drop_first']),
  }),
  split: z.object({
    train: z.number().min(1).max(98),
    validation: z.number().min(1).max(98),
    test: z.number().min(1).max(98),
    randomSeed: z.number().int().min(0).max(999999),
    stratify: z.boolean(),
  }),
  model: z.object({
    id: ModelIdSchema,
    hiddenLayers: z.array(z.number().int().min(1).max(4096)).min(1).max(10),
    activation: ActivationSchema,
    dropout: z.number().min(0).max(0.8),
    batchNorm: z.boolean(),
    regularizationC: z.number().positive().max(1000).default(1),
    solver: z.enum(['lbfgs', 'liblinear', 'newton-cg', 'newton-cholesky', 'sag', 'saga']).default('lbfgs'),
    maxIterations: z.number().int().min(10).max(100000).default(1000),
    tolerance: z.number().positive().max(1).default(0.0001),
    classWeight: z.enum(['none', 'balanced']).default('none'),
    estimators: z.number().int().min(1).max(5000).default(300),
    maxDepth: z.number().int().min(1).max(1000).nullable().default(null),
    minSamplesSplit: z.number().int().min(2).max(10000).default(2),
    minSamplesLeaf: z.number().int().min(1).max(10000).default(1),
    maxFeatures: z.enum(['sqrt', 'log2', 'none']).default('sqrt'),
    criterion: z.enum(['gini', 'entropy', 'log_loss']).default('gini'),
    bootstrap: z.boolean().default(true),
    nJobs: z.union([z.literal(-1), z.number().int().min(1).max(128)]).default(-1),
    randomState: z.number().int().min(0).max(999999).default(42),
  }),
  optimizer: z.object({
    name: OptimizerSchema,
    learningRate: z.number().positive().max(10),
    beta1: z.number().min(0).max(0.9999),
    beta2: z.number().min(0).max(0.999999),
    epsilon: z.number().positive().max(1),
    momentum: z.number().min(0).max(1),
    alpha: z.number().min(0).max(1),
    weightDecay: z.number().min(0).max(10),
    nesterov: z.boolean(),
  }),
  scheduler: z.object({
    name: SchedulerSchema,
    stepSize: z.number().int().min(1).max(1000),
    gamma: z.number().positive().max(1),
    tMax: z.number().int().min(1).max(10000),
    patience: z.number().int().min(1).max(1000),
    factor: z.number().positive().max(1),
  }),
  training: z.object({
    epochs: z.number().int().min(1).max(10000),
    batchSize: z.number().int().min(1).max(65536),
    earlyStopping: z.boolean(),
    earlyStoppingPatience: z.number().int().min(1).max(1000),
    minimumImprovement: z.number().min(0).max(10),
    gradientClipping: z.boolean(),
    gradientClipValue: z.number().positive().max(1000),
    device: z.enum(['auto', 'cpu', 'cuda']),
  }),
});

export const defaultProjectConfig: ProjectConfig = {
  schemaVersion: 1,
  project: { name: 'EpochDraft project', description: 'A reproducible MLP classification project.' },
  dataset: {
    fileName: 'customer_churn.csv',
    headers: [],
    targetColumn: '',
    excludedColumns: [],
    featureTypeOverrides: {},
    task: 'binary_classification',
    positiveClass: null,
  },
  preprocessing: {
    numericalImputation: 'median',
    categoricalImputation: 'most_frequent',
    constantValue: 'missing',
    scaler: 'standard',
    oneHotHandleUnknown: true,
    duplicateHandling: 'drop_first',
  },
  split: { train: 70, validation: 15, test: 15, randomSeed: 42, stratify: true },
  model: { id: 'mlp', hiddenLayers: [128, 64], activation: 'relu', dropout: 0.1, batchNorm: false, regularizationC: 1, solver: 'lbfgs', maxIterations: 1000, tolerance: 0.0001, classWeight: 'none', estimators: 300, maxDepth: null, minSamplesSplit: 2, minSamplesLeaf: 1, maxFeatures: 'sqrt', criterion: 'gini', bootstrap: true, nJobs: -1, randomState: 42 },
  optimizer: { name: 'adamw', learningRate: 0.001, beta1: 0.9, beta2: 0.999, epsilon: 1e-8, momentum: 0.9, alpha: 0.99, weightDecay: 0.0001, nesterov: false },
  scheduler: { name: 'none', stepSize: 10, gamma: 0.1, tMax: 50, patience: 5, factor: 0.5 },
  training: { epochs: 100, batchSize: 32, earlyStopping: true, earlyStoppingPatience: 12, minimumImprovement: 0.0001, gradientClipping: false, gradientClipValue: 1, device: 'auto' },
};

export function validateProjectConfig(input: unknown) {
  return ProjectConfigSchema.safeParse(input);
}
