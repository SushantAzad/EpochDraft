import { useState } from 'react';
import { Activity, Archive, ArrowRight, BarChart3, Check, ChevronRight, Code2, Database, Download, Eraser, FlaskConical, GitBranch, Info, Moon, Redo2, RotateCcw, Settings2, SlidersHorizontal, Sun, Undo2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { useProjectStore } from '../../store/useProjectStore';
import type { WorkspaceStep } from '../../types';

const navItems: Array<{ id: WorkspaceStep; label: string; icon: typeof Database }> = [
  { id: 'workspace', label: 'Data Workspace', icon: Database },
  { id: 'explorer', label: 'Data Explorer', icon: BarChart3 },
  { id: 'cleaning', label: 'Data Cleaning', icon: Eraser },
  { id: 'features', label: 'Feature Engineering', icon: GitBranch },
  { id: 'preprocessing', label: 'Preprocessing', icon: Settings2 },
  { id: 'model', label: 'Model Studio', icon: FlaskConical },
  { id: 'hyperparameters', label: 'Hyperparameters', icon: SlidersHorizontal },
  { id: 'code', label: 'Code Preview', icon: Code2 },
  { id: 'export', label: 'Export Center', icon: Archive },
];

const stepOrder: WorkspaceStep[] = ['workspace', 'explorer', 'cleaning', 'features', 'preprocessing', 'model', 'hyperparameters', 'code', 'export'];

function stepLabel(step: WorkspaceStep) { return navItems.find((item) => item.id === step)?.label ?? step; }

export function AppShell({ children, onExport }: { children: React.ReactNode; onExport: () => void }) {
  const { step, setStep, theme, toggleTheme, resetProject, dataset, datasets, activeDatasetId, setActiveDataset, config, undo, redo, history, redoHistory } = useProjectStore();
  const [notice, setNotice] = useState<string | null>(null);
  const canNavigate = () => true;
  const handleReset = () => { resetProject(); setNotice('Project reset. No dataset records were retained.'); window.setTimeout(() => setNotice(null), 3200); };
  return <div className="app-shell" data-theme={theme}>
    <aside className="sidebar" aria-label="EpochDraft navigation">
      <div className="brand-lockup"><div className="brand-glyph" aria-hidden="true"><span /><span /><span /></div><div><div className="brand-name">EpochDraft</div><div className="brand-subtitle">ML BUILD WORKSPACE</div></div></div>
      <div className="sidebar-project"><div className="project-kicker">CURRENT PROJECT</div><div className="project-name">{config.project.name}</div><div className="project-status"><span className="status-dot status-ready" /> draft / local</div></div>
      <nav className="step-nav" aria-label="Project workflow">
        {navItems.map(({ id, label, icon: Icon }, index) => { const active = id === step; const done = stepOrder.indexOf(step) > index; return <button key={id} type="button" className={`step-nav-item ${active ? 'is-active' : ''}`} aria-current={active ? 'step' : undefined} disabled={!canNavigate()} onClick={() => setStep(id)}><span className="step-nav-icon"><Icon size={16} strokeWidth={1.8} /></span><span>{label}</span>{done ? <Check size={13} className="step-done" /> : <span className="step-index">{String(index + 1).padStart(2, '0')}</span>}</button>; })}
      </nav>
      <div className="sidebar-footer"><div className="privacy-rail"><Info size={14} /><span>Your CSV stays in this browser.</span></div><button className="help-link" type="button" onClick={() => setNotice('Keyboard navigation: use the workflow rail to move between steps.')}>Need help?</button></div>
    </aside>
    <main className="app-main">
      <header className="topbar"><div className="breadcrumb"><span>Local workspace</span><ChevronRight size={14} /><strong>{stepLabel(step)}</strong></div><div className="topbar-actions"><span className="config-state"><span className="status-dot status-ready" /> {dataset.profile ? `${datasets.length} dataset${datasets.length === 1 ? '' : 's'} · local` : 'Add a dataset to begin'}</span>{datasets.length ? <select className="select-input topbar-select" aria-label="Active dataset" value={activeDatasetId ?? ''} onChange={(event) => setActiveDataset(event.target.value)}>{datasets.map((item) => <option key={item.id} value={item.id}>{item.displayName}</option>)}</select> : null}<Button variant="ghost" size="sm" aria-label="Undo" disabled={!history.length} onClick={undo}><Undo2 size={15} /></Button><Button variant="ghost" size="sm" aria-label="Redo" disabled={!redoHistory.length} onClick={redo}><Redo2 size={15} /></Button><Button variant="ghost" size="sm" aria-label="Toggle theme" onClick={toggleTheme}>{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}</Button><Button variant="ghost" size="sm" onClick={handleReset}><RotateCcw size={15} /> Reset</Button><Button variant="primary" size="sm" onClick={onExport}><Download size={15} /> Export</Button></div></header>
      <div className="page-body">{children}</div>
      <footer className="statusbar"><span><Activity size={13} /> local / ready</span><span>EpochDraft · no remote dataset requests</span><span>Python 3.11 project target <ArrowRight size={12} /></span></footer>
    </main>
    {notice ? <div className="toast" role="status">{notice}</div> : null}
  </div>;
}
