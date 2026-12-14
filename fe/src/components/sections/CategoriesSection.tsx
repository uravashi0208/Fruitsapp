import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { HScroll } from '../motion/HScroll';
import { SplitText } from '../motion/SplitText';

interface Tile { label: string; hint: string; img: string; to: string }
const TILES: Tile[] = [
  { label: 'Fruits',     hint: 'Sun-ripened',     img: '/images/category-2.jpg', to: '/shop?category=fruits' },
  { label: 'Vegetables', hint: 'Farm to table',   img: '/images/category-1.jpg', to: '/shop?category=vegetables' },
  { label: 'Juices',     hint: 'Cold-pressed',    img: '/images/category-3.jpg', to: '/shop?category=juice' },
  { label: 'Dried',      hint: 'Naturally sweet', img: '/images/category-4.jpg', to: '/shop?category=dried' },
];

export const CategoriesSection: React.FC = () => (
  <section className="vf-dark" style={{ background: 'var(--vf-night)' }}>
    <HScroll header={
      <div className="container d-flex flex-wrap align-items-end justify-content-between gap-3 pt-5 pt-lg-0">
        <div><span className="vf-eyebrow">Shop by category</span><SplitText as="h2" className="vf-title mb-0">Pick your fresh *favourites*</SplitText></div>
        <Link to="/shop" className="vf-link-arrow" style={{ color: 'var(--vf-lime)' }}>View everything <ArrowRight size={16} /></Link>
      </div>
    }>
      {TILES.map((t, i) => (
        <Link key={t.label} to={t.to} className="vf-cat-card" data-cursor="Explore">
          <div className="vf-cat-img" style={{ backgroundImage: `url(${t.img})` }} />
          <span className="vf-cat-num">0{i + 1}</span>
          <div className="vf-cat-meta">
            <div><span className="vf-mono d-block opacity-75 mb-1">{t.hint}</span><h3 className="text-white fs-1 mb-0">{t.label}</h3></div>
            <span className="vf-cat-go"><ArrowRight size={20} /></span>
          </div>
        </Link>
      ))}
      <div className="vf-cat-card is-promo d-flex flex-column justify-content-between p-4" style={{ background: 'var(--vf-lime)', color: 'var(--vf-ink)' }}>
        <span className="vf-mono">New season</span>
        <div><h3 className="fs-1 mb-3" style={{ color: 'var(--vf-ink)' }}>The Fresh <em style={{ color: 'var(--vf-ink)' }}>Harvest</em> Box</h3><Link to="/shop" className="vf-link-arrow" style={{ color: 'var(--vf-ink)' }}>Shop the box <ArrowRight size={16} /></Link></div>
      </div>
    </HScroll>
  </section>
);
