import React, { useState } from 'react';
import { ShoppingBag, ArrowRight, AlertTriangle, Trash2 } from 'lucide-react';
import { PageHero, Section, Button, EmptyState, formatMoney } from '../components/common';
import { CartRow } from '../components/cart/CartRow';
import { CouponBox } from '../components/cart/CouponBox';
import { NewsletterSection } from '../components/sections/NewsletterSection';
import { useCart } from '../hooks/useCart';
import { isInStock } from '../store/cartSlice';
import { CouponResult } from '../api/storefront';
import { useTranslation } from 'react-i18next';

const FREE_SHIPPING_FROM = 100;

const CartPage: React.FC = () => {
  const { t } = useTranslation();
  const { items, subtotal, shipping, total, removeItem, changeQty } = useCart();
  const [coupon, setCoupon] = useState<CouponResult | null>(null);

  const unavailable = items.filter((i) => !isInStock(i as any));
  const availableCount = items.filter((i) => isInStock(i as any)).reduce((a, i) => a + i.quantity, 0);
  const blocked = unavailable.length > 0;
  const grandTotal = coupon ? Math.max(0, total - coupon.discount) : total;

  if (!items.length) {
    return (
      <>
        <PageHero title={t('cart.title')} breadcrumbs={[{ label: t('cart.title') }]} />
        <Section><EmptyState icon={<ShoppingBag size={32} />} title={t('cart.empty')} text={t('cart.emptyText')} actionLabel={t('common.continueShopping')} actionTo="/shop" /></Section>
      </>
    );
  }

  return (
    <>
      <PageHero title={t('cart.title')} breadcrumbs={[{ label: t('cart.title') }]} />
      <Section>
        {blocked && (
          <div className="alert alert-warning d-flex align-items-start gap-2" role="alert">
            <AlertTriangle size={16} className="mt-1 flex-shrink-0" />
            <span>{t('cart.oos', { count: unavailable.length })}</span>
          </div>
        )}

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="d-grid gap-3">
              {items.map((item) => <CartRow key={item.id} item={item} onQty={changeQty} onRemove={removeItem} />)}
            </div>
            <div className="d-flex flex-wrap justify-content-between gap-2 mt-4">
              <Button to="/shop" variant="outline-primary">← {t('common.continueShopping')}</Button>
              {blocked && <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => unavailable.forEach((i) => removeItem(i.id))}>{t('cart.removeOos')}</Button>}
            </div>
          </div>

          <aside className="col-lg-4">
            <div className="card p-4 vf-sticky-top-nav">
              <h2 className="h5 mb-3">{t('cart.summary')}</h2>
              <dl className="mb-0">
                <div className="d-flex justify-content-between"><dt className="fw-normal">{t('cart.subtotalItems', { count: availableCount })}</dt><dd>{formatMoney(subtotal)}</dd></div>
                <div className="d-flex justify-content-between"><dt className="fw-normal">{t('common.shipping')}</dt><dd className={shipping === 0 ? 'vf-accent' : ''}>{shipping === 0 ? t('common.free') : formatMoney(shipping)}</dd></div>
                {coupon && <div className="d-flex justify-content-between vf-accent"><dt className="fw-normal">{t('cart.coupon', { code: coupon.code })}</dt><dd>−{formatMoney(coupon.discount)}</dd></div>}
                <div className="d-flex justify-content-between fs-5 fw-bold border-top pt-3 mt-2"><dt>{t('common.total')}</dt><dd className="mb-0 vf-price">{formatMoney(grandTotal)}</dd></div>
              </dl>
              {shipping > 0 && <small className="text-secondary d-block my-2">{t('cart.addMore', { amount: formatMoney(FREE_SHIPPING_FROM - subtotal) })}</small>}

              <p className="small text-secondary mt-3 mb-2">{t('cart.haveCoupon')}</p>
              <CouponBox subtotal={subtotal} applied={coupon} onChange={setCoupon} />

              <Button to="/checkout" block size="lg" className={`mt-4 ${blocked ? 'disabled' : ''}`} icon={<ArrowRight size={16} />} aria-disabled={blocked}>{t('cart.checkout')}</Button>
              {blocked && <small className="text-danger text-center d-block mt-2">{t('cart.removeToCheckout')}</small>}
            </div>
          </aside>
        </div>
      </Section>
      <NewsletterSection />
    </>
  );
};

export default CartPage;
