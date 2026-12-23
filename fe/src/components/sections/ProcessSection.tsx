import React from 'react';
import { Sprout, Package, Truck } from 'lucide-react';
import { Section, SectionHeader, Reveal } from '../common';

const STEPS = [
  { icon: <Sprout size={22} />,  title: 'Grown with care',   text: 'Certified partner farms grow every crop without synthetic pesticides.' },
  { icon: <Package size={22} />, title: 'Picked at dawn',    text: 'Harvested the same morning, sorted by hand and packed cold.' },
  { icon: <Truck size={22} />,   title: 'At your door',      text: 'Delivered within 24 hours — crisp, fragrant and ready to cook.' },
];

export const ProcessSection: React.FC = () => (
  <Section className="vf-bg-soft">
    <SectionHeader eyebrow="How it works" title="From *soil* to your table" center={false} className="mb-5 pb-lg-4" />
    <div className="row g-4">
      {STEPS.map((s, i) => (
        <div key={s.title} className="col-md-4">
          <Reveal delay={i * 160} className="h-100">
            <div className="h-100 pt-4" style={{ borderTop: '1px solid var(--vf-border)' }}>
              <div className="vf-step-num mb-4">0{i + 1}</div>
              <span className="vf-icon-box line mb-4">{s.icon}</span>
              <h3 className="mb-2 h4">{s.title}</h3>
              <p className="text-secondary mb-0">{s.text}</p>
            </div>
          </Reveal>
        </div>
      ))}
    </div>
  </Section>
);
