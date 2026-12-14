import React, { useEffect, useState } from 'react';
import { Section, Reveal, Button, Fx } from '../common';
import { SplitText } from '../motion/SplitText';
import { Magnetic } from '../motion/Magnetic';
import { Parallax } from '../motion/Parallax';

const useCountdown = (daysAhead = 3) => {
  const [time, setTime] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    const target = new Date();
    target.setDate(target.getDate() + daysAhead);
    target.setHours(23, 59, 59);
    const tick = () => {
      const d = target.getTime() - Date.now();
      if (d <= 0) return;
      setTime({ days: Math.floor(d / 864e5), hours: Math.floor((d % 864e5) / 36e5), minutes: Math.floor((d % 36e5) / 6e4), seconds: Math.floor((d % 6e4) / 1e3) });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [daysAhead]);
  return time;
};

interface Props { bg?: string; productName?: string; originalPrice?: string; dealPrice?: string; description?: string }

export const DealOfTheDay: React.FC<Props> = ({
  bg = '/images/image_6.jpg', productName = 'The Harvest Bowl', originalPrice = '$10', dealPrice = '$5',
  description = 'Fresh, organic produce at unbeatable prices — only for a limited time.',
}) => {
  const t = useCountdown();
  const units = [['Days', t.days], ['Hours', t.hours], ['Min', t.minutes], ['Sec', t.seconds]] as const;

  return (
    <section className="vf-dark position-relative overflow-hidden" style={{ background: 'var(--vf-ink)' }}>
      <Parallax className="position-absolute top-0 start-0 w-100 h-100" amount={80}>
        <div className="vf-cover vf-hero-photo vf-parallax-img w-100 h-100" style={{ '--vf-img': `url(${bg})` } as React.CSSProperties} />
      </Parallax>
      <div className="position-absolute top-0 start-0 w-100 h-100" style={{ background: 'var(--vf-grad-side)' }} />
      <Fx tint grain vignette glow />
      <Section>
        <div className="row align-items-center">
          <div className="col-lg-7">
            <Reveal>
              <span className="vf-eyebrow">Deal of the day</span>
              <div className="vf-display text-white vf-outline mb-0" style={{ fontSize: 'clamp(6rem, 22vw, 17rem)', lineHeight: .8 }}>50%</div>
              <SplitText as="h2" className="vf-title text-white mt-4 mb-3">{`${productName.split(' ').slice(0, -1).join(' ')} *${productName.split(' ').slice(-1)}*`}</SplitText>
              <p className="text-white opacity-75 mb-4" style={{ maxWidth: 440 }}>{description}</p>
              <p className="mb-4 d-flex align-items-baseline gap-3 text-white">
                <span className="vf-stat-num">{dealPrice}</span><del className="opacity-50 fs-4">{originalPrice}</del>
              </p>
              <div className="d-flex flex-wrap gap-2 mb-5">
                {units.map(([label, n]) => <div key={label} className="vf-glass vf-timer-unit text-white"><b>{String(n).padStart(2, '0')}</b><small>{label}</small></div>)}
              </div>
              <Magnetic><Button to="/shop" size="lg" data-cursor="Grab">Grab the deal</Button></Magnetic>
            </Reveal>
          </div>
        </div>
      </Section>
    </section>
  );
};
