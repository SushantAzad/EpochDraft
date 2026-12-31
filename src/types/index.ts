import type { z } from 'zod';
import type { ProjectConfigSchema } from '../core/configuration/schema';

export type ColumnKind = 'number' | 'categorical' | 'boolean' | 'datetime' | 'unknown';

export interface NumericSummary {
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
}

export interface CategorySummary {
  value: string;
  count: number;
  percentage: number;
}

export interface ColumnProfile {
  name: string;
  kind: ColumnKind;
  uniqueCount: number;
  missingCount: number;
  missingPercentage: number;
  isIdentifier: boolean;
  isConstant: boolean;
  isHighCardinality: boolean;
  numeric?: NumericSummary;
  categories?: CategorySummary[];
}

export interface DatasetProfile {
  fileName: string;
  delimiter: string;
  rowCount: number;
  columnCount: number;
  missingCount: number;
  duplicateRowCount: number;
  numericalColumnCount: number;
  categoricalColumnCount: number;
  booleanColumnCount: number;
  datetimeColumnCount: number;
  potentialIdentifierColumns: string[];
  constantColumns: string[];
  highCardinalityColumns: string[];
  columns: ColumnProfile[];
  classDistribution: CategorySummary[];
  warnings: string[];
}

export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;

export interface DatasetState {
  fileName: string | null;
  headers: string[];
  rows: Record<string, string>[];
  profile: DatasetProfile | null;
  targetColumn: string | null;
  parseProgress: number;
  isParsing: boolean;
  error: string | null;
}

export type WorkspaceStep = 'workspace' | 'explorer' | 'cleaning' | 'features' | 'dataset' | 'preprocessing' | 'model' | 'hyperparameters' | 'code' | 'export';

export interface Recommendation {
  id: string;
  severity: 'info' | 'recommendation' | 'warning' | 'blocking';
  title: string;
  explanation: string;
  path?: string;
  action?: string;
}

export interface GeneratedProject {
  files: Record<string, string>;
  generatedAt: string;
}
