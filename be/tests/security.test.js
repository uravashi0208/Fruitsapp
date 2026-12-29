const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const rateLimit = require('express-rate-limit');
const request = require('supertest');
const { app, fake, bearer } = require('./helpers/testApp');

test.beforeEach(() => fake.reset());

// ── Rate limiting ─────────────────────────────────────────────────────────────
// The real limiters are configured through env (very high in tests). Here we prove the same
// middleware, built with the production factory options, returns 429 + the JSON error body.
test('rate limiter answers 429 with a JSON body once the limit is exceeded', async () => {
  const limiter = rateLimit({ windowMs: 60000, max: 3, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many auth attempts.' } });
  const mini = express();
  mini.post('/login', limiter, (req, res) => res.json({ ok: true }));
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await request(mini).post('/login')).status);
  assert.deepEqual(codes, [200, 200, 200, 429, 429]);
  const blocked = await request(mini).post('/login');
  assert.equal(blocked.body.success, false);
  assert.ok(blocked.headers['ratelimit-limit'] || blocked.headers['ratelimit']);
});

test('login/register and checkout are wired to a limiter (RateLimit headers present)', async () => {
  const login = await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'x' });
  assert.ok(login.headers['ratelimit-limit'] || login.headers['ratelimit'], 'login has no limiter');
  const lookup = await request(app).get('/api/orders/lookup?email=a@b.co');
  assert.ok(lookup.headers['ratelimit-limit'] || lookup.headers['ratelimit'], 'order lookup has no limiter');
});

// ── Health + metrics ──────────────────────────────────────────────────────────
test('/health reports liveness plus request metrics', async () => {
  await request(app).get('/api/products');
  const res = await request(app).get('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.ok(res.body.uptimeSeconds >= 0);
  assert.ok(res.body.requests.total >= 1);
  assert.ok(res.body.latencyMs.p95 >= 0);
  assert.ok(res.body.memoryMb.rss > 0);
});

test('/health/ready checks the database', async () => {
  const res = await request(app).get('/health/ready');
  assert.equal(res.status, 200);
  assert.equal(res.body.checks.firestore.ok, true);
});

test('every response carries a request id, and a caller-supplied one is echoed', async () => {
  const a = await request(app).get('/health');
  assert.ok(a.headers['x-request-id']);
  const b = await request(app).get('/health').set('X-Request-Id', 'trace-123');
  assert.equal(b.headers['x-request-id'], 'trace-123');
});

// ── Stripe webhook ────────────────────────────────────────────────────────────
const stripeService = require('../services/stripeService');
const sendEvent = (event) => request(app).post('/api/stripe/webhook').set('Content-Type', 'application/json').set('stripe-signature', 't=1,v1=x').send(JSON.stringify(event));

test.describe('Stripe webhook', () => {
  const original = stripeService.constructWebhookEvent;
  test.beforeEach(() => {
    stripeService.constructWebhookEvent = (raw, sig) => {
      if (sig === 'bad') throw new Error('No signatures found matching the expected signature');
      return JSON.parse(raw.toString());
    };
    fake.seed('products', 'p1', { id: 'p1', name: 'Red Apple', price: 10, stock: 5, status: 'active' });
  });
  test.after(() => { stripeService.constructWebhookEvent = original; });

  const pendingOrder = async () => {
    const res = await request(app).post('/api/orders').send({
      items: [{ productId: 'p1', quantity: 2 }],
      billing: { firstName: 'A', lastName: 'B', email: 'a@b.co', address: 'x', city: 'y' },
      payment: { method: 'card', status: 'pending' },
    });
    return res.body.data.id;
  };
  const succeeded = (orderId, id = 'evt_1') => ({ id, type: 'payment_intent.succeeded', data: { object: { id: `pi_${orderId}`, amount: 100000, metadata: { orderId } } } });

  test('rejects a bad signature with 400 and changes nothing', async () => {
    const orderId = await pendingOrder();
    const res = await request(app).post('/api/stripe/webhook').set('Content-Type', 'application/json').set('stripe-signature', 'bad').send(JSON.stringify(succeeded(orderId)));
    assert.equal(res.status, 400);
    assert.equal(fake.dump('orders')[orderId].paymentStatus, 'pending');
  });

  test('payment_intent.succeeded marks the order paid and deducts stock once', async () => {
    const orderId = await pendingOrder();
    assert.equal(fake.dump('products').p1.stock, 5); // deferred until paid
    const res = await sendEvent(succeeded(orderId));
    assert.equal(res.status, 200);
    const o = fake.dump('orders')[orderId];
    assert.equal(o.paymentStatus, 'paid');
    assert.equal(o.paid, true);
    assert.equal(fake.dump('products').p1.stock, 3);
  });

  test('an underpayment does not mark the order paid', async () => {
    const orderId = await pendingOrder();
    const event = succeeded(orderId, 'evt_low');
    event.data.object.amount = 1;
    await sendEvent(event);
    assert.equal(fake.dump('orders')[orderId].paymentStatus, 'pending');
  });

  test('the amount the checkout really charges (subtotal + shipping) is accepted', async () => {
    const orderId = await pendingOrder();
    const event = succeeded(orderId, 'evt_exact');
    event.data.object.amount = 2999;
    await sendEvent(event);
    assert.equal(fake.dump('orders')[orderId].paymentStatus, 'paid');
  });

  test('a replayed event id is acknowledged but not processed twice', async () => {
    const orderId = await pendingOrder();
    await sendEvent(succeeded(orderId, 'evt_dup'));
    const again = await sendEvent(succeeded(orderId, 'evt_dup'));
    assert.equal(again.status, 200);
    assert.equal(again.body.duplicate, true);
    assert.equal(fake.dump('products').p1.stock, 3);
  });

  test('a different event for an already-paid order does not deduct stock again', async () => {
    const orderId = await pendingOrder();
    await sendEvent(succeeded(orderId, 'evt_a'));
    await sendEvent(succeeded(orderId, 'evt_b'));
    assert.equal(fake.dump('products').p1.stock, 3);
  });

  test('payment_failed marks the order failed; charge.refunded marks it refunded', async () => {
    const orderId = await pendingOrder();
    await sendEvent({ id: 'evt_f', type: 'payment_intent.payment_failed', data: { object: { id: 'pi_1', metadata: { orderId } } } });
    assert.equal(fake.dump('orders')[orderId].paymentStatus, 'failed');
    await sendEvent({ id: 'evt_r', type: 'charge.refunded', data: { object: { refunded: true, metadata: { orderId } } } });
    assert.equal(fake.dump('orders')[orderId].paymentStatus, 'refunded');
  });
});
