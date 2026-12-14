import React from 'react';

interface BaseProps { label?: string; error?: string; hint?: string; className?: string }
type InputProps = BaseProps & React.InputHTMLAttributes<HTMLInputElement>;
type SelectProps = BaseProps & React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string | number; label: string }[] };
type TextAreaProps = BaseProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Wrap: React.FC<BaseProps & { id?: string; children: React.ReactNode }> = ({ label, error, hint, id, className = 'mb-3', children }) => (
  <div className={className}>
    {label && <label htmlFor={id} className="form-label small fw-medium">{label}</label>}
    {children}
    {hint && !error && <div className="form-text">{hint}</div>}
    {error && <div className="text-danger small mt-1">{error}</div>}
  </div>
);

export const Input: React.FC<InputProps> = ({ label, error, hint, className, ...p }) => (
  <Wrap label={label} error={error} hint={hint} id={p.id} className={className}>
    <input {...p} className={`form-control ${error ? 'is-invalid' : ''}`} />
  </Wrap>
);

export const Select: React.FC<SelectProps> = ({ label, error, hint, className, options, ...p }) => (
  <Wrap label={label} error={error} hint={hint} id={p.id} className={className}>
    <select {...p} className={`form-select ${error ? 'is-invalid' : ''}`}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </Wrap>
);

export const TextArea: React.FC<TextAreaProps> = ({ label, error, hint, className, ...p }) => (
  <Wrap label={label} error={error} hint={hint} id={p.id} className={className}>
    <textarea rows={4} {...p} className={`form-control ${error ? 'is-invalid' : ''}`} />
  </Wrap>
);
