import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, LayoutGrid, List, SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import { Section, Button, EmptyState, Skeleton, Reveal, Fx, formatMoney } from '../components/common';
import { SplitText } from '../components/motion/SplitText';
import { ProductCard } from '../components/sections/ProductCard';
import { useShopFilters, CATEGORIES, SORT_OPTIONS } from '../hooks/useShopFilters';
import { useFloatPreview } from '../hooks/useFloatPreview';
import { resolveImage } from '../utils/image';
import { useTranslation } from 'react-i18next';

type View = 'gallery' | 'index';

const ShopPage: React.FC = () => {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const f = useShopFilters(params.get('category'));
  const [view, setView] = useState<View>('gallery');
  const [priceOpen, setPriceOpen] = useState(false);
  const preview = useFloatPreview();

  return (
    <div>
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="vf-dark position-relative overflow-hidden" style={{ paddingTop: '10rem', paddingBottom: '2.5rem', background: 'var(--vf-night) var(--vf-grad-night)' }}>
        <Fx glow grain />
        <div className="container position-relative" style={{ zIndex: 2 }}>
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-4">
            <div>
              <span className="vf-eyebrow vf-rise">{t('shop.eyebrow')}</span>
              <SplitText as="h1" className="vf-display text-white mb-0">{t('shop.title')}</SplitText>
            </div>
            <div className="text-end vf-rise" style={{ '--vf-delay': '500ms' } as React.CSSProperties}>
              <div className="vf-display vf-outline" style={{ fontSize: 'clamp(4rem, 12vw, 10rem)', lineHeight: .8, color: 'transparent', WebkitTextStroke: '1.5px rgba(239,234,220,.5)' }}>
                {f.loading ? '··' : String(f.total).padStart(2, '0')}
              </div>
              <span className="vf-mono text-secondary">{t('shop.inSeason')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Sticky filter bar ────────────────────────────── */}
      <div className="vf-filterbar">
        <div className="container">
          <div className="vf-filterbar-inner vf-dark">
            <div className="vf-pills" role="tablist" aria-label={t('shop.categories')}>
              {CATEGORIES.map((c) => (
                <button key={c} role="tab" aria-selected={f.category === c} className={`vf-pill ${f.category === c ? 'is-active' : ''}`} onClick={() => f.setCategory(c)}>
                  {t(`shop.cat.${c}`)}<small>{f.counts[c] ?? 0}</small>
                </button>
              ))}
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <label className="vf-search"><Search size={15} /><input className="form-control form-control-sm" placeholder={t('shop.search')} aria-label={t('shop.searchLabel')} value={f.search} onChange={(e) => f.setSearch(e.target.value)} /></label>
              <button className={`vf-pill border ${priceOpen || f.minPrice || f.maxPrice ? 'is-active' : ''}`} style={{ borderColor: 'var(--vf-border)' }} onClick={() => setPriceOpen((v) => !v)} aria-expanded={priceOpen}><SlidersHorizontal size={14} />{t('shop.price')}</button>
              <label className="form-check form-switch m-0 d-inline-flex align-items-center gap-2 small">
                <input type="checkbox" className="form-check-input" role="switch" checked={f.inStockOnly} onChange={(e) => f.setInStockOnly(e.target.checked)} />
                <span>{t('shop.inStockOnly')}</span>
              </label>
              <select className="form-select form-select-sm rounded-pill" style={{ width: 'auto' }} aria-label={t('shop.sortLabel')} value={f.sort} onChange={(e) => f.setSort(e.target.value)}>
                {SORT_OPTIONS.map((o) => <option key={o} value={o}>{t(`shop.sort.${o}`)}</option>)}
              </select>
              <div className="vf-seg" role="group" aria-label="View">
                <button className={view === 'gallery' ? 'is-active' : ''} onClick={() => setView('gallery')} aria-label="Gallery view" data-cursor="Grid"><LayoutGrid size={15} /></button>
                <button className={view === 'index' ? 'is-active' : ''} onClick={() => setView('index')} aria-label="Index view" data-cursor="List"><List size={15} /></button>
              </div>
            </div>
            {priceOpen && (
              <div className="w-100 d-flex flex-wrap align-items-center gap-2 pt-2 vf-rise">
                <span className="vf-mono text-secondary me-2">{t('shop.priceRange')}</span>
                <input type="number" className="form-control form-control-sm rounded-pill" style={{ width: 110 }} placeholder={t('shop.min')} value={f.minPrice} onChange={(e) => f.setMinPrice(e.target.value)} />
                <span className="text-secondary">—</span>
                <input type="number" className="form-control form-control-sm rounded-pill" style={{ width: 110 }} placeholder={t('shop.max')} value={f.maxPrice} onChange={(e) => f.setMaxPrice(e.target.value)} />
                {(f.minPrice || f.maxPrice) && <button className="btn btn-sm btn-link text-secondary" onClick={f.clearPrice}>{t('shop.clear')}</button>}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Results ──────────────────────────────────────── */}
      <Section size="sm" className="pb-5">
        {f.loading ? (
          <div className="vf-pgrid">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} h={420} />)}</div>
        ) : f.total === 0 ? (
          <div><EmptyState title={t('shop.nothing')} text={t('shop.nothingText')} /><div className="text-center"><Button variant="outline-primary" pill onClick={f.resetAll}>{t('shop.reset')}</Button></div></div>
        ) : view === 'gallery' ? (
          <div className="vf-pgrid">
            <h2 className="visually-hidden">Products</h2>
            {f.products.map((p, i) => (
              <div key={p.id} className={i % 7 === 0 ? 'is-wide' : ''}>
                <Reveal delay={(i % 4) * 80} className="h-100"><ProductCard product={p as any} wide={i % 7 === 0} /></Reveal>
              </div>
            ))}
          </div>
        ) : (
          <div role="list">
            {f.products.map((p, i) => (
              <Link key={p.id} role="listitem" to={`/product/${p.id}`} className="vf-index-row" data-cursor="View"
                    onMouseEnter={() => preview.show(resolveImage(p.image))} onMouseLeave={preview.hide}>
                <span className="vf-mono text-secondary">{String(i + 1).padStart(2, '0')}</span>
                <span className="vf-idx-name">{p.name}</span>
                <span className="d-none d-md-flex flex-column align-items-end"><span className="vf-mono text-secondary">{p.category}</span><b>{formatMoney(p.price)}</b></span>
                <span className="vf-icon-box vf-idx-arrow ms-auto"><ArrowUpRight size={18} /></span>
              </Link>
            ))}
            {preview.node}
          </div>
        )}

        {!f.loading && f.hasMore && (
          <div className="text-center mt-5 pt-3">
            <Button variant="outline-primary" size="lg" pill onClick={f.loadMore} data-cursor="More">{t('shop.loadMore')}</Button>
            <p className="vf-mono text-secondary mt-3 mb-0">{t('shop.showing', { shown: Math.min(f.visible, f.total), total: f.total })}</p>
          </div>
        )}
      </Section>
    </div>
  );
};

export default ShopPage;
