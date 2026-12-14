import React from 'react';
import { Minus, Plus } from 'lucide-react';

interface Props { value: number; min?: number; max?: number; onChange: (n: number) => void; size?: 'sm' | 'md' }

export const QuantityStepper: React.FC<Props> = ({ value, min = 1, max = 99, onChange, size = 'md' }) => (
  <div className={`input-group ${size === 'sm' ? 'input-group-sm' : ''}`} style={{ width: size === 'sm' ? 110 : 140 }}>
    <button type="button" className="btn btn-outline-primary" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label="Decrease"><Minus size={14} /></button>
    <input className="form-control text-center px-0" value={value} readOnly aria-label="Quantity" />
    <button type="button" className="btn btn-outline-primary" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Increase"><Plus size={14} /></button>
  </div>
);
