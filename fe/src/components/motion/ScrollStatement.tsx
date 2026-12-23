import React, { useCallback, useRef, useState } from 'react';
import { useScrollProgress } from '../../hooks/useScrollProgress';

/** Big paragraph whose words light up one by one as you scroll. *word* = accent word. */
export const ScrollStatement: React.FC<{ children: string; className?: string }> = ({ children, className = '' }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = children.split(/\s+/).filter(Boolean);
  const [lit, setLit] = useState(0);
  const on = useCallback((p: number) => setLit(Math.round(Math.min(1, p * 1.35) * words.length)), [words.length]);
  useScrollProgress(ref, on, { start: 0.85, end: 0.25 });
  return (
    <p ref={ref} className={`vf-statement ${className}`}>
      <span className="visually-hidden">{children.replace(/\*/g, '')}</span>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true" className={`vf-sw ${i < lit ? 'is-lit' : ''} ${w.includes('*') ? 'is-key' : ''}`}>{w.replace(/\*/g, '')}{' '}</span>
      ))}
    </p>
  );
};
