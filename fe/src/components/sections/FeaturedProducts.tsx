import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useProducts } from '../../hooks/useApi';
import { Section, SectionHeader, Reveal, Skeleton } from '../common';
import { ProductCard } from './ProductCard';

export const FeaturedProducts: React.FC<{ count?: number }> = ({ count = 7 }) => {
  const { data, loading } = useProducts({ limit: count });
  const products = (data ?? []).slice(0, count);

  return (
    <Section className="vf-bg-surface">
      <SectionHeader eyebrow="Featured" title="Fresh from the *farm*" center={false}
        description="Hand-picked, sustainably grown and delivered at peak flavour."
        action={<Link to="/shop" className="vf-link-arrow" data-cursor="Shop">View all products <ArrowRight size={16} /></Link>} />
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
