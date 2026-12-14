import React from 'react';

interface Props { grain?: boolean; vignette?: boolean; glow?: boolean; tint?: boolean }

/**
 * Cinematic overlays as real elements (no pseudo-element clashes).
 * Put <Fx/> inside a `position-relative` parent, AFTER any background images
 * and BEFORE the content. Content needs `position-relative` to sit above it.
 */
export const Fx: React.FC<Props> = ({ grain, vignette, glow, tint }) => (
  <>
    {tint     && <span className="vf-fx vf-fx-tint" aria-hidden />}
    {glow     && <span className="vf-fx vf-fx-glow" aria-hidden />}
    {vignette && <span className="vf-fx vf-fx-vignette" aria-hidden />}
    {grain    && <span className="vf-fx vf-fx-grain" aria-hidden />}
  </>
);
