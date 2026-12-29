/**
 * src/pages/CheckoutPage.tsx
 * Layout + validation for checkout, built on the shared design system (Bootstrap + vf- components).
 * The payment processors themselves live in components/checkout/payments.tsx:
 *   PayPal → @paypal/react-paypal-js · Google Pay → native API · COD → direct order · everything else → Stripe Elements
 */
import { currencyFor } from '../utils/currency';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { CreditCard, Truck, CheckCircle2, Lock, ShoppingBag, LogIn, ShieldCheck } from 'lucide-react';
import { Elements } from '@stripe/react-stripe-js';
import type { StripeElementsOptions } from '@stripe/stripe-js';
import { PayPalScriptProvider } from '@paypal/react-paypal-js';

import { PageHero, Section, Button, Input, Select, EmptyState, formatMoney } from '../components/common';
import { NewsletterSection } from '../components/sections/NewsletterSection';
import { GooglePayButton } from '../components/ui/GooglePayButton';
import {
  stripePromise, isApplePayAvailable, isTestMode, METHODS, GROUP_ORDER, INITIAL_FORM,
  BlikPaymentForm, StripePaymentForm, PayPalSection, PayMethod, BillingForm,
} from '../components/checkout/payments';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useAppDispatch } from '../store';
import { clearCart } from '../store/cartSlice';
import { showToast } from '../store/uiSlice';
import { ordersApi } from '../api/storefront';
import { ApiError } from '../api/client';
import { resolveImage } from '../utils/image';
import { useTranslation, Trans } from 'react-i18next';

const COUNTRIES: [string, string][] = [
  ['PL', 'Poland'], ['DE', 'Germany'], ['FR', 'France'], ['NL', 'Netherlands'], ['BE', 'Belgium'], ['AT', 'Austria'],
  ['ES', 'Spain'], ['IT', 'Italy'], ['SE', 'Sweden'], ['CZ', 'Czech Republic'], ['HU', 'Hungary'], ['RO', 'Romania'],
  ['GB', 'United Kingdom'], ['US', 'United States'], ['OTHER', 'Other'],
];
const GROUP_LABEL: Record<string, string> = { digital: 'Cards & wallets', bnpl: 'Pay later', bank: 'Bank', local: 'Local methods', offline: 'On delivery' };

type Errors = Partial<Record<'firstName' | 'lastName' | 'email' | 'address' | 'city', string>>;
const validate = (f: BillingForm): Errors => {
  const e: Errors = {};
  if (!f.firstName.trim()) e.firstName = 'Enter your first name';
  if (!f.lastName.trim()) e.lastName = 'Enter your last name';
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid e-mail address';
  if (!f.address.trim()) e.address = 'Enter your street address';
  if (!f.city.trim()) e.city = 'Enter your city';
  return e;
};

const Alert: React.FC<{ tone?: 'info' | 'warning' | 'success'; children: React.ReactNode }> = ({ tone = 'info', children }) => (
  <div className={`alert alert-${tone} small py-2 mb-3`} role="status">{children}</div>
);

const CheckoutPage: React.FC = () => {
  const { t } = useTranslation();
  const { items, subtotal, shipping, total } = useCart();
  const dispatch = useAppDispatch();
  const { isLoggedIn, loading: authLoading, openAuthModal } = useAuth();

  const [form, setForm] = useState<BillingForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<Errors>({});
  const [payMethod, setPayMethod] = useState<PayMethod>('card');
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState<{ orderNum: string; firstName: string; email: string } | null>(null);
  const [applePay, setApplePay] = useState<boolean | null>(null);
  const paypalTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => { setApplePay(isApplePayAvailable()); }, []);
  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      dispatch(showToast({ message: t('co.signIn'), type: 'info' }));
      openAuthModal('login');
    }
  }, [authLoading, isLoggedIn, openAuthModal, dispatch, t]);

  const set = (k: keyof BillingForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (k in errors) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const handleSuccess = useCallback((orderNum: string, firstName: string, email: string) => setDone({ orderNum, firstName, email }), []);
  const handleError = useCallback((message: string) => dispatch(showToast({ message, type: 'error' })), [dispatch]);

  /** Returns true when the shipping form is valid; otherwise shows inline errors and focuses the first one. */
  const checkForm = (): boolean => {
    const e = validate(form);
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`co-${first}`)?.focus();
      dispatch(showToast({ message: t('co.fix'), type: 'error' }));
      return false;
    }
    return true;
  };

  const placeCod = async () => {
    if (!checkForm()) return;
    setPlacing(true);
    try {
      const res = await ordersApi.place({
        items: items.map((i) => ({ productId: i.id, name: i.name, price: i.price, quantity: i.quantity, image: i.image })),
        billing: { ...form },
        payment: { method: 'cod', status: 'pending' },
      });
      if (res.success) {
        dispatch(clearCart());
        dispatch(showToast({ message: t('co.cod'), type: 'success' }));
        handleSuccess((res.data as any)?.orderNumber || '', form.firstName, form.email);
      }
    } catch (err) {
      handleError(err instanceof ApiError ? err.message : 'Order failed.');
    } finally { setPlacing(false); }
  };

  const onPlaceOrder = () => {
    if (payMethod === 'cod') return placeCod();
    if (payMethod === 'paypal' && checkForm()) paypalTriggerRef.current?.();
  };

  // ── Guest gate ──
  if (!authLoading && !isLoggedIn) {
    return (
      <div>
        <PageHero title={t('checkout.title')} breadcrumbs={[{ label: t('checkout.title') }]} />
        <Section>
          <EmptyState icon={<LogIn size={32} />} title={t('checkout.signInTitle')} text={t('checkout.signInText')} />
          <div className="d-flex gap-2 justify-content-center">
            <Button onClick={() => openAuthModal('login')}>{t('common.signIn')}</Button>
            <Button variant="outline-primary" onClick={() => openAuthModal('register')}>{t('common.createAccount')}</Button>
          </div>
        </Section>
      </div>
    );
  }

  // ── Confirmation ──
  if (done) {
    return (
      <div>
        <PageHero title={t('checkout.confirmedTitle')} breadcrumbs={[{ label: t('checkout.title') }]} />
        <Section>
          <div className="card p-5 text-center vf-narrow mx-auto" role="status">
            <div className="vf-icon-box lg mb-3 mx-auto"><CheckCircle2 size={36} /></div>
            <h2 className="h3">{t('checkout.thanks', { name: done.firstName })}</h2>
            {done.orderNum && <p className="text-secondary mb-2">{t('checkout.orderNo')} <b>#{done.orderNum}</b></p>}
            <p className="text-secondary">{t('checkout.confirmationSent', { email: done.email })}</p>
            <div className="d-flex gap-2 justify-content-center mt-2">
              <Button to="/shop">{t('common.continueShopping')}</Button>
              <Button to="/my-orders" variant="outline-primary">{t('checkout.myOrders')}</Button>
            </div>
          </div>
        </Section>
        <NewsletterSection />
      </div>
    );
  }

  if (!items.length) {
    return (
      <div>
        <PageHero title={t('checkout.title')} breadcrumbs={[{ label: t('checkout.title') }]} />
        <Section><EmptyState icon={<ShoppingBag size={32} />} title={t('cart.empty')} text={t('checkout.emptyText')} actionLabel={t('checkout.browse')} actionTo="/shop" /></Section>
      </div>
    );
  }

  const elementsOptions: StripeElementsOptions = {
    mode: 'payment',
    amount: Math.round(total * 100),
    currency: payMethod === 'blik' ? 'pln' : 'usd',
    ...(payMethod === 'blik' ? { payment_method_types: ['blik'] } : payMethod !== 'cod' && payMethod !== 'google_pay' && payMethod !== 'paypal' ? { paymentMethodCreationParams: undefined } : {}),
    appearance: { theme: 'stripe', variables: { colorPrimary: '#2d5a45', colorBackground: '#ffffff', colorText: '#0b1a12', colorDanger: '#c8665b', fontFamily: 'Inter, system-ui, sans-serif', borderRadius: '10px' } },
  };

  const selected = METHODS.find((m) => m.id === payMethod)!;
  const needsSummaryButton = payMethod === 'paypal' || payMethod === 'cod';
  const stripeTestBanner = isTestMode && !['paypal', 'google_pay', 'cod'].includes(payMethod);

  const renderMethodPanel = () => (
    <div className="border-top border-2 border-primary pt-3 mt-2" id="co-method-panel">
      <p className="small text-secondary d-flex align-items-center gap-2 mb-3"><Lock size={14} className="vf-accent" /> {selected.info}</p>
      {stripeTestBanner && (
        <Alert tone="warning">
          <b>{t('co.stripeTest')}</b> {t('co.noCharges')} <Trans i18nKey={payMethod === 'blik' ? 'co.useBlik' : 'co.useCard'} components={{ b: <b /> }} />
        </Alert>
      )}
      {payMethod === 'apple_pay' && (
        <Alert>
          {applePay === true && <>{t('co.apple1')}</>}
          {applePay === false && <Trans i18nKey="co.apple2" components={{ b: <b /> }} />}
          {applePay === null && <>{t('co.apple3')}</>}
        </Alert>
      )}
      {payMethod === 'google_pay' ? (
        <GooglePayButton total={total} currency="USD" items={items} billing={form}
          onSuccess={(orderNum) => handleSuccess(orderNum, form.firstName, form.email)} onError={handleError} />
      ) : payMethod === 'paypal' ? (
        <PayPalSection billing={form} total={total} items={items} onSuccess={handleSuccess} onError={handleError} triggerRef={paypalTriggerRef} />
      ) : payMethod === 'cod' ? (
        <Alert tone="success"><Trans i18nKey="co.codInfo" components={{ b: <b /> }} /></Alert>
      ) : payMethod === 'blik' ? (
        <Elements stripe={stripePromise} options={elementsOptions} key="blik">
          <BlikPaymentForm billing={form} total={total} items={items} onSuccess={handleSuccess} onError={handleError} />
        </Elements>
      ) : (
        <Elements stripe={stripePromise} options={elementsOptions} key={payMethod}>
          <StripePaymentForm billing={form} payMethod={payMethod} total={total} items={items} onSuccess={handleSuccess} onError={handleError} />
        </Elements>
      )}
    </div>
  );

  return (
    <PayPalScriptProvider options={{ clientId: process.env.REACT_APP_PAYPAL_CLIENT_ID || 'sb', currency: 'USD', intent: 'capture', commit: true }}>
      <div>
        <PageHero title={t('checkout.title')} breadcrumbs={[{ label: t('cart.title'), to: '/cart' }, { label: t('checkout.title') }]} />
        <Section>
          <div className="row g-4">
            <div className="col-lg-8 d-grid gap-4 align-content-start">
              {/* Shipping */}
              <section className="card p-4" aria-labelledby="co-ship">
                <h2 id="co-ship" className="h5 d-flex align-items-center gap-2 mb-3"><Truck size={18} className="vf-accent" /> {t('checkout.shippingInfo')}</h2>
                <div className="row g-0 column-gap-0">
                  <div className="col-md-6 pe-md-2"><Input id="co-firstName" label="First name *" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} error={errors.firstName} aria-invalid={!!errors.firstName} placeholder="Jan" /></div>
                  <div className="col-md-6 ps-md-2"><Input id="co-lastName" label="Last name *" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} aria-invalid={!!errors.lastName} placeholder="Kowalski" /></div>
                  <div className="col-12"><Input id="co-email" label="E-mail *" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} aria-invalid={!!errors.email} placeholder="jan@example.com" /></div>
                  <div className="col-md-6 pe-md-2"><Input id="co-phone" label="Phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="+48 123 456 789" /></div>
                  <div className="col-md-6 ps-md-2"><Select id="co-country" label="Country" autoComplete="country" value={form.country} onChange={set('country')} options={COUNTRIES.map(([value, label]) => ({ value, label }))} /></div>
                  <div className="col-12"><Input id="co-address" label="Address *" autoComplete="street-address" value={form.address} onChange={set('address')} error={errors.address} aria-invalid={!!errors.address} placeholder="ul. Marszałkowska 1" /></div>
                  <div className="col-md-4 pe-md-2"><Input id="co-city" label="City *" autoComplete="address-level2" value={form.city} onChange={set('city')} error={errors.city} aria-invalid={!!errors.city} placeholder="Warsaw" /></div>
                  <div className="col-md-4 px-md-1"><Input id="co-state" label="State / province" autoComplete="address-level1" value={form.state} onChange={set('state')} placeholder="Masovia" /></div>
                  <div className="col-md-4 ps-md-2"><Input id="co-zip" label="ZIP / postal code" autoComplete="postal-code" value={form.zip} onChange={set('zip')} placeholder="00-001" /></div>
                </div>
              </section>

              {/* Payment */}
              <section className="card p-4" aria-labelledby="co-pay">
                <h2 id="co-pay" className="h5 d-flex align-items-center gap-2 mb-3"><CreditCard size={18} className="vf-accent" /> {t('checkout.paymentMethod')}</h2>
                <div role="radiogroup" aria-labelledby="co-pay" className="d-grid gap-2">
                  {GROUP_ORDER.map((group) => {
                    const methods = METHODS.filter((m) => m.group === group);
                    if (!methods.length) return null;
                    return (
                      <div key={group}>
                        <div className="small text-uppercase text-secondary fw-semibold mb-2" style={{ letterSpacing: '.06em' }}>{GROUP_LABEL[group]}</div>
                        <div className="d-grid gap-2">
                          {methods.map((m) => {
                            const active = payMethod === m.id;
                            return (
                              <React.Fragment key={m.id}>
                                <label className={`d-flex align-items-center gap-3 p-3 vf-rounded border ${active ? 'border-primary bg-primary bg-opacity-10' : ''}`} style={{ cursor: 'pointer' }}>
                                  <input type="radio" name="pay" className="form-check-input mt-0" checked={active} onChange={() => setPayMethod(m.id)} aria-controls={active ? 'co-method-panel' : undefined} />
                                  <span aria-hidden="true" style={{ fontSize: 20, width: 28, textAlign: 'center' }}>{m.icon}</span>
                                  <span className="fw-medium flex-grow-1">{m.label}</span>
                                  {m.badge && <span className="badge text-bg-primary">{m.badge}</span>}
                                </label>
                                {active && renderMethodPanel()}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Summary */}
            <aside className="col-lg-4" aria-label={t('co.summary')}>
              <div className="card p-4 vf-sticky-top-nav">
                <h2 className="h5 mb-3">{t('checkout.yourOrder')}</h2>
                <ul className="list-unstyled d-grid gap-3 mb-3">
                  {items.map((i) => (
                    <li key={i.id} className="d-flex align-items-center gap-3">
                      <img src={resolveImage(i.image)} alt="" width={48} height={48} className="vf-rounded flex-shrink-0" style={{ objectFit: 'cover' }}
                        onError={(e) => { const t = e.currentTarget; if (!t.dataset.fb) { t.dataset.fb = '1'; t.src = '/images/image_1.jpg'; } }} />
                      <span className="flex-grow-1 small">{i.name} <span className="text-secondary">× {i.quantity}</span></span>
                      <b className="small">{formatMoney(i.price * i.quantity)}</b>
                    </li>
                  ))}
                </ul>
                <dl className="mb-0 border-top pt-3">
                  <div className="d-flex justify-content-between"><dt className="fw-normal">{t('common.subtotal')}</dt><dd>{formatMoney(subtotal)}</dd></div>
                  <div className="d-flex justify-content-between"><dt className="fw-normal">{t('common.shipping')}</dt><dd className={shipping === 0 ? 'vf-accent' : ''}>{shipping === 0 ? t('common.free') : formatMoney(shipping)}</dd></div>
                  <div className="d-flex justify-content-between fs-5 fw-semibold border-top pt-2"><dt>{t('co.total')}</dt><dd className="mb-0">{formatMoney(total)}</dd></div>
                </dl>
                {currencyFor() !== 'USD' && <small className="text-secondary d-block mt-2">{t('co.usdNote', { usd: formatMoney(total, 'en') })}</small>}
                {needsSummaryButton && (
                  <Button block size="lg" className="mt-3" icon={<ShoppingBag size={16} />} loading={placing} onClick={onPlaceOrder}>
                    {payMethod === 'paypal' ? t('checkout.payPaypal') : t('checkout.placeOrder')}
                  </Button>
                )}
                <p className="small text-secondary d-flex align-items-center gap-2 mt-3 mb-0">
                  <ShieldCheck size={16} className="vf-accent flex-shrink-0" />
                  {payMethod === 'cod' ? 'Pay cash on delivery.' : payMethod === 'paypal' ? 'Payment secured by PayPal.' : payMethod === 'google_pay' ? 'Powered by the Google Pay API.' : 'Payment secured by Stripe.'}
                </p>
              </div>
            </aside>
          </div>
        </Section>
        <NewsletterSection />
      </div>
    </PayPalScriptProvider>
  );
};

export default CheckoutPage;
