import React from 'react';
import { Section, Reveal } from '../common';
import { ScrollStatement } from '../motion/ScrollStatement';
import { Counter } from '../motion/Counter';

const STATS = [
  { to: 50, suffix: '+', label: 'Certified partner farms' },
  { to: 24, suffix: 'h', label: 'From harvest to your door' },
  { to: 100, suffix: '%', label: 'Organic, no compromise' },
];

export const IntroStatement: React.FC = () => (
  <Section>
    <span className="vf-eyebrow">Why Vegefoods</span>
    <ScrollStatement className="mb-5 pb-lg-4">
      We partner with *certified* local farms, pick at dawn and deliver within a day — so every bite tastes like it was *grown* for you.
    </ScrollStatement>
    <div className="row g-4 pt-4 border-top" style={{ borderColor: 'var(--vf-border)' }}>
      {STATS.map((s, i) => (
        <div key={s.label} className="col-md-4">
          <Reveal delay={i * 120}>
            <div className="vf-stat-num"><Counter to={s.to} suffix={s.suffix} /></div>
            <p className="vf-mono text-secondary mt-3 mb-0">{s.label}</p>
          </Reveal>
        </div>
      ))}
    </div>
  </Section>
);
