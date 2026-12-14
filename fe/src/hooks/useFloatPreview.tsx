import React, { useEffect, useRef } from 'react';

/** Image bubble that trails the cursor while hovering list rows. */
export const useFloatPreview = () => {
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const pos = useRef({ x: 0, y: 0, cx: 0, cy: 0, on: false });

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      const p = pos.current; p.x = e.clientX + 28; p.y = e.clientY - 120;
      if (!p.on) { p.cx = p.x; p.cy = p.y; p.on = true; }      // first move: appear at the cursor, don't fly in from the corner
    };
    const loop = () => {
      const p = pos.current; const b = box.current;
      p.cx += (p.x - p.cx) * 0.14; p.cy += (p.y - p.cy) * 0.14;
      if (b) { b.style.setProperty('--fx', `${p.cx}px`); b.style.setProperty('--fy', `${p.cy}px`); b.style.setProperty('--fr', `${(p.x - p.cx) * 0.04}deg`); }
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move, { passive: true }); raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);

  const show = (src: string) => { if (img.current) img.current.src = src; box.current?.classList.add('is-on'); };
  const hide = () => box.current?.classList.remove('is-on');
  const node = <div ref={box} className="vf-float-img" aria-hidden><img ref={img} alt="" /></div>;
  return { show, hide, node };
};
