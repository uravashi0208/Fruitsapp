import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Fx } from './Fx';
import { SplitText } from '../motion/SplitText';
import { Parallax } from '../motion/Parallax';

interface Props { title: string; subtitle?: string; bg?: string; breadcrumbs?: { label: string; to?: string }[] }

/** Inner-page banner: parallax photo + night scrim + giant kinetic title. Wrap titles in *asterisks* to accent a word. */
export const PageHero: React.FC<Props> = ({ title, subtitle, bg = '/images/bg_1.jpg', breadcrumbs = [] }) => {
  const { t } = useTranslation();
  return (
  <section className="vf-dark position-relative overflow-hidden d-flex align-items-end" style={{ minHeight: 440, paddingBlock: '9.5rem 3.5rem', background: 'var(--vf-ink)' }}>
    <Parallax className="position-absolute top-0 start-0 w-100 h-100" amount={50}>
      <div className="vf-cover vf-hero-photo vf-parallax-img w-100 h-100" style={{ '--vf-img': `url(${bg})` } as React.CSSProperties} />
    </Parallax>
    <div className="position-absolute top-0 start-0 w-100 h-100" style={{ background: 'var(--vf-grad-scrim)' }} />
    <Fx tint grain vignette glow />
    <div className="container position-relative" style={{ zIndex: 2 }}>
      <nav className="vf-mono mb-4 vf-rise text-white" aria-label="breadcrumb">
        <Link to="/" className="text-white text-decoration-none opacity-75">{t('common.home')}</Link>
        {breadcrumbs.map((b, i) => (
          <span key={i}><span className="mx-2" style={{ color: 'var(--vf-lime)' }}>/</span>{b.to ? <Link to={b.to} className="text-white text-decoration-none opacity-75">{b.label}</Link> : <span>{b.label}</span>}</span>
        ))}
      </nav>
      <SplitText as="h1" className="vf-h1 text-white mb-0">{title}</SplitText>
      {subtitle && <p className="mt-4 mb-0 vf-rise text-white opacity-75 vf-narrow mx-0" style={{ '--vf-delay': '400ms', maxWidth: 520 } as React.CSSProperties}>{subtitle}</p>}
    </div>
  </section>
  );
};
