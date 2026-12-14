import React from 'react';

/** Endless scrolling band. `big` = giant alternating solid/outline headline type; default = small ticker. */
export const Marquee: React.FC<{ items: string[]; big?: boolean; className?: string; reverse?: boolean }> = ({ items, big, className = '', reverse }) => (
  <div className={`vf-marquee ${big ? '' : 'vf-marquee-sm'} ${className}`} aria-hidden="true">
    <div className="vf-marquee-track" style={reverse ? { animationDirection: 'reverse' } : undefined}>
      {[...items, ...items, ...items, ...items].map((t, i) => <span key={i} className={`vf-marquee-item ${big && i % 2 ? 'is-outline' : ''}`}>{t}</span>)}
    </div>
  </div>
);
