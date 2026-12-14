import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Pinned horizontal scroller: vertical scrolling drives the track sideways.
 *
 * The outer block is exactly  (sticky content height + horizontal travel)  tall, so the pin lasts
 * only as long as the cards need to slide — no empty screens before/after.
 * Below 992px (or reduced motion) it becomes a native swipeable row (CSS).
 */
export const HScroll: React.FC<{ header?: React.ReactNode; children: React.ReactNode }> = ({ header, children }) => {
  const outer = useRef<HTMLDivElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [height, setHeight] = useState<number | undefined>();
  const dims = useRef({ travel: 0, top: 0 });

  const measure = useCallback(() => {
    const t = track.current, s = sticky.current; if (!t || !s) return;
    if (window.innerWidth < 992 || reduced) { setHeight(undefined); dims.current.travel = 0; return; }
    const travel = Math.max(0, t.scrollWidth - window.innerWidth);
    dims.current = { travel, top: parseFloat(getComputedStyle(s).top) || 0 };
    setHeight(s.offsetHeight + travel);
  }, [reduced]);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    if (sticky.current) ro.observe(sticky.current);
    window.addEventListener('resize', measure);
    const imgs = Array.from(track.current?.querySelectorAll('img') ?? []); imgs.forEach((i) => i.addEventListener('load', measure));
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); imgs.forEach((i) => i.removeEventListener('load', measure)); };
  }, [measure]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const o = outer.current, t = track.current; if (!o || !t) return;
      const { travel, top } = dims.current;
      if (!travel) { t.style.setProperty('--vf-tx', '0px'); return; }
      const scrolled = top - o.getBoundingClientRect().top;          // how far the pinned block has travelled
      const p = Math.min(1, Math.max(0, scrolled / travel));
      t.style.setProperty('--vf-tx', `${-p * travel}px`);
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    return () => { window.removeEventListener('scroll', req); window.removeEventListener('resize', req); if (raf) cancelAnimationFrame(raf); };
  }, [height]);

  return (
    <div ref={outer} className="vf-hscroll" style={{ height }}>
      <div ref={sticky} className="vf-hscroll-sticky">
        {header}
        <div ref={track} className="vf-hscroll-track">{children}</div>
      </div>
    </div>
  );
};
