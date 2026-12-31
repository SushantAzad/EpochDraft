import { create } from 'zustand';
import { defaultProjectConfig, validateProjectConfig } from '../core/configuration/schema';
import { parseCsvText, withTargetDistribution } from '../core/dataset/csv';
import { SAMPLE_DATASET } from '../core/dataset/sample';
import type { DatasetState, ProjectConfig, WorkspaceStep } from '../types';

const emptyDataset: DatasetState = { fileName: null, headers: [], rows: [], profile: null, targetColumn: null, parseProgress: 0, isParsing: false, error: null };

interface ProjectStore {
  step: WorkspaceStep;
  theme: 'light' | 'dark';
  beginnerMode: boolean;
  config: ProjectConfig;
  dataset: DatasetState;
  setStep: (step: WorkspaceStep) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setBeginnerMode: (value: boolean) => void;
  setConfig: (patch: Partial<ProjectConfig>) => void;
  updateConfig: (updater: (config: ProjectConfig) => ProjectConfig) => void;
  loadCsv: (text: string, fileName: string) => void;
  loadSample: () => void;
  setTarget: (column: string) => void;
  setError: (message: string | null) => void;
  resetProject: () => void;
}

function setDataset(config: ProjectConfig, parsed: ReturnType<typeof parseCsvText>): ProjectConfig {
  const firstCategorical = parsed.profile.columns.find((column) => column.kind === 'categorical' || column.kind === 'boolean');
  return { ...config, dataset: { ...config.dataset, fileName: parsed.profile.fileName, headers: parsed.headers, targetColumn: firstCategorical?.name ?? parsed.headers[parsed.headers.length - 1] ?? '', featureTypeOverrides: {}, positiveClass: null, task: 'binary_classification' } };
}

export const useProjectStore = create<ProjectStore>((set) => ({
  step: 'dataset', theme: 'light', beginnerMode: true, config: defaultProjectConfig, dataset: emptyDataset,
  setStep: (step) => set({ step }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
  setBeginnerMode: (beginnerMode) => set({ beginnerMode }),
  setConfig: (patch) => set((state) => ({ config: { ...state.config, ...patch } })),
  updateConfig: (updater) => set((state) => ({ config: updater(state.config) })),
  loadCsv: (text, fileName) => {
    set((state) => ({ dataset: { ...state.dataset, isParsing: true, parseProgress: 15, error: null } }));
    try {
      const parsed = parseCsvText(text, fileName);
      const config = setDataset(defaultProjectConfig, parsed);
      const target = config.dataset.targetColumn;
      const profile = target ? withTargetDistribution(parsed.profile, parsed.rows, target) : parsed.profile;
      set({ dataset: { fileName, headers: parsed.headers, rows: parsed.rows, profile, targetColumn: target, parseProgress: 100, isParsing: false, error: null }, config });
    } catch (error) {
      set((state) => ({ dataset: { ...state.dataset, isParsing: false, parseProgress: 0, error: error instanceof Error ? error.message : 'Could not parse this CSV.' } }));
    }
  },
  loadSample: () => {
    const parsed = parseCsvText(SAMPLE_DATASET, 'customer_churn_sample.csv');
    const config = setDataset(defaultProjectConfig, parsed);
    const target = parsed.headers.includes('churn') ? 'churn' : config.dataset.targetColumn;
    const profile = withTargetDistribution(parsed.profile, parsed.rows, target);
    set({ dataset: { fileName: 'customer_churn_sample.csv', headers: parsed.headers, rows: parsed.rows, profile, targetColumn: target, parseProgress: 100, isParsing: false, error: null }, config: { ...config, dataset: { ...config.dataset, targetColumn: target } }, step: 'dataset' });
  },
  setTarget: (column) => set((state) => {
    const profile = state.dataset.profile ? withTargetDistribution(state.dataset.profile, state.dataset.rows, column) : null;
    const distribution = profile?.classDistribution ?? [];
    const task = distribution.length > 2 ? 'multiclass_classification' : 'binary_classification';
    const positiveClass = distribution.length === 2 ? distribution[distribution.length - 1]?.value ?? null : null;
    return { dataset: { ...state.dataset, targetColumn: column, profile }, config: { ...state.config, dataset: { ...state.config.dataset, targetColumn: column, task, positiveClass } } };
  }),
  setError: (message) => set((state) => ({ dataset: { ...state.dataset, error: message } })),
  resetProject: () => set({ step: 'dataset', config: defaultProjectConfig, dataset: emptyDataset }),
}));

export function importConfig(input: unknown) {
  const result = validateProjectConfig(input);
  if (!result.success) return { success: false as const, error: result.error.issues[0]?.message ?? 'Invalid configuration.' };
  useProjectStore.setState({ config: result.data });
  return { success: true as const };
}
