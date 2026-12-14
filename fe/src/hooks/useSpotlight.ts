import React from 'react';

/** Mouse-follow spotlight + subtle 3D tilt for cards. Spread the returned props on the card element. */
export const useSpotlight = (tilt = 5) => ({
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget; const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${px * 100}%`); el.style.setProperty('--my', `${py * 100}%`);
    el.style.setProperty('--vf-ry', `${(px - 0.5) * tilt}deg`); el.style.setProperty('--vf-rx', `${-(py - 0.5) * tilt}deg`);
  },
  onPointerLeave: (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty('--vf-rx', '0deg'); e.currentTarget.style.setProperty('--vf-ry', '0deg'); },
});
