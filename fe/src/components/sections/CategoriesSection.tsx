import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { HScroll } from '../motion/HScroll';
import { SplitText } from '../motion/SplitText';
import { emphasis } from '../../utils/emphasis';
import { useTranslation } from 'react-i18next';

interface Tile { key: string; img: string; to: string }
const TILES: Tile[] = [
  { key: 'fruits',     img: '/images/category-2.jpg', to: '/shop?category=fruits' },
  { key: 'vegetables', img: '/images/category-1.jpg', to: '/shop?category=vegetables' },
  { key: 'juice',      img: '/images/category-3.jpg', to: '/shop?category=juice' },
  { key: 'dried',      img: '/images/category-4.jpg', to: '/shop?category=dried' },
];

export const CategoriesSection: React.FC = () => {
  const { t } = useTranslation();
  return (
  <section className="vf-dark" style={{ background: 'var(--vf-night)' }}>
    <HScroll header={
      <div className="container d-flex flex-wrap align-items-end justify-content-between gap-3 pt-5 pt-lg-0">
        <div><span className="vf-eyebrow">{t('home.cats.eyebrow')}</span><SplitText as="h2" className="vf-title mb-0">{t('home.cats.title')}</SplitText></div>
        <Link to="/shop" className="vf-link-arrow" style={{ color: 'var(--vf-lime)' }}>{t('home.cats.viewAll')} <ArrowRight size={16} /></Link>
      </div>
    }>
      {TILES.map((tile, i) => (
        <Link key={tile.key} to={tile.to} className="vf-cat-card" data-cursor={t('home.cats.explore')}>
          <div className="vf-cat-img" style={{ backgroundImage: `url(${tile.img})` }} />
          <span className="vf-cat-num">0{i + 1}</span>
          <div className="vf-cat-meta">
            <div><span className="vf-mono d-block opacity-75 mb-1">{t(`home.cats.${tile.key}Hint`)}</span><h3 className="text-white fs-1 mb-0">{t(`home.cats.${tile.key}`)}</h3></div>
            <span className="vf-cat-go"><ArrowRight size={20} /></span>
          </div>
        </Link>
      ))}
      <div className="vf-cat-card is-promo d-flex flex-column justify-content-between p-4" style={{ background: 'var(--vf-lime)', color: 'var(--vf-ink)' }}>
        <span className="vf-mono">{t('home.cats.newSeason')}</span>
        <div><h3 className="fs-1 mb-3" style={{ color: 'var(--vf-ink)' }}>{emphasis(t('home.cats.box'))}</h3><Link to="/shop" className="vf-link-arrow" style={{ color: 'var(--vf-ink)' }}>{t('home.cats.shopBox')} <ArrowRight size={16} /></Link></div>
      </div>
    </HScroll>
  </section>
  );
};
