import React from 'react';
import { Truck, Leaf, BadgeCheck, Headset } from 'lucide-react';
import { Section, Reveal } from '../common';

interface Feature { icon: React.ReactNode; title: string; desc: string }

const DEFAULT_FEATURES: Feature[] = [
  { icon: <Truck size={24} strokeWidth={1.5} />,      title: 'Free Shipping',    desc: 'On orders over $100' },
  { icon: <Leaf size={24} strokeWidth={1.5} />,       title: 'Always Fresh',     desc: 'Picked & packed daily' },
  { icon: <BadgeCheck size={24} strokeWidth={1.5} />, title: 'Certified Organic', desc: 'Farm-verified quality' },
  { icon: <Headset size={24} strokeWidth={1.5} />,    title: '24/7 Support',     desc: "We're here to help" },
];

/** One elegant card with hairline dividers. `overlap` floats it over the hero's bottom edge. */
export const FeaturesSection: React.FC<{ features?: Feature[]; overlap?: boolean }> = ({ features = DEFAULT_FEATURES, overlap }) => (
  <Section size="sm" className={overlap ? 'vf-overlap-top pb-0' : ''}>
    <Reveal>
      <div className="vf-card vf-shadow-md px-2 py-3">
        <div className="row g-0">
          {features.map((f, i) => (
            <div key={f.title} className={`col-6 col-lg-3 ${i > 0 ? 'border-start-lg' : ''}`} style={i > 0 ? { borderLeft: '1px solid var(--vf-border)' } : undefined}>
              <div className="d-flex align-items-center gap-3 p-3 p-lg-4 h-100">
                <span className="vf-icon-box line">{f.icon}</span>
                <div><h3 className="mb-0 fs-6">{f.title}</h3><small className="text-secondary">{f.desc}</small></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Reveal>
  </Section>
);
