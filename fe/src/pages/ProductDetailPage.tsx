/**
 * src/pages/ProductDetailPage.tsx — product page on the shared design system (Bootstrap + vf- components).
 */
import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShoppingCart, Heart, Share2, Truck, RefreshCw, BadgeCheck, AlertCircle } from 'lucide-react';
import { PageHero, Section, Button, Rating, Price, QuantityStepper, Skeleton, EmptyState } from '../components/common';
import { ProductCard } from '../components/sections/ProductCard';
import { NewsletterSection } from '../components/sections/NewsletterSection';
import { ReviewForm, ReviewList } from '../components/product/Reviews';
import { useProduct, useProducts } from '../hooks/useApi';
import { ApiProduct } from '../api/storefront';
import { useCart, useWishlist } from '../hooks/useCart';
import { useAppDispatch } from '../store';
import { addToCart, isInStock } from '../store/cartSlice';
import { showToast } from '../store/uiSlice';
import { Product } from '../types';
import { resolveImage } from '../utils/image';
import { useTranslation } from 'react-i18next';

const LOW_STOCK = 5;

const toCartProduct = (p: ApiProduct): Product => ({
  id: p.id as any, name: p.name, category: p.category as any, price: p.price, originalPrice: p.originalPrice, discount: p.discount,
  image: p.image, description: p.description, stock: p.stock, badge: p.badge, isNew: p.isNew, rating: p.rating, reviews: p.reviews, status: p.status as any,
});

const PERKS = [
  { icon: Truck, text: 'Free shipping on orders over $100' },
  { icon: RefreshCw, text: 'Fresh guarantee — refund within 24 hours' },
  { icon: BadgeCheck, text: 'Certified organic where marked' },
];

/** Gallery with a local fallback image (never a remote placeholder, never an error loop). */
const Gallery: React.FC<{ images: string[]; name: string; badge?: React.ReactNode }> = ({ images, name, badge }) => {
  const { t: tt } = useTranslation();
  const [active, setActive] = useState(0);
  const fallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const t = e.currentTarget;
    if (!t.dataset.fb) { t.dataset.fb = '1'; t.src = '/images/image_1.jpg'; }
  };
  return (
    <div>
      <div className="position-relative vf-rounded overflow-hidden border bg-body-tertiary">
        <img src={resolveImage(images[active])} alt={name} onError={fallback} className="w-100 d-block" style={{ aspectRatio: '4 / 3', objectFit: 'cover' }} />
        {badge && <span className="position-absolute top-0 start-0 m-3">{badge}</span>}
      </div>
      {images.length > 1 && (
        <div className="d-flex gap-2 mt-3" role="group" aria-label={tt('pd.images')}>
          {images.map((src, i) => (
            <button key={src + i} type="button" onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} aria-pressed={i === active}
              className={`p-0 border-2 vf-rounded overflow-hidden bg-transparent ${i === active ? 'border border-primary' : 'border border-transparent'}`} style={{ width: 76, height: 76 }}>
              <img src={resolveImage(src)} alt="" onError={fallback} width={76} height={76} style={{ objectFit: 'cover' }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const ProductDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { data: product, loading, error } = useProduct(id ?? null);
  const { data: allProducts } = useProducts({ limit: 20 });
  const [qty, setQty] = useState(1);
  const [reviewKey, setReviewKey] = useState(0);
  const dispatch = useAppDispatch();
  const { items } = useCart();
  const { isWishlisted, toggle } = useWishlist();

  if (loading) {
    return (
      <div>
        <PageHero title={t('pd.loading')} breadcrumbs={[{ label: t('pd.shop'), to: '/shop' }]} />
        <Section>
          <div className="row g-5" aria-busy="true">
            <div className="col-md-6"><Skeleton h={420} /></div>
            <div className="col-md-6 d-grid gap-3 align-content-start">
              <Skeleton w="40%" /><Skeleton h={34} w="80%" /><Skeleton w="30%" h={20} /><Skeleton h={90} /><Skeleton h={48} />
            </div>
          </div>
        </Section>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div>
        <PageHero title={t('pd.notFound')} breadcrumbs={[{ label: t('pd.shop'), to: '/shop' }]} />
        <Section><EmptyState icon={<AlertCircle size={32} />} title={t('pd.notFoundTitle')} text={t('pd.notFoundText')} actionLabel={t('pd.backShop')} actionTo="/shop" /></Section>
      </div>
    );
  }

  const cartProduct = toCartProduct(product);
  const inStock = isInStock(cartProduct);
  const stock = product.stock ?? 0;
  const lowStock = inStock && stock > 0 && stock <= LOW_STOCK;
  const inCart = items.find((i) => i.id === cartProduct.id)?.quantity ?? 0;
  const room = Math.max(0, (product.stock ?? 99) - inCart);   // how many more can still be added
  const wished = isWishlisted(cartProduct.id);
  const gallery = Array.from(new Set([product.image, ...(((product as any).images as string[]) || [])].filter(Boolean)));
  const related = (allProducts ?? []).filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4).map(toCartProduct);

  const badge = !inStock ? <span className="badge text-bg-danger px-3 py-2">{t('pd.outOfStock')}</span>
    : lowStock ? <span className="badge text-bg-danger px-3 py-2">{t('pd.onlyLeft', { n: stock })}</span>
    : product.badge || product.isNew ? <span className="badge text-bg-warning px-3 py-2">{product.badge || t('pd.new')}</span> : null;

  const add = () => {
    const n = Math.min(qty, room);
    if (!inStock || n < 1) {
      dispatch(showToast({ message: `Only ${stock} unit${stock === 1 ? '' : 's'} available for ${product.name}`, type: 'error' }));
      return;
    }
    for (let i = 0; i < n; i++) dispatch(addToCart(cartProduct));
    dispatch(showToast({ message: `${n} × ${product.name} added to cart`, type: 'success' }));
    setQty(1);
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else { await navigator.clipboard.writeText(url); dispatch(showToast({ message: t('pd.copied'), type: 'success' })); }
    } catch { /* user cancelled */ }
  };

  return (
    <div>
      <PageHero title={product.name} breadcrumbs={[{ label: t('pd.shop'), to: '/shop' }, { label: product.name }]} />

      <Section>
        <div className="row g-5">
          <div className="col-md-6"><Gallery images={gallery} name={product.name} badge={badge} /></div>

          <div className="col-md-6">
            <span className="vf-mono text-capitalize">{product.category}</span>
            <h2 className="display-6 mt-1 mb-2">{product.name}</h2>
            <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
              <Rating value={product.rating} size={16} />
              <small className="text-secondary">{product.rating} · {product.reviews} reviews</small>
              {product.sku && <small className="text-secondary">SKU {product.sku}</small>}
            </div>
            <div className="d-flex align-items-center gap-3 mb-3">
              <Price price={product.price} original={product.originalPrice} className="fs-3" />
              {product.originalPrice && product.discount ? <span className="badge text-bg-primary">{product.discount}% off</span> : null}
            </div>
            <p className="text-secondary">{product.description || 'No description available.'}</p>

            <p className={`small fw-medium ${!inStock ? 'text-danger' : lowStock ? 'text-warning' : 'vf-accent'}`} role="status">
              {!inStock ? 'Currently out of stock' : lowStock ? `Hurry — only ${stock} left` : 'In stock and ready to ship'}
            </p>

            <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
              <QuantityStepper value={qty} min={1} max={Math.max(1, room)} onChange={setQty} />
              <Button size="lg" className="flex-grow-1" icon={inStock ? <ShoppingCart size={16} /> : <AlertCircle size={16} />} disabled={!inStock || room < 1} onClick={add}>
                {!inStock ? t('common.outOfStock') : room < 1 ? t('common.maxInCart') : t('common.addToCart')}
              </Button>
              <button type="button" className={`btn btn-outline-primary ${wished ? 'active' : ''}`} aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'} onClick={() => toggle(cartProduct)}>
                <Heart size={18} fill={wished ? 'currentColor' : 'none'} />
              </button>
              <button type="button" className="btn btn-outline-primary" aria-label={t('pd.share')} onClick={share}><Share2 size={18} /></button>
            </div>
            {inCart > 0 && <p className="small text-secondary mt-n2">{inCart} already in your cart.</p>}

            <ul className="list-unstyled card p-3 d-grid gap-2 mb-0">
              {PERKS.map(({ icon: Icon, text }) => <li key={text} className="d-flex align-items-center gap-2 small"><Icon size={16} className="vf-accent flex-shrink-0" />{text}</li>)}
            </ul>
          </div>
        </div>
      </Section>

      <Section>
        <h2 className="h3 mb-4">{t('product.reviews')}</h2>
        <div className="row g-4">
          <div className="col-lg-5"><ReviewForm productId={product.id} onSubmitted={() => setReviewKey((k) => k + 1)} /></div>
          <div className="col-lg-7"><ReviewList productId={product.id} refreshKey={reviewKey} /></div>
        </div>
      </Section>

      {related.length > 0 && (
        <Section>
          <h2 className="h3 mb-4">{t('product.related')}</h2>
          <div className="row g-4">{related.map((p) => <div key={p.id} className="col-6 col-lg-3"><ProductCard product={p} /></div>)}</div>
        </Section>
      )}

      <NewsletterSection />
    </div>
  );
};

export default ProductDetailPage;
