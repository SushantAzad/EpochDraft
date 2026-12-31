import { z } from 'zod';

const OperationRecordSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  kind: z.enum(['cleaning', 'feature', 'combination']),
  inputDatasetId: z.string().min(1),
  outputDatasetId: z.string().min(1),
  parameters: z.record(z.string(), z.unknown()),
  enabled: z.boolean(),
  scope: z.enum(['data_preparation', 'ml_pipeline']),
  description: z.string(),
  createdAt: z.string(),
  affectedRows: z.number().int().nonnegative().optional(),
  affectedColumns: z.array(z.string()).optional(),
  code: z.string().optional(),
});

export const WorkspaceManifestSchema = z.object({
  schemaVersion: z.literal(2),
  workspaceId: z.string().min(1),
  workspaceName: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  currentStage: z.enum(['workspace', 'explorer', 'cleaning', 'features', 'preprocessing', 'model', 'hyperparameters', 'code', 'export']),
  datasets: z.array(z.object({
    id: z.string().min(1),
    displayName: z.string().min(1),
    originalFileName: z.string().min(1),
    role: z.enum(['primary', 'training', 'validation', 'test', 'prediction', 'reference', 'auxiliary', 'submission']),
    expectedRelativePath: z.string().min(1),
    headers: z.array(z.string()),
    columnKinds: z.record(z.string(), z.enum(['number', 'categorical', 'boolean', 'datetime', 'unknown'])),
    required: z.boolean(),
    isSynthetic: z.boolean(),
  })),
  operations: z.array(OperationRecordSchema),
  config: z.unknown(),
});
