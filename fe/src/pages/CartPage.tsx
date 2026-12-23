import React, { useState } from 'react';
import { ShoppingBag, ArrowRight, AlertTriangle, Trash2 } from 'lucide-react';
import { PageHero, Section, Button, EmptyState, formatMoney } from '../components/common';
import { CartRow } from '../components/cart/CartRow';
import { CouponBox } from '../components/cart/CouponBox';
import { NewsletterSection } from '../components/sections/NewsletterSection';
import { useCart } from '../hooks/useCart';
import { isInStock } from '../store/cartSlice';
import { CouponResult } from '../api/storefront';

const FREE_SHIPPING_FROM = 100;

const CartPage: React.FC = () => {
  const { items, subtotal, shipping, total, removeItem, changeQty } = useCart();
  const [coupon, setCoupon] = useState<CouponResult | null>(null);

  const unavailable = items.filter((i) => !isInStock(i as any));
  const availableCount = items.filter((i) => isInStock(i as any)).reduce((a, i) => a + i.quantity, 0);
  const blocked = unavailable.length > 0;
  const grandTotal = coupon ? Math.max(0, total - coupon.discount) : total;

  if (!items.length) {
    return (
      <>
        <PageHero title="My Cart" breadcrumbs={[{ label: 'Cart' }]} />
        <Section><EmptyState icon={<ShoppingBag size={32} />} title="Your cart is empty" text="Looks like you haven't added any products yet." actionLabel="Continue Shopping" actionTo="/shop" /></Section>
      </>
    );
  }

  return (
    <>
      <PageHero title="My Cart" breadcrumbs={[{ label: 'Cart' }]} />
      <Section>
        {blocked && (
          <div className="alert alert-warning d-flex align-items-start gap-2" role="alert">
            <AlertTriangle size={16} className="mt-1 flex-shrink-0" />
            <span><b>{unavailable.length} item{unavailable.length > 1 ? 's' : ''} out of stock</b> and cannot be checked out. Please remove {unavailable.length > 1 ? 'them' : 'it'} to proceed.</span>
          </div>
        )}

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="d-grid gap-3">
              {items.map((item) => <CartRow key={item.id} item={item} onQty={changeQty} onRemove={removeItem} />)}
            </div>
            <div className="d-flex flex-wrap justify-content-between gap-2 mt-4">
              <Button to="/shop" variant="outline-primary">← Continue Shopping</Button>
              {blocked && <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => unavailable.forEach((i) => removeItem(i.id))}>Remove out-of-stock items</Button>}
            </div>
          </div>

          <aside className="col-lg-4">
            <div className="card p-4 vf-sticky-top-nav">
              <h2 className="h5 mb-3">Order Summary</h2>
              <dl className="mb-0">
                <div className="d-flex justify-content-between"><dt className="fw-normal">Subtotal ({availableCount} items)</dt><dd>{formatMoney(subtotal)}</dd></div>
                <div className="d-flex justify-content-between"><dt className="fw-normal">Shipping</dt><dd className={shipping === 0 ? 'vf-accent' : ''}>{shipping === 0 ? 'Free' : formatMoney(shipping)}</dd></div>
                {coupon && <div className="d-flex justify-content-between vf-accent"><dt className="fw-normal">Coupon ({coupon.code})</dt><dd>−{formatMoney(coupon.discount)}</dd></div>}
                <div className="d-flex justify-content-between fs-5 fw-bold border-top pt-3 mt-2"><dt>Total</dt><dd className="mb-0 vf-price">{formatMoney(grandTotal)}</dd></div>
              </dl>
              {shipping > 0 && <small className="text-secondary d-block my-2">Add {formatMoney(FREE_SHIPPING_FROM - subtotal)} more for free shipping</small>}

              <p className="small text-secondary mt-3 mb-2">Have a coupon?</p>
              <CouponBox subtotal={subtotal} applied={coupon} onChange={setCoupon} />

              <Button to="/checkout" block size="lg" className={`mt-4 ${blocked ? 'disabled' : ''}`} icon={<ArrowRight size={16} />} aria-disabled={blocked}>Proceed to Checkout</Button>
              {blocked && <small className="text-danger text-center d-block mt-2">Remove out-of-stock items to checkout</small>}
            </div>
          </aside>
        </div>
      </Section>
      <NewsletterSection />
    </>
  );
};

export default CartPage;
