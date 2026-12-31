import { useMemo, useState } from 'react';
import { GitMerge, Plus } from 'lucide-react';
import { Button } from '../ui/Button';
import { useProjectStore } from '../../store/useProjectStore';

export function DatasetCombinePanel() {
  const { datasets, activeDatasetId, combineDatasets } = useProjectStore();
  const [mode, setMode] = useState<'concat' | 'join'>('concat');
  const [rightId, setRightId] = useState('');
  const [key, setKey] = useState('');
  const [how, setHow] = useState<'inner' | 'left' | 'right' | 'outer'>('left');
  const left = datasets.find((dataset) => dataset.id === activeDatasetId);
  const right = datasets.find((dataset) => dataset.id === rightId);
  const commonKeys = useMemo(() => left && right ? left.headers.filter((header) => right.headers.includes(header)) : [], [left, right]);
  if (!left || datasets.length < 2) return null;
  return <div className="panel combine-panel"><div className="panel-header"><div><div className="section-kicker">RELATIONSHIPS / COMBINE</div><h2>Build a derived dataset</h2></div><GitMerge size={17} /></div><div className="config-grid"><label className="field"><span className="field-label">Operation</span><select className="select-input" value={mode} onChange={(event) => setMode(event.target.value as 'concat' | 'join')}><option value="concat">Vertical concatenation</option><option value="join">Relational join</option></select></label><label className="field"><span className="field-label">Second dataset</span><select className="select-input" value={rightId} onChange={(event) => { setRightId(event.target.value); setKey(''); }}><option value="">Select a dataset</option>{datasets.filter((dataset) => dataset.id !== left.id).map((dataset) => <option key={dataset.id} value={dataset.id}>{dataset.displayName}</option>)}</select></label>{mode === 'join' ? <><label className="field"><span className="field-label">Join key</span><select className="select-input" value={key} onChange={(event) => setKey(event.target.value)}><option value="">Select a shared column</option>{commonKeys.map((candidate) => <option key={candidate} value={candidate}>{candidate}</option>)}</select></label><label className="field"><span className="field-label">Join type</span><select className="select-input" value={how} onChange={(event) => setHow(event.target.value as typeof how)}><option value="inner">Inner</option><option value="left">Left</option><option value="right">Right</option><option value="outer">Full outer</option></select></label></> : null}</div><p className="field-help">The result is a new revision. Unrelated datasets are never merged automatically; many-to-many keys can multiply rows and should be reviewed.</p><Button variant="secondary" disabled={!right || (mode === 'join' && !key)} onClick={() => { if (right) combineDatasets([left.id, right.id], mode, mode === 'join' ? { keys: [key], how } : { includeSource: true }); }}><Plus size={15} /> Create combined revision</Button></div>;
}
