import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, CircleHelp, Cpu, Info, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { FormField, SwitchField } from '../ui/FormField';
import { estimateParameterCount, activationLabels, optimizerLabels, schedulerLabels } from '../../core/model-registry/mlp';
import { useProjectStore } from '../../store/useProjectStore';
import { formatNumber } from '../../lib/utils';

const explanations: Record<string, { definition: string; technical: string; range: string; more: string }> = {
  learningRate: { definition: 'How large each optimizer update is.', technical: 'The scalar multiplied by the gradient before the optimizer applies its update rule.', range: '1e-4 to 3e-3', more: 'Higher values can learn faster but may overshoot; lower values are steadier but slower.' },
  dropout: { definition: 'How much hidden-unit output is randomly zeroed during training.', technical: 'A regularization layer that samples a Bernoulli mask on each training step.', range: '0.0 to 0.3', more: 'Higher values reduce co-adaptation but can underfit small datasets.' },
  weightDecay: { definition: 'A penalty on large parameter values.', technical: 'Decoupled weight decay constrains parameter magnitude during each optimizer update.', range: '0 to 1e-2', more: 'Higher values constrain the model more strongly; too much can erase useful signal.' },
};

export function ModelStudioStep() {
  const { config, updateConfig, dataset } = useProjectStore();
  const [advanced, setAdvanced] = useState(false);
  const [selectedExplain, setSelectedExplain] = useState('learningRate');
  const inputFeatures = useMemo(() => dataset.profile?.columns.filter((column) => column.name !== config.dataset.targetColumn && !config.dataset.excludedColumns.includes(column.name)).reduce((sum, column) => sum + (column.kind === 'categorical' ? Math.min(column.uniqueCount, 32) : 1), 0) ?? 0, [dataset.profile, config.dataset]);
  const outputClasses = Math.max(2, dataset.profile?.classDistribution.length ?? 2);
  const parameterCount = estimateParameterCount(inputFeatures, outputClasses, config.model);
  const updateModel = (patch: Partial<typeof config.model>) => updateConfig((current) => ({ ...current, model: { ...current.model, ...patch } }));
  const updateOptimizer = (patch: Partial<typeof config.optimizer>) => updateConfig((current) => ({ ...current, optimizer: { ...current.optimizer, ...patch } }));
  const updateScheduler = (patch: Partial<typeof config.scheduler>) => updateConfig((current) => ({ ...current, scheduler: { ...current.scheduler, ...patch } }));
  const updateTraining = (patch: Partial<typeof config.training>) => updateConfig((current) => ({ ...current, training: { ...current.training, ...patch } }));
  const activeExplanation = explanations[selectedExplain];

  return <section className="step-page" aria-labelledby="model-title">
    <div className="step-intro">
      <div><div className="eyebrow"><span className="eyebrow-rule" /> STEP 03 / MODEL STUDIO</div><h1 id="model-title">Shape the network.</h1><p>Configure the first fully implemented registry model: a PyTorch MLP with deterministic, exportable settings.</p></div>
      <span className="privacy-chip"><Cpu size={14} /> CPU-safe configuration</span>
    </div>

    <div className="studio-grid">
      <div className="studio-controls">
        <div className="panel config-panel">
          <div className="panel-header"><div><div className="section-kicker">MLP / ARCHITECTURE</div><h2>Hidden layers</h2></div><span className="config-badge">{config.model.hiddenLayers.length} layers</span></div>
          <div className="layer-list">
            {config.model.hiddenLayers.map((size, index) => <div className="layer-row" key={`${index}-${size}`}>
              <span className="layer-handle">{index + 1}</span>
              <label><span className="visually-hidden">Layer {index + 1} neurons</span><input className="text-input mono" type="number" min={1} max={4096} value={size} onChange={(event) => { const next = [...config.model.hiddenLayers]; next[index] = Number(event.target.value); updateModel({ hiddenLayers: next }); }} /></label>
              <span className="layer-unit">neurons</span>
              <button type="button" className="icon-action" aria-label={`Remove layer ${index + 1}`} disabled={config.model.hiddenLayers.length <= 1} onClick={() => updateModel({ hiddenLayers: config.model.hiddenLayers.filter((_, layerIndex) => layerIndex !== index) })}><Trash2 size={15} /></button>
            </div>)}
          </div>
          <Button variant="ghost" size="sm" disabled={config.model.hiddenLayers.length >= 10} onClick={() => updateModel({ hiddenLayers: [...config.model.hiddenLayers, 32] })}><Plus size={15} /> Add hidden layer</Button>
          <div className="field-grid compact-grid">
            <FormField label="Activation" help="Applied after each hidden layer."><select className="select-input" aria-label="Activation" value={config.model.activation} onChange={(event) => updateModel({ activation: event.target.value as typeof config.model.activation })}>{Object.entries(activationLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></FormField>
            <FormField label="Dropout" help="0 means no dropout."><div className="range-control"><input className="range-input" aria-label="Dropout" type="range" min={0} max={0.8} step={0.05} value={config.model.dropout} onChange={(event) => updateModel({ dropout: Number(event.target.value) })} /><span className="range-value mono">{config.model.dropout.toFixed(2)}</span></div></FormField>
          </div>
          <div className="inline-switch"><SwitchField label="Batch normalization" checked={config.model.batchNorm} onChange={(checked) => updateModel({ batchNorm: checked })} help="Normalizes hidden activations during training." /></div>
        </div>

        <div className="panel config-panel">
          <div className="panel-header"><div><div className="section-kicker">OPTIMIZER</div><h2>Update rule</h2></div><span className="config-badge">{optimizerLabels[config.optimizer.name]}</span></div>
          <div className="field-grid optimizer-selector-grid">
            <FormField label="Optimizer" help="Choose the update rule; its compatible parameters appear below."><select className="select-input" aria-label="Optimizer" value={config.optimizer.name} onChange={(event) => updateOptimizer({ name: event.target.value as typeof config.optimizer.name })}>{Object.entries(optimizerLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></FormField>
          </div>
          <div className="field-grid compact-grid">
            <ExplainField label="Learning rate" explainKey="learningRate" selected={selectedExplain} onSelect={setSelectedExplain}><input className="text-input mono" aria-label="Learning rate" type="number" min={0.0000001} step="0.0001" value={config.optimizer.learningRate} onChange={(event) => updateOptimizer({ learningRate: Number(event.target.value) })} /></ExplainField>
            <ExplainField label="Weight decay" explainKey="weightDecay" selected={selectedExplain} onSelect={setSelectedExplain}><input className="text-input mono" aria-label="Weight decay" type="number" min={0} step="0.0001" value={config.optimizer.weightDecay} onChange={(event) => updateOptimizer({ weightDecay: Number(event.target.value) })} /></ExplainField>
            {config.optimizer.name === 'sgd' ? <FormField label="Momentum" help="Controls the running direction of SGD updates."><input className="text-input mono" aria-label="Momentum" type="number" min={0} max={1} step="0.05" value={config.optimizer.momentum} onChange={(event) => updateOptimizer({ momentum: Number(event.target.value) })} /></FormField> : null}
            {config.optimizer.name === 'rmsprop' ? <FormField label="Alpha" help="Smoothing factor for the squared-gradient average."><input className="text-input mono" aria-label="Alpha" type="number" min={0} max={1} step="0.01" value={config.optimizer.alpha} onChange={(event) => updateOptimizer({ alpha: Number(event.target.value) })} /></FormField> : null}
            {config.optimizer.name === 'adam' || config.optimizer.name === 'adamw' ? <FormField label="Beta 1" help="First moment decay."><input className="text-input mono" aria-label="Beta 1" type="number" min={0} max={0.9999} step="0.01" value={config.optimizer.beta1} onChange={(event) => updateOptimizer({ beta1: Number(event.target.value) })} /></FormField> : null}
            {config.optimizer.name === 'adam' || config.optimizer.name === 'adamw' ? <FormField label="Beta 2" help="Second moment decay."><input className="text-input mono" aria-label="Beta 2" type="number" min={0} max={0.999999} step="0.001" value={config.optimizer.beta2} onChange={(event) => updateOptimizer({ beta2: Number(event.target.value) })} /></FormField> : null}
            {config.optimizer.name === 'rmsprop' ? <FormField label="Momentum" help="Controls the running direction of RMSprop updates."><input className="text-input mono" aria-label="Momentum" type="number" min={0} max={1} step="0.05" value={config.optimizer.momentum} onChange={(event) => updateOptimizer({ momentum: Number(event.target.value) })} /></FormField> : null}
            {config.optimizer.name === 'rmsprop' || config.optimizer.name === 'adam' || config.optimizer.name === 'adamw' ? <FormField label="Epsilon" help="Numerical stability term used by the optimizer."><input className="text-input mono" aria-label="Epsilon" type="number" min={0.000000001} step="0.00000001" value={config.optimizer.epsilon} onChange={(event) => updateOptimizer({ epsilon: Number(event.target.value) })} /></FormField> : null}
          </div>
          {config.optimizer.name === 'sgd' ? <div className="inline-switch"><SwitchField label="Nesterov momentum" checked={config.optimizer.nesterov} onChange={(checked) => updateOptimizer({ nesterov: checked })} help="Available when momentum is greater than zero." /></div> : null}
        </div>

        <div className="panel config-panel">
          <div className="panel-header"><div><div className="section-kicker">SCHEDULE / TRAINING</div><h2>Training behavior</h2></div><Button variant="ghost" size="sm" onClick={() => setAdvanced((value) => !value)}>{advanced ? 'Beginner mode' : 'Advanced mode'} {advanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</Button></div>
          <div className="field-grid compact-grid">
            <FormField label="Scheduler" help="Adjusts learning rate over epochs."><select className="select-input" aria-label="Scheduler" value={config.scheduler.name} onChange={(event) => updateScheduler({ name: event.target.value as typeof config.scheduler.name })}>{Object.entries(schedulerLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></FormField>
            <FormField label="Epochs" help="Maximum training passes."><input className="text-input mono" aria-label="Epochs" type="number" min={1} max={10000} value={config.training.epochs} onChange={(event) => updateTraining({ epochs: Number(event.target.value) })} /></FormField>
            <FormField label="Batch size" help="Samples per optimizer update."><input className="text-input mono" aria-label="Batch size" type="number" min={1} max={65536} value={config.training.batchSize} onChange={(event) => updateTraining({ batchSize: Number(event.target.value) })} /></FormField>
            <FormField label="Device" help="Auto falls back to CPU."><select className="select-input" aria-label="Device" value={config.training.device} onChange={(event) => updateTraining({ device: event.target.value as typeof config.training.device })}><option value="auto">Auto</option><option value="cpu">CPU</option><option value="cuda">CUDA</option></select></FormField>
          </div>
          {config.scheduler.name === 'step_lr' ? <div className="field-grid compact-grid scheduler-fields"><FormField label="Step size" help="Epochs between learning-rate drops."><input className="text-input mono" aria-label="Step size" type="number" min={1} max={1000} value={config.scheduler.stepSize} onChange={(event) => updateScheduler({ stepSize: Number(event.target.value) })} /></FormField><FormField label="Gamma" help="Multiplicative learning-rate factor."><input className="text-input mono" aria-label="Gamma" type="number" min={0.0001} max={1} step="0.05" value={config.scheduler.gamma} onChange={(event) => updateScheduler({ gamma: Number(event.target.value) })} /></FormField></div> : null}
          {config.scheduler.name === 'cosine_annealing' ? <div className="field-grid compact-grid scheduler-fields"><FormField label="T max" help="Maximum number of iterations in the cosine cycle."><input className="text-input mono" aria-label="T max" type="number" min={1} max={10000} value={config.scheduler.tMax} onChange={(event) => updateScheduler({ tMax: Number(event.target.value) })} /></FormField></div> : null}
          {config.scheduler.name === 'reduce_on_plateau' ? <div className="field-grid compact-grid scheduler-fields"><FormField label="Patience" help="Validation epochs before reducing the rate."><input className="text-input mono" aria-label="Scheduler patience" type="number" min={1} max={1000} value={config.scheduler.patience} onChange={(event) => updateScheduler({ patience: Number(event.target.value) })} /></FormField><FormField label="Factor" help="Multiplicative learning-rate factor."><input className="text-input mono" aria-label="Scheduler factor" type="number" min={0.0001} max={1} step="0.05" value={config.scheduler.factor} onChange={(event) => updateScheduler({ factor: Number(event.target.value) })} /></FormField></div> : null}
          {advanced ? <div className="field-grid compact-grid advanced-fields"><SwitchField label="Early stopping" checked={config.training.earlyStopping} onChange={(checked) => updateTraining({ earlyStopping: checked })} help="Stop when validation loss stops improving." /><FormField label="Early stopping patience" help="Epochs without meaningful improvement."><input className="text-input mono" aria-label="Early stopping patience" type="number" min={1} max={1000} value={config.training.earlyStoppingPatience} onChange={(event) => updateTraining({ earlyStoppingPatience: Number(event.target.value) })} /></FormField><FormField label="Minimum improvement" help="Validation loss delta required to reset patience."><input className="text-input mono" aria-label="Minimum improvement" type="number" min={0} step="0.0001" value={config.training.minimumImprovement} onChange={(event) => updateTraining({ minimumImprovement: Number(event.target.value) })} /></FormField><SwitchField label="Gradient clipping" checked={config.training.gradientClipping} onChange={(checked) => updateTraining({ gradientClipping: checked })} help="Caps gradient norms before the optimizer step." />{config.training.gradientClipping ? <FormField label="Clip value" help="Maximum gradient norm."><input className="text-input mono" aria-label="Gradient clip value" type="number" min={0.0001} step="0.1" value={config.training.gradientClipValue} onChange={(event) => updateTraining({ gradientClipValue: Number(event.target.value) })} /></FormField> : null}</div> : null}
        </div>
      </div>

      <div className="studio-visual">
        <div className="panel architecture-panel"><div className="panel-header"><div><div className="section-kicker">LIVE / ARCHITECTURE MAP</div><h2>Network shape</h2></div><span className="estimated-chip">{formatNumber(parameterCount, 0)} estimated params</span></div><div className="architecture-canvas"><Node label="Input" detail={inputFeatures ? `${inputFeatures} features · estimated` : 'pending dataset'} tone="input" />{config.model.hiddenLayers.map((size, index) => <LayerNode key={`${index}-${size}`} index={index} size={size} activation={activationLabels[config.model.activation]} dropout={config.model.dropout} batchNorm={config.model.batchNorm} />)}<Node label="Output" detail={dataset.profile?.classDistribution.length === 2 ? '1 logit · BCEWithLogitsLoss' : `${outputClasses} logits · CrossEntropyLoss`} tone="output" /></div><div className="architecture-footnote"><Info size={14} /><span>Large layers are summarized. Parameter count is an estimate until one-hot width is fitted on the training split.</span></div></div>
        <div className="panel explanation-panel"><div className="panel-header"><div><div className="section-kicker">WHY THIS MATTERS</div><h2>{activeExplanation?.definition ?? 'Choose a parameter'}</h2></div><Sparkles size={16} className="accent-icon" /></div><p>{activeExplanation?.technical}</p><div className="explanation-grid"><span>Starting range</span><strong>{activeExplanation?.range}</strong><span>Tradeoff</span><strong>{activeExplanation?.more}</strong></div><p className="field-help">These are educational starting points, not guaranteed optimal values.</p></div>
      </div>
    </div>
  </section>;
}

function ExplainField({ label, explainKey, selected, onSelect, children }: { label: string; explainKey: string; selected: string; onSelect: (key: string) => void; children: React.ReactNode }) {
  return <div className={`field explain-field ${selected === explainKey ? 'is-selected' : ''}`} onClick={() => onSelect(explainKey)}><span className="field-label">{label}<CircleHelp size={13} aria-hidden="true" /></span>{children}</div>;
}

function Node({ label, detail, tone }: { label: string; detail: string; tone: string }) { return <div className={`network-node network-${tone}`}><strong>{label}</strong><span>{detail}</span></div>; }

function LayerNode({ index, size, activation, dropout, batchNorm }: { index: number; size: number; activation: string; dropout: number; batchNorm: boolean }) { return <div className="layer-node"><div className="layer-node-bar"><span className="layer-node-index">H{index + 1}</span><strong>{size}</strong><span>neurons</span></div><div className="layer-node-meta"><span>{activation}</span>{dropout ? <span>drop {dropout.toFixed(2)}</span> : null}{batchNorm ? <span>BN</span> : null}</div></div>; }
