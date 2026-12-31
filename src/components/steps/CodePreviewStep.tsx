import { useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Copy, FileCode2, FileJson, FileText, FolderOpen, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { generatePythonProject } from '../../core/codegen/python';
import { useProjectStore } from '../../store/useProjectStore';
import { downloadText } from '../../core/export/project';

function languageFor(fileName: string) { if (fileName.endsWith('.py')) return 'python'; if (fileName.endsWith('.json') || fileName.endsWith('.ipynb')) return 'json'; if (fileName.endsWith('.md')) return 'markdown'; if (fileName.endsWith('.txt')) return 'plaintext'; return 'plaintext'; }
function iconFor(fileName: string) { return fileName.endsWith('.py') ? <FileCode2 size={14} /> : fileName.endsWith('.json') || fileName.endsWith('.ipynb') ? <FileJson size={14} /> : <FileText size={14} />; }

export function CodePreviewStep() {
  const { config, dataset } = useProjectStore();
  const project = useMemo(() => generatePythonProject(config, dataset.profile), [config, dataset.profile]);
  const fileNames = Object.keys(project.files);
  const [activeFile, setActiveFile] = useState('train.py');
  const [copied, setCopied] = useState(false);
  const currentFile = project.files[activeFile] ?? project.files[fileNames[0]] ?? '';
  const copyCurrent = async () => { await navigator.clipboard?.writeText(currentFile); setCopied(true); window.setTimeout(() => setCopied(false), 1600); };
  return <section className="step-page code-step" aria-labelledby="code-title"><div className="step-intro"><div><div className="eyebrow"><span className="eyebrow-rule" /> STEP 04 / CODE PREVIEW</div><h1 id="code-title">Read the project before you export it.</h1><p>The preview is generated from the same versioned config that powers the export. No AI code generation, no hidden changes.</p></div><span className="privacy-chip"><RefreshCw size={14} /> Deterministic templates</span></div><div className="code-workspace"><aside className="file-tree panel"><div className="panel-header"><div><div className="section-kicker">MODEL_PROJECT / FILES</div><h2>Generated files</h2></div><span className="file-count">{fileNames.length}</span></div><div className="tree-root"><FolderOpen size={14} /><span>model_project</span></div><div className="file-list">{fileNames.map((fileName) => <button key={fileName} type="button" className={`file-item ${activeFile === fileName ? 'is-active' : ''}`} onClick={() => setActiveFile(fileName)}><span>{iconFor(fileName)}</span><span>{fileName}</span></button>)}</div></aside><div className="editor-panel panel"><div className="editor-toolbar"><div className="editor-tab"><span>{iconFor(activeFile)}</span>{activeFile}</div><div className="editor-actions"><span className="generated-state"><span className="status-dot status-ready" /> generated</span><Button variant="ghost" size="sm" onClick={() => void copyCurrent()}><Copy size={14} /> {copied ? 'Copied' : 'Copy file'}</Button><Button variant="ghost" size="sm" onClick={() => downloadText(currentFile, activeFile)}><FileText size={14} /> Download</Button></div></div><Editor height="min(64vh, 680px)" language={languageFor(activeFile)} value={currentFile} theme="vs-dark" options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, lineNumbers: 'on', scrollBeyondLastLine: false, padding: { top: 14, bottom: 14 }, wordWrap: 'on' }} /></div></div></section>;
}
