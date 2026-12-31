import { useMemo } from 'react';
import { AppShell } from './components/layout/AppShell';
import { CodePreviewStep } from './components/steps/CodePreviewStep';
import { DatasetStep } from './components/steps/DatasetStep';
import { DataWorkspaceStep } from './components/steps/DataWorkspaceStep';
import { DataExplorerStep } from './components/steps/DataExplorerStep';
import { DataCleaningStep } from './components/steps/DataCleaningStep';
import { FeatureEngineeringStep } from './components/steps/FeatureEngineeringStep';
import { ExportStep } from './components/steps/ExportStep';
import { ModelStudioStep } from './components/steps/ModelStudioStep';
import { PreprocessingStep } from './components/steps/PreprocessingStep';
import { useProjectStore } from './store/useProjectStore';
import { generatePythonProject } from './core/codegen/python';
import { downloadBlob, projectToZip } from './core/export/project';

export default function App() {
  const { step, config, dataset } = useProjectStore();
  const project = useMemo(() => generatePythonProject(config, dataset.profile), [config, dataset.profile]);
  const exportProject = async () => downloadBlob(await projectToZip(project), 'epochdraft-model-project.zip');
  const content = step === 'workspace' ? <DataWorkspaceStep /> : step === 'explorer' ? <DataExplorerStep /> : step === 'cleaning' ? <DataCleaningStep /> : step === 'features' ? <FeatureEngineeringStep /> : step === 'dataset' ? <DatasetStep /> : step === 'preprocessing' ? <PreprocessingStep /> : step === 'model' || step === 'hyperparameters' ? <ModelStudioStep /> : step === 'code' ? <CodePreviewStep /> : <ExportStep />;
  return <AppShell onExport={() => void exportProject}>{content}</AppShell>;
}
