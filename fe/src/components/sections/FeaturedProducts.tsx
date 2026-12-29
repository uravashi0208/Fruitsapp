import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useProducts } from '../../hooks/useApi';
import { Section, SectionHeader, Reveal, Skeleton } from '../common';
import { ProductCard } from './ProductCard';
import { useTranslation } from 'react-i18next';

export const FeaturedProducts: React.FC<{ count?: number }> = ({ count = 7 }) => {
  const { t } = useTranslation();
  const { data, loading } = useProducts({ limit: count });
  const products = (data ?? []).slice(0, count);

  return (
    <Section className="vf-bg-surface">
      <SectionHeader eyebrow={t('home.featured.eyebrow')} title={t('home.featured.title')} center={false}
        description={t('home.featured.description')}
        action={<Link to="/shop" className="vf-link-arrow" data-cursor="Shop">{t('home.featured.viewAll')} <ArrowRight size={16} /></Link>} />
      <div className="vf-pgrid">
        {loading
          ? Array.from({ length: count }).map((_, i) => <Skeleton key={i} h={420} />)
          : products.map((p, i) => (
              <div key={p.id} className={i === 0 ? 'is-wide' : ''}><Reveal delay={(i % 4) * 90} className="h-100"><ProductCard product={p as any} wide={i === 0} /></Reveal></div>
            ))}
      </div>
    </Section>
  );
};
