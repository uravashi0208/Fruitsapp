import React, { useCallback, useRef } from 'react';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Moves its content vertically at a different speed than the page. Put an <img>/.vf-cover inside with class `vf-parallax-img`. */
export const Parallax: React.FC<{ children: React.ReactNode; amount?: number; className?: string; style?: React.CSSProperties }> = ({ children, amount = 70, className = '', style }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const on = useCallback((p: number) => { ref.current?.style.setProperty('--vf-py', `${(p - 0.5) * amount * 2}px`); }, [amount]);
  useScrollProgress(ref, on, { start: 1, end: 0, enabled: !reduced });
  return <div ref={ref} className={`position-relative overflow-hidden ${className}`} style={style}>{children}</div>;
};
