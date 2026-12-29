import React, { useEffect, useState } from 'react';
import { useTestimonials } from '../../hooks/useApi';
import { Section, SectionHeader, Rating, Skeleton } from '../common';
import { resolveImage } from '../../utils/image';
import { useTranslation } from 'react-i18next';

export const TestimonialsSection: React.FC<{ count?: number }> = ({ count = 3 }) => {
  const { t: tr } = useTranslation();
  const { data, loading } = useTestimonials();
  const items = (data ?? []).slice(0, count);
  const [i, setI] = useState(0);

  useEffect(() => {
    if (items.length < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % items.length), 7000);
    return () => clearInterval(id);
  }, [items.length]);

  return (
    <Section className="vf-dark">
      <SectionHeader eyebrow={tr('home.testimonials.eyebrow')} title={tr('home.testimonials.title')} center={false} />
      {loading || !items.length ? <Skeleton h={260} /> : (
        <div className="row g-5 align-items-end">
          <div className="col-lg-8">
            <div className="vf-quote-stage">
              {items.map((t, k) => (
                <figure key={t.id} className={`vf-quote-item mb-0 ${k === i ? 'is-active' : ''}`} aria-hidden={k !== i}>
                  <span className="vf-quote-mark" aria-hidden>“</span>
                  <blockquote className="vf-quote-big text-white mb-4">{t.message}</blockquote>
                  <figcaption className="d-flex align-items-center gap-3">
                    <img src={resolveImage(t.avatar, '/images/person_1.jpg')} alt="" className="rounded-circle" width={56} height={56} style={{ objectFit: 'cover' }} />
                    <div><b className="d-block text-white">{t.name}</b><small className="text-secondary">{t.position}</small></div>
                    <Rating value={t.rating} size={13} />
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
          <div className="col-lg-4">
            <div className="d-grid gap-2">
              {items.map((t, k) => (
                <button key={t.id} onClick={() => setI(k)} className={`d-flex align-items-center gap-3 p-3 text-start text-white border rounded-4 `}
                        style={{ background: k === i ? 'rgba(200,242,90,.1)' : 'transparent', borderColor: k === i ? 'var(--vf-lime)' : 'var(--vf-border)', transition: 'all .5s var(--vf-ease)' }}>
                  <img src={resolveImage(t.avatar, '/images/person_1.jpg')} alt="" className={`rounded-circle ${k === i ? '' : 'opacity-50'}`} width={44} height={44} style={{ objectFit: 'cover' }} />
                  <span><b className="d-block">{t.name}</b><small className="text-secondary">{t.position}</small></span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </Section>
  );
};
