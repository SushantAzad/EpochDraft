import type { ProjectConfig } from '../../types';
import type { OperationRecord, WorkspaceDataset, WorkspaceManifest } from './types';

export function createWorkspaceManifest(workspaceName: string, currentStage: WorkspaceManifest['currentStage'], datasets: WorkspaceDataset[], operations: OperationRecord[], config: ProjectConfig, workspaceId = 'workspace_local'): WorkspaceManifest {
  const now = new Date().toISOString();
  return {
    schemaVersion: 2,
    workspaceId,
    workspaceName,
    createdAt: now,
    updatedAt: now,
    currentStage,
    datasets: datasets.map((dataset) => ({
      id: dataset.id,
      displayName: dataset.displayName,
      originalFileName: dataset.originalFileName,
      role: dataset.role,
      expectedRelativePath: dataset.originalFileName,
      headers: dataset.headers,
      columnKinds: Object.fromEntries(dataset.profile.columns.map((column) => [column.name, column.kind])),
      required: dataset.role !== 'reference' && dataset.role !== 'auxiliary',
      isSynthetic: dataset.isSynthetic,
    })),
    operations,
    config,
  };
}
