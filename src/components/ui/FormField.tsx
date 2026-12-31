import type { ReactNode } from 'react';

export function FormField({ label, help, children, className = '' }: { label: string; help?: string; children: ReactNode; className?: string }) {
  return <div className={`field ${className}`.trim()}><span className="field-label">{label}</span>{children}{help ? <span className="field-help">{help}</span> : null}</div>;
}

export function SwitchField({ label, checked, onChange, help, disabled = false }: { label: string; checked: boolean; onChange: (checked: boolean) => void; help?: string; disabled?: boolean }) {
  return <div className="field switch-field"><span className="field-label">{label}</span><label className="switch-row"><input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} /><span className="switch-track" /><span>{checked ? 'Enabled' : 'Disabled'}</span></label>{help ? <span className="field-help">{help}</span> : null}</div>;
}
