import React from 'react';
import { Section, Reveal } from '../common';

export const PartnersSection: React.FC<{ count?: number }> = ({ count = 5 }) => (
  <Section size="sm">
    <div className="row g-4 align-items-center justify-content-center">
      {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
        <div key={n} className="col-4 col-md">
          <Reveal delay={n * 100} className="text-center">
            <img src={`/images/partner-${n}.png`} alt={`Partner ${n}`} className="opacity-50" style={{ maxHeight: 56, filter: 'grayscale(1)' }}
                 onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          </Reveal>
        </div>
      ))}
    </div>
  </Section>
);
