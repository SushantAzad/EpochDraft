import type { ColumnProfile, DatasetProfile, ProjectConfig } from '../../types';

export const PIPELINE_STAGES = ['workspace', 'explorer', 'cleaning', 'features', 'preprocessing', 'model', 'hyperparameters', 'code', 'export'] as const;
export type PipelineStage = typeof PIPELINE_STAGES[number];

export type DatasetRole = 'primary' | 'training' | 'validation' | 'test' | 'prediction' | 'reference' | 'auxiliary' | 'submission';

export interface WorkspaceDataset {
  id: string;
  displayName: string;
  originalFileName: string;
  delimiter: string;
  headers: string[];
  rows: Record<string, string>[];
  profile: DatasetProfile;
  role: DatasetRole;
  targetColumn: string | null;
  parentDatasetIds: string[];
  revision: number;
  isSynthetic: boolean;
}

export type OperationScope = 'data_preparation' | 'ml_pipeline';
export type TransformationKind = 'cleaning' | 'feature' | 'combination';

export interface OperationRecord {
  id: string;
  type: string;
  kind: TransformationKind;
  inputDatasetId: string;
  outputDatasetId: string;
  parameters: Record<string, unknown>;
  enabled: boolean;
  scope: OperationScope;
  description: string;
  createdAt: string;
  affectedRows?: number;
  affectedColumns?: string[];
  code?: string;
}

export interface StageArtifact {
  id: string;
  stage: PipelineStage;
  name: string;
  description: string;
  fileName: string;
  mimeType: string;
  contents: string;
  available: boolean;
}

export interface WorkspaceManifest {
  schemaVersion: 2;
  workspaceId: string;
  workspaceName: string;
  createdAt: string;
  updatedAt: string;
  currentStage: PipelineStage;
  datasets: Array<{
    id: string;
    displayName: string;
    originalFileName: string;
    role: DatasetRole;
    expectedRelativePath: string;
    headers: string[];
    columnKinds: Record<string, ColumnProfile['kind']>;
    required: boolean;
    isSynthetic: boolean;
  }>;
  operations: OperationRecord[];
  config: ProjectConfig;
}

export interface OperationImpact {
  rowsBefore: number;
  rowsAfter: number;
  columnsBefore: number;
  columnsAfter: number;
  rowsAffected: number;
  columnsAffected: string[];
  missingBefore: number;
  missingAfter: number;
  details: string;
}

export interface OperationResult {
  headers: string[];
  rows: Record<string, string>[];
  impact: OperationImpact;
  python: string;
}

export interface StatisticalColumnReport {
  name: string;
  kind: ColumnProfile['kind'];
  count: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  mode: string | null;
  numerical?: {
    mean: number;
    median: number;
    minimum: number;
    maximum: number;
    range: number;
    variance: number;
    standardDeviation: number;
    firstQuartile: number;
    thirdQuartile: number;
    interquartileRange: number;
    skewness: number | null;
    outlierCount: number;
  };
  categories?: Array<{ value: string; count: number; percentage: number }>;
}

export interface StatisticalReport {
  reportVersion: 1;
  generatedAt: string;
  dataset: {
    id?: string;
    filename: string;
    rows: number;
    columns: number;
    missingCells: number;
    duplicateRows: number;
    approximateMemoryBytes: number;
  };
  columns: StatisticalColumnReport[];
  correlations: Array<{ left: string; right: string; coefficient: number }>;
}
