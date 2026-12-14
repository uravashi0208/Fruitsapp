import React, { useEffect, useState } from 'react';
import { useReveal } from '../../hooks/useReveal';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Counts up to `to` once visible. */
export const Counter: React.FC<{ to: number; suffix?: string; duration?: number }> = ({ to, suffix = '', duration = 1800 }) => {
  const { ref, seen } = useReveal<HTMLSpanElement>(0.5);
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (reduced) { setN(to); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(Math.round(to * (p === 1 ? 1 : 1 - Math.pow(2, -10 * p))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, to, duration, reduced]);
  return <span ref={ref}>{n}{suffix && <sup>{suffix}</sup>}</span>;
};
