import { RefObject, useEffect } from 'react';

/**
 * Calls `onProgress(0..1)` while the element travels through the viewport.
 * `start`/`end` are viewport fractions (0 = top, 1 = bottom) where progress is 0 and 1.
 * Uses rAF + passive scroll listener (Lenis dispatches native scroll events, so it just works).
 */
export const useScrollProgress = (
  ref: RefObject<HTMLElement>,
  onProgress: (p: number, rect: DOMRect) => void,
  { start = 0.9, end = 0.2, enabled = true }: { start?: number; end?: number; enabled?: boolean } = {},
) => {
  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect(); const vh = window.innerHeight;
      const from = vh * start, to = vh * end - r.height * 0;           // top edge goes from `start` to `end`
      const p = Math.min(1, Math.max(0, (from - r.top) / (from - to + r.height)));
      onProgress(p, r);
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    return () => { window.removeEventListener('scroll', req); window.removeEventListener('resize', req); if (raf) cancelAnimationFrame(raf); };
  }, [ref, onProgress, start, end, enabled]);
};
