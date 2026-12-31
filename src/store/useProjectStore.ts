import { create } from 'zustand';
import { defaultProjectConfig, validateProjectConfig } from '../core/configuration/schema';
import { parseCsvText, withTargetDistribution, profileRows } from '../core/dataset/csv';
import { SAMPLE_DATASET } from '../core/dataset/sample';
import { applyCleaningOperation, applyFeatureOperation, operationRecord } from '../core/pipeline/operations';
import { concatenateDatasets, joinDatasets } from '../core/pipeline/combine';
import { createWorkspaceManifest } from '../core/pipeline/workspace';
import { WorkspaceManifestSchema } from '../core/pipeline/schema';
import type { OperationRecord, PipelineStage, WorkspaceDataset } from '../core/pipeline/types';
import type { DatasetState, ProjectConfig, WorkspaceStep } from '../types';

const emptyDataset: DatasetState = { fileName: null, headers: [], rows: [], profile: null, targetColumn: null, parseProgress: 0, isParsing: false, error: null };

interface WorkspaceSnapshot {
  datasets: WorkspaceDataset[];
  activeDatasetId: string | null;
  operations: OperationRecord[];
  config: ProjectConfig;
  dataset: DatasetState;
}

interface ProjectStore {
  step: WorkspaceStep;
  theme: 'light' | 'dark';
  beginnerMode: boolean;
  workspaceName: string;
  config: ProjectConfig;
  dataset: DatasetState;
  datasets: WorkspaceDataset[];
  activeDatasetId: string | null;
  operations: OperationRecord[];
  history: WorkspaceSnapshot[];
  redoHistory: WorkspaceSnapshot[];
  setStep: (step: WorkspaceStep) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setBeginnerMode: (value: boolean) => void;
  setWorkspaceName: (name: string) => void;
  setConfig: (patch: Partial<ProjectConfig>) => void;
  updateConfig: (updater: (config: ProjectConfig) => ProjectConfig) => void;
  loadCsv: (text: string, fileName: string) => void;
  loadSample: () => void;
  setActiveDataset: (id: string) => void;
  renameDataset: (id: string, displayName: string) => void;
  setDatasetRole: (id: string, role: WorkspaceDataset['role']) => void;
  removeDataset: (id: string) => void;
  setTarget: (column: string) => void;
  applyCleaning: (type: string, parameters: Record<string, unknown>) => void;
  applyFeature: (type: string, parameters: Record<string, unknown>) => void;
  combineDatasets: (datasetIds: string[], mode: 'concat' | 'join', parameters: Record<string, unknown>) => void;
  undo: () => void;
  redo: () => void;
  resetProject: () => void;
  setError: (message: string | null) => void;
  getWorkspaceManifest: () => ReturnType<typeof createWorkspaceManifest>;
  importWorkspaceManifest: (input: unknown) => { success: boolean; error?: string };
}

function makeId(prefix: string) { return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`; }

function datasetState(asset: WorkspaceDataset): DatasetState {
  return { fileName: asset.originalFileName, headers: asset.headers, rows: asset.rows, profile: asset.profile, targetColumn: asset.targetColumn, parseProgress: 100, isParsing: false, error: null };
}

function configForDataset(config: ProjectConfig, asset: WorkspaceDataset): ProjectConfig {
  const target = asset.targetColumn ?? asset.headers.find((header) => asset.profile.columns.find((column) => column.name === header)?.kind === 'categorical') ?? asset.headers.at(-1) ?? '';
  const profile = withTargetDistribution(asset.profile, asset.rows, target);
  const task = profile.classDistribution.length > 2 ? 'multiclass_classification' : 'binary_classification';
  return { ...config, dataset: { ...config.dataset, fileName: asset.originalFileName, headers: asset.headers, targetColumn: target, featureTypeOverrides: {}, positiveClass: profile.classDistribution.length === 2 ? profile.classDistribution.at(-1)?.value ?? null : null, task } };
}

function parsedToAsset(parsed: ReturnType<typeof parseCsvText>, isSynthetic = false): WorkspaceDataset {
  const firstCategorical = parsed.profile.columns.find((column) => column.kind === 'categorical' || column.kind === 'boolean');
  return { id: makeId('dataset'), displayName: parsed.profile.fileName.replace(/\.csv$/i, ''), originalFileName: parsed.profile.fileName, delimiter: parsed.delimiter, headers: parsed.headers, rows: parsed.rows, profile: parsed.profile, role: 'primary', parentDatasetIds: [], revision: 1, isSynthetic, targetColumn: firstCategorical?.name ?? parsed.headers.at(-1) ?? null };
}

function snapshot(state: ProjectStore): WorkspaceSnapshot {
  return { datasets: state.datasets, activeDatasetId: state.activeDatasetId, operations: state.operations, config: state.config, dataset: state.dataset };
}

function restoreSnapshot(state: WorkspaceSnapshot) { return { datasets: state.datasets, activeDatasetId: state.activeDatasetId, operations: state.operations, config: state.config, dataset: state.dataset }; }

export const useProjectStore = create<ProjectStore>((set, get) => ({
  step: 'workspace', theme: 'light', beginnerMode: true, workspaceName: 'Untitled workspace', config: defaultProjectConfig, dataset: emptyDataset, datasets: [], activeDatasetId: null, operations: [], history: [], redoHistory: [],
  setStep: (step) => set({ step }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
  setBeginnerMode: (beginnerMode) => set({ beginnerMode }),
  setWorkspaceName: (workspaceName) => set({ workspaceName: workspaceName.trim() || 'Untitled workspace' }),
  setConfig: (patch) => set((state) => ({ config: { ...state.config, ...patch } })),
  updateConfig: (updater) => set((state) => ({ config: updater(state.config) })),
  loadCsv: (text, fileName) => {
    set((state) => ({ dataset: { ...state.dataset, isParsing: true, parseProgress: 15, error: null } }));
    try {
      const asset = parsedToAsset(parseCsvText(text, fileName));
      set((state) => ({ datasets: [...state.datasets, asset], activeDatasetId: asset.id, dataset: datasetState(asset), config: configForDataset(state.config, asset), step: state.datasets.length ? state.step : 'workspace', history: [], redoHistory: [] }));
    } catch (error) {
      set((state) => ({ dataset: { ...state.dataset, isParsing: false, parseProgress: 0, error: error instanceof Error ? error.message : 'Could not parse this CSV.' } }));
    }
  },
  loadSample: () => {
    const asset = parsedToAsset(parseCsvText(SAMPLE_DATASET, 'customer_churn_sample.csv'), true);
    asset.targetColumn = 'churn';
    const base = configForDataset(defaultProjectConfig, asset);
    set((state) => ({ datasets: [...state.datasets, asset], activeDatasetId: asset.id, dataset: datasetState(asset), config: { ...base, dataset: { ...base.dataset, targetColumn: 'churn' } }, step: 'workspace', history: [], redoHistory: [] }));
  },
  setActiveDataset: (id) => set((state) => {
    const asset = state.datasets.find((candidate) => candidate.id === id);
    return asset ? { activeDatasetId: id, dataset: datasetState(asset), config: configForDataset(state.config, asset) } : state;
  }),
  renameDataset: (id, displayName) => set((state) => ({ datasets: state.datasets.map((dataset) => dataset.id === id ? { ...dataset, displayName: displayName.trim() || dataset.displayName } : dataset) })),
  setDatasetRole: (id, role) => set((state) => ({ datasets: state.datasets.map((dataset) => dataset.id === id ? { ...dataset, role } : dataset) })),
  removeDataset: (id) => set((state) => {
    const remaining = state.datasets.filter((dataset) => dataset.id !== id);
    const nextActive = state.activeDatasetId === id ? remaining[0] : state.datasets.find((dataset) => dataset.id === state.activeDatasetId);
    return nextActive ? { datasets: remaining, activeDatasetId: nextActive.id, dataset: datasetState(nextActive), config: configForDataset(state.config, nextActive), operations: state.operations.filter((operation) => operation.inputDatasetId !== id && operation.outputDatasetId !== id) } : { datasets: [], activeDatasetId: null, dataset: emptyDataset, operations: [] };
  }),
  setTarget: (column) => set((state) => {
    const active = state.datasets.find((candidate) => candidate.id === state.activeDatasetId);
    if (!active) return state;
    const profile = withTargetDistribution(active.profile, active.rows, column);
    const task = profile.classDistribution.length > 2 ? 'multiclass_classification' : 'binary_classification';
    const next = { ...active, targetColumn: column, profile };
    return { datasets: state.datasets.map((dataset) => dataset.id === active.id ? next : dataset), dataset: datasetState(next), config: { ...state.config, dataset: { ...state.config.dataset, targetColumn: column, task, positiveClass: profile.classDistribution.length === 2 ? profile.classDistribution.at(-1)?.value ?? null : null } } };
  }),
  applyCleaning: (type, parameters) => set((state) => {
    const active = state.datasets.find((candidate) => candidate.id === state.activeDatasetId);
    if (!active) return state;
    const result = applyCleaningOperation(active.headers, active.rows, type, parameters);
    const derived: WorkspaceDataset = { ...active, id: makeId('dataset'), displayName: `${active.displayName} · cleaned`, headers: result.headers, rows: result.rows, profile: profileRows(result.headers, result.rows, `${active.originalFileName} · cleaned`, active.delimiter), parentDatasetIds: [active.id], revision: active.revision + 1, targetColumn: result.headers.includes(active.targetColumn ?? '') ? active.targetColumn : null };
    const record = operationRecord(active.id, derived.id, type, 'cleaning', parameters, result.impact.details);
    record.affectedRows = result.impact.rowsAffected; record.affectedColumns = result.impact.columnsAffected; record.code = result.python;
    return { ...restoreSnapshot(snapshot(state)), datasets: [...state.datasets, derived], activeDatasetId: derived.id, dataset: datasetState(derived), config: configForDataset(state.config, derived), operations: [...state.operations, record], history: [...state.history, snapshot(state)].slice(-30), redoHistory: [] };
  }),
  applyFeature: (type, parameters) => set((state) => {
    const active = state.datasets.find((candidate) => candidate.id === state.activeDatasetId);
    if (!active) return state;
    const result = applyFeatureOperation(active.headers, active.rows, type, parameters);
    const derived: WorkspaceDataset = { ...active, id: makeId('dataset'), displayName: `${active.displayName} · engineered`, headers: result.headers, rows: result.rows, profile: profileRows(result.headers, result.rows, `${active.originalFileName} · engineered`, active.delimiter), parentDatasetIds: [active.id], revision: active.revision + 1, targetColumn: active.targetColumn };
    const record = operationRecord(active.id, derived.id, type, 'feature', parameters, result.impact.details);
    record.affectedRows = result.impact.rowsAffected; record.affectedColumns = result.impact.columnsAffected; record.code = result.python;
    return { ...restoreSnapshot(snapshot(state)), datasets: [...state.datasets, derived], activeDatasetId: derived.id, dataset: datasetState(derived), config: configForDataset(state.config, derived), operations: [...state.operations, record], history: [...state.history, snapshot(state)].slice(-30), redoHistory: [] };
  }),
  combineDatasets: (datasetIds, mode, parameters) => set((state) => {
    const selected = datasetIds.map((id) => state.datasets.find((dataset) => dataset.id === id)).filter((dataset): dataset is WorkspaceDataset => Boolean(dataset));
    if (selected.length < 2) return state;
    const result = mode === 'concat' ? concatenateDatasets(selected, parameters.includeSource !== false) : joinDatasets(selected[0], selected[1], Array.isArray(parameters.keys) ? parameters.keys.map(String) : [], String(parameters.how ?? 'left') as 'inner' | 'left' | 'right' | 'outer');
    const derived: WorkspaceDataset = { id: makeId('dataset'), displayName: `${selected[0].displayName} · combined`, originalFileName: `${selected[0].originalFileName} + ${selected[1].originalFileName}`, delimiter: ',', headers: result.headers, rows: result.rows, profile: profileRows(result.headers, result.rows, `${selected[0].originalFileName} · combined`), role: 'primary', parentDatasetIds: selected.map((dataset) => dataset.id), revision: Math.max(...selected.map((dataset) => dataset.revision)) + 1, isSynthetic: selected.every((dataset) => dataset.isSynthetic), targetColumn: selected[0].targetColumn && result.headers.includes(selected[0].targetColumn) ? selected[0].targetColumn : null };
    const record = operationRecord(selected[0].id, derived.id, mode === 'concat' ? 'concatenate_datasets' : 'join_datasets', 'combination', parameters, `Created ${mode} revision with ${result.rows.length} output rows.`, 'data_preparation');
    record.affectedRows = result.rows.length; record.affectedColumns = result.headers; record.code = result.python;
    return { ...restoreSnapshot(snapshot(state)), datasets: [...state.datasets, derived], activeDatasetId: derived.id, dataset: datasetState(derived), config: configForDataset(state.config, derived), operations: [...state.operations, record], history: [...state.history, snapshot(state)].slice(-30), redoHistory: [] };
  }),
  undo: () => set((state) => { const previous = state.history.at(-1); return previous ? { ...restoreSnapshot(previous), history: state.history.slice(0, -1), redoHistory: [...state.redoHistory, snapshot(state)].slice(-30) } : state; }),
  redo: () => set((state) => { const next = state.redoHistory.at(-1); return next ? { ...restoreSnapshot(next), history: [...state.history, snapshot(state)].slice(-30), redoHistory: state.redoHistory.slice(0, -1) } : state; }),
  resetProject: () => set({ step: 'workspace', config: defaultProjectConfig, dataset: emptyDataset, datasets: [], activeDatasetId: null, operations: [], history: [], redoHistory: [] }),
  setError: (message) => set((state) => ({ dataset: { ...state.dataset, error: message } })),
  getWorkspaceManifest: () => { const state = get(); return createWorkspaceManifest(state.workspaceName, state.step as PipelineStage, state.datasets, state.operations, state.config); },
  importWorkspaceManifest: (input) => {
    const parsed = WorkspaceManifestSchema.safeParse(input);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid workspace file.' };
    const configResult = validateProjectConfig(parsed.data.config);
    if (!configResult.success) return { success: false, error: configResult.error.issues[0]?.message ?? 'The workspace configuration is invalid.' };
    set({ workspaceName: parsed.data.workspaceName, config: configResult.data, operations: parsed.data.operations, step: parsed.data.currentStage, datasets: [], activeDatasetId: null, dataset: emptyDataset, history: [], redoHistory: [] });
    return { success: true };
  },
}));

export function importConfig(input: unknown) {
  const result = validateProjectConfig(input);
  if (!result.success) return { success: false as const, error: result.error.issues[0]?.message ?? 'Invalid configuration.' };
  useProjectStore.setState({ config: result.data });
  return { success: true as const };
}
