import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Truck } from 'lucide-react';
import { Button, IconBox, Fx } from '../common';
import { SplitText } from '../motion/SplitText';
import { Magnetic } from '../motion/Magnetic';
import { resolveImage } from '../../utils/image';
import { useTranslation } from 'react-i18next';

export interface SlideData {
  id?: string; image?: string; bg?: string; title: string;
  subtitle?: string; sub?: string; buttonText?: string; buttonLink?: string;
}
interface Props { slides: SlideData[]; loading?: boolean; interval?: number }

/** "Last word" becomes the serif accent: "Taste the Freshest Harvest" → "Taste the Freshest *Harvest*". */
const accentLast = (t: string) => t.replace(/(\S+)\s*$/, '*$1*');

export const HeroSlider: React.FC<Props> = ({ slides, loading = false, interval = 6500 }) => {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const go = (n: number) => setIndex((n + slides.length) % slides.length);

  useEffect(() => {
    if (slides.length < 2) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % slides.length), interval);
    return () => clearTimeout(id);
  }, [index, slides.length, interval]);

  if (loading || !slides.length) return <div className="vf-skeleton rounded-0" style={{ height: '100svh', minHeight: 640 }} />;

  const current = slides[index];
  const sub = current.subtitle || current.sub;
  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <section className="vf-hero vf-dark">
      {slides.map((s, i) => (
        <div key={s.id || i} className={`vf-hero-slide ${i === index ? 'is-active' : ''}`}>
          <div className={`vf-cover vf-hero-photo w-100 h-100 ${i === index ? 'vf-kenburns' : ''}`} style={{ '--vf-img': `url(${resolveImage(s.image || s.bg, '/images/bg_1.jpg')})` } as React.CSSProperties} />
          <div className="position-absolute top-0 start-0 w-100 h-100" style={{ background: 'var(--vf-grad-side)' }} />
          <div className="position-absolute top-0 start-0 w-100 h-100" style={{ background: 'var(--vf-grad-scrim)', opacity: .55 }} />
        </div>
      ))}
      <Fx tint glow vignette grain />

      <div className="container position-relative h-100 d-flex align-items-center" style={{ zIndex: 2 }}>
        <div key={index} style={{ maxWidth: 1100, paddingTop: '4rem' }}>
          {sub && <span className="vf-eyebrow vf-rise">{sub}</span>}
          <SplitText as="h1" className="vf-display text-white mb-5">{accentLast(current.title)}</SplitText>
          <div className="d-flex flex-wrap align-items-center gap-3 vf-rise" style={{ '--vf-delay': '600ms' } as React.CSSProperties}>
            <Magnetic><Button to={current.buttonLink || '/shop'} size="lg" variant="primary" data-cursor="Go">{current.buttonText || t('hero.shopHarvest')}</Button></Magnetic>
            <Magnetic><Button to="/about" size="lg" variant="glass">{t('hero.ourStory')}</Button></Magnetic>
          </div>
        </div>
      </div>

      <div className="vf-hero-chip vf-glass d-none d-lg-flex align-items-center gap-3 text-white vf-rise" style={{ '--vf-delay': '900ms' } as React.CSSProperties}>
        <span className="vf-icon-box brand sm"><Truck size={16} /></span>
        <div className="lh-sm"><b className="d-block">{t('hero.freeDelivery')}</b><small className="opacity-75">{t('hero.freeDeliveryText')}</small></div>
      </div>

      <div className="vf-hero-foot">
        <div className="container d-flex align-items-end justify-content-between gap-4">
          <div className="d-flex align-items-center gap-4">
            <span className="vf-scroll-cue d-none d-md-inline-flex"><i /> {t('hero.scroll')}</span>
            {slides.length > 1 && (
              <div className="d-flex align-items-center gap-3 text-white">
                <span className="vf-mono">{pad(index + 1)} <span style={{ color: 'var(--vf-lime)' }}>/</span> {pad(slides.length)}</span>
                <div className="vf-progress" style={{ '--vf-interval': `${interval}ms` } as React.CSSProperties}>
                  {slides.map((_, i) => <button key={`${i}-${i === index ? index : ''}`} className={i === index ? 'is-active' : i < index ? 'is-done' : ''} onClick={() => setIndex(i)} aria-label={t('hero.goToSlide', { n: i + 1 })} />)}
                </div>
              </div>
            )}
          </div>
          {slides.length > 1 && (
            <div className="d-none d-md-flex gap-2">
              <IconBox onClick={() => go(index - 1)} label={t('hero.prev')} className="vf-glass"><ChevronLeft size={20} /></IconBox>
              <IconBox onClick={() => go(index + 1)} label={t('hero.next')} className="vf-glass"><ChevronRight size={20} /></IconBox>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
