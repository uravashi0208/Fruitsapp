import React from 'react';
import { Sprout, Package, Truck } from 'lucide-react';
import { Section, SectionHeader, Reveal } from '../common';
import { useTranslation } from 'react-i18next';

const STEPS = [
  { icon: <Sprout size={22} />,  k: 's1' },
  { icon: <Package size={22} />, k: 's2' },
  { icon: <Truck size={22} />,   k: 's3' },
];

export const ProcessSection: React.FC = () => {
  const { t } = useTranslation();
  return (
  <Section className="vf-bg-soft">
    <SectionHeader eyebrow={t('home.process.eyebrow')} title={t('home.process.title')} center={false} className="mb-5 pb-lg-4" />
    <div className="row g-4">
      {STEPS.map((s, i) => (
        <div key={s.k} className="col-md-4">
          <Reveal delay={i * 160} className="h-100">
            <div className="h-100 pt-4" style={{ borderTop: '1px solid var(--vf-border)' }}>
              <div className="vf-step-num mb-4">0{i + 1}</div>
              <span className="vf-icon-box line mb-4">{s.icon}</span>
              <h3 className="mb-2 h4">{t(`home.process.${s.k}`)}</h3>
              <p className="text-secondary mb-0">{t(`home.process.${s.k}t`)}</p>
            </div>
          </Reveal>
        </div>
      ))}
    </div>
  </Section>
  );
};
