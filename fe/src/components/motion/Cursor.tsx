import React, { useEffect, useRef } from 'react';

/**
 * Custom dot + ring cursor (desktop mouse only).
 * Add data-cursor="View" to any element to turn the ring into a labelled lime bubble.
 */
export const Cursor: React.FC = () => {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return;
    const root = document.querySelector('.vf-store'); root?.classList.add('has-cursor');
    let x = 0, y = 0, rx = 0, ry = 0, raf = 0, shown = false;
    const d = dot.current!, r = ring.current!;
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      if (!shown) { shown = true; rx = x; ry = y; d.classList.add('is-on'); r.classList.add('is-on'); }
      d.style.transform = `translate3d(${x}px,${y}px,0)`;
      const t = (e.target as HTMLElement)?.closest?.('a,button,[data-cursor],input,select,textarea,label') as HTMLElement | null;
      const label = t?.getAttribute?.('data-cursor');
      r.classList.toggle('is-hover', !!t && !label);
      r.classList.toggle('is-label', !!label);
      r.textContent = label || '';
    };
    const loop = () => { rx += (x - rx) * 0.17; ry += (y - ry) * 0.17; r.style.transform = `translate3d(${rx}px,${ry}px,0)`; raf = requestAnimationFrame(loop); };
    const leave = () => { shown = false; d.classList.remove('is-on'); r.classList.remove('is-on'); };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); root?.classList.remove('has-cursor'); };
  }, []);

  return (<><div ref={dot} className="vf-cursor" aria-hidden /><div ref={ring} className="vf-cursor-ring" aria-hidden /></>);
};
