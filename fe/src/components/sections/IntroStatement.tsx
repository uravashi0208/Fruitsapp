import React from 'react';
import { Section, Reveal } from '../common';
import { ScrollStatement } from '../motion/ScrollStatement';
import { Counter } from '../motion/Counter';
import { useTranslation } from 'react-i18next';

const STATS = [
  { to: 50, suffix: '+', key: 'farms' },
  { to: 24, suffix: 'h', key: 'harvest' },
  { to: 100, suffix: '%', key: 'organic' },
];

export const IntroStatement: React.FC = () => {
  const { t } = useTranslation();
  return (
  <Section>
    <span className="vf-eyebrow">{t('home.intro.eyebrow')}</span>
    <ScrollStatement className="mb-5 pb-lg-4">
      {t('home.intro.statement')}
    </ScrollStatement>
    <div className="row g-4 pt-4 border-top" style={{ borderColor: 'var(--vf-border)' }}>
      {STATS.map((s, i) => (
        <div key={s.key} className="col-md-4">
          <Reveal delay={i * 120}>
            <div className="vf-stat-num"><Counter to={s.to} suffix={s.suffix} /></div>
            <p className="vf-mono text-secondary mt-3 mb-0">{t(`home.intro.${s.key}`)}</p>
          </Reveal>
        </div>
      ))}
    </div>
  </Section>
  );
};
