import React from 'react';
import { Truck, Leaf, BadgeCheck, Headset } from 'lucide-react';
import { Section, Reveal } from '../common';
import { useTranslation } from 'react-i18next';

interface Feature { icon: React.ReactNode; title: string; desc: string }

const ICONS = { ship: Truck, fresh: Leaf, organic: BadgeCheck, support: Headset } as const;

/** One elegant card with hairline dividers. `overlap` floats it over the hero's bottom edge. */
export const FeaturesSection: React.FC<{ features?: Feature[]; overlap?: boolean }> = ({ features, overlap }) => {
  const { t } = useTranslation();
  const list: Feature[] = features ?? (Object.keys(ICONS) as (keyof typeof ICONS)[]).map((k) => {
    const Icon = ICONS[k];
    return { icon: <Icon size={24} strokeWidth={1.5} />, title: t(`features.${k}`), desc: t(`features.${k}Text`) };
  });
  return (
  <Section size="sm" className={overlap ? 'vf-overlap-top pb-0' : ''}>
    <Reveal>
      <div className="vf-card vf-shadow-md px-2 py-3">
        <div className="row g-0">
          {list.map((f, i) => (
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
};
