import React, { useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Wrapper whose child is gently pulled toward the cursor. */
export const Magnetic: React.FC<{ children: React.ReactNode; strength?: number; className?: string }> = ({ children, strength = 0.28, className = '' }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const move = (e: React.PointerEvent) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const el = ref.current!; const r = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * strength}px, ${(e.clientY - (r.top + r.height / 2)) * strength}px)`;
  };
  const leave = () => { if (ref.current) ref.current.style.transform = ''; };
  return <span ref={ref} className={`vf-magnetic ${className}`} onPointerMove={move} onPointerLeave={leave}>{children}</span>;
};
