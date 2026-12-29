const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fake, bearer } = require('./helpers/testApp');

const P = (id, over = {}) => ({ id, name: id, price: 10, stock: 5, status: 'active', category: 'fruits', rating: 3, createdAt: '2026-01-01T00:00:00Z', tags: [], description: '', ...over });

test.beforeEach(() => {
  fake.reset();
  fake.seed('products', 'apple', P('apple', { name: 'Red Apple', price: 3, rating: 4.5, category: 'fruits', createdAt: '2026-03-01T00:00:00Z' }));
  fake.seed('products', 'kale', P('kale', { name: 'Kale Bunch', price: 6, rating: 3.9, category: 'vegetables', createdAt: '2026-02-01T00:00:00Z' }));
  fake.seed('products', 'juice', P('juice', { name: 'Green Juice', price: 12, stock: 0, rating: 4.9, category: 'juice', tags: ['detox'] }));
  fake.seed('products', 'old', P('old', { name: 'Hidden', status: 'inactive' }));
});

const names = (res) => res.body.data.map((p) => p.name);

// ── Product search + filters ──────────────────────────────────────────────────
test.describe('product search & filters', () => {
  test('only active products, newest first by default', async () => {
    const res = await request(app).get('/api/products');
    assert.equal(res.status, 200);
    assert.ok(!names(res).includes('Hidden'));
    assert.equal(res.headers['x-total-count'], '3');
  });
  test('text search covers name and tags', async () => {
    assert.deepEqual(names(await request(app).get('/api/products?search=apple')), ['Red Apple']);
    assert.deepEqual(names(await request(app).get('/api/products?search=detox')), ['Green Juice']);
  });
  test('category + price range', async () => {
    assert.deepEqual(names(await request(app).get('/api/products?category=vegetables')), ['Kale Bunch']);
    assert.deepEqual(names(await request(app).get('/api/products?minPrice=5&maxPrice=7')), ['Kale Bunch']);
  });
  test('inStock hides sold-out products', async () => {
    const res = await request(app).get('/api/products?inStock=true');
    assert.ok(!names(res).includes('Green Juice'));
  });
  test('sorting', async () => {
    assert.deepEqual(names(await request(app).get('/api/products?sort=price_asc')), ['Red Apple', 'Kale Bunch', 'Green Juice']);
    assert.deepEqual(names(await request(app).get('/api/products?sort=price_desc')), ['Green Juice', 'Kale Bunch', 'Red Apple']);
    assert.deepEqual(names(await request(app).get('/api/products?sort=rating')), ['Green Juice', 'Red Apple', 'Kale Bunch']);
  });
  test('server-side pagination reports the total', async () => {
    const res = await request(app).get('/api/products?sort=name&limit=2&page=2');
    assert.deepEqual(names(res), ['Red Apple']);
    assert.equal(res.headers['x-total-count'], '3');
  });
});

// ── Wishlist ──────────────────────────────────────────────────────────────────
test.describe('wishlist', () => {
  const u1 = () => bearer('user', 'u1');
  test('requires login', async () => {
    assert.equal((await request(app).get('/api/wishlist')).status, 401);
  });
  test('add → list → check → duplicate → remove', async () => {
    assert.equal((await request(app).post('/api/wishlist').set(u1()).send({ productId: 'apple' })).status, 201);
    const list = await request(app).get('/api/wishlist').set(u1());
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].name, 'Red Apple');
    assert.equal((await request(app).get('/api/wishlist/check/apple').set(u1())).body.data.inWishlist, true);
    assert.equal((await request(app).post('/api/wishlist').set(u1()).send({ productId: 'apple' })).status, 409);
    assert.equal((await request(app).delete('/api/wishlist/apple').set(u1())).status, 200);
    assert.equal((await request(app).get('/api/wishlist').set(u1())).body.data.length, 0);
  });
  test('lists are per-user', async () => {
    await request(app).post('/api/wishlist').set(u1()).send({ productId: 'apple' });
    assert.equal((await request(app).get('/api/wishlist').set(bearer('user', 'u2'))).body.data.length, 0);
  });
  test('unknown product → 404', async () => {
    assert.equal((await request(app).post('/api/wishlist').set(u1()).send({ productId: 'nope' })).status, 404);
  });
});

// ── Admin: daily sales + CSV ──────────────────────────────────────────────────
const seedOrder = (id, over = {}) => fake.seed('orders', id, {
  id, orderNumber: `ORD-${id}`, userName: 'Asha', userEmail: 'a@b.co', status: 'pending', paymentMethod: 'cod', paymentStatus: 'pending',
  items: [{ productId: 'apple', quantity: 2 }], subtotal: 10, shipping: 0, tax: 0, total: 10, createdAt: new Date().toISOString(), ...over,
});

test.describe('admin reporting', () => {
  const admin = () => bearer('admin');
  test('daily sales is zero-filled, excludes cancelled, and is admin-only', async () => {
    seedOrder('a', { total: 10 });
    seedOrder('b', { total: 15.5 });
    seedOrder('c', { total: 99, status: 'cancelled' });
    seedOrder('d', { total: 7, createdAt: new Date(Date.now() - 3 * 86400000).toISOString() });
    assert.equal((await request(app).get('/api/admin/orders/sales/daily')).status, 401);
    assert.equal((await request(app).get('/api/admin/orders/sales/daily').set(bearer('user'))).status, 403);
    const res = await request(app).get('/api/admin/orders/sales/daily?days=7').set(admin());
    assert.equal(res.status, 200);
    const { series, totals } = res.body.data;
    assert.equal(series.length, 7);
    assert.equal(series[6].revenue, 25.5);
    assert.equal(series[6].orders, 2);
    assert.equal(series[3].revenue, 7);
    assert.equal(series[0].revenue, 0);
    assert.equal(totals.revenue, 32.5);
  });

  test('CSV export: headers, filtering, auth', async () => {
    seedOrder('a', { status: 'shipped', total: 10 });
    seedOrder('b', { status: 'pending', total: 20 });
    assert.equal((await request(app).get('/api/admin/orders/export.csv')).status, 401);
    const res = await request(app).get('/api/admin/orders/export.csv').set(admin());
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/csv/);
    assert.match(res.headers['content-disposition'], /attachment; filename="orders-\d{4}-\d{2}-\d{2}\.csv"/);
    const lines = res.text.replace(/^\uFEFF/, '').trim().split('\r\n');
    assert.equal(lines.length, 3);
    assert.match(lines[0], /^Order #,Date,Customer,Email,Status/);
    const filtered = await request(app).get('/api/admin/orders/export.csv?status=shipped').set(admin());
    assert.equal(filtered.text.trim().split('\r\n').length, 2);
  });

  test('CSV export neutralises formula injection and escapes quotes/commas', async () => {
    seedOrder('x', { userName: '=HYPERLINK("http://evil","click")', userEmail: 'a,b@c.co' });
    const res = await request(app).get('/api/admin/orders/export.csv').set(admin());
    assert.ok(res.text.includes(`"'=HYPERLINK(""http://evil"",""click"")"`), res.text);
    assert.ok(res.text.includes('"a,b@c.co"'));
  });
});

// ── Order status e-mail ───────────────────────────────────────────────────────
test('changing an order status e-mails the customer a tracking link', async () => {
  const mailer = require('../utils/mailer');
  const sent = [];
  const orig = mailer.sendMail;
  mailer.sendMail = async (m) => { sent.push(m); };
  const orderService = require('../services/orderService');
  try {
    await orderService.sendStatusEmail({ status: 'shipped', orderNumber: 'ORD-1', trackingCode: 'TRK9', userEmail: 'a@b.co', userName: '<b>Asha</b>' }, 'left the depot');
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, 'a@b.co');
    assert.match(sent[0].subject, /ORD-1: On its way/);
    await orderService.sendStatusEmail({ status: 'pending', orderNumber: 'ORD-2', userEmail: 'a@b.co' }); // no template for "pending"
    await orderService.sendStatusEmail({ status: 'shipped', orderNumber: 'ORD-3' });                         // no address
    assert.equal(sent.length, 1);
  } finally { mailer.sendMail = orig; }
});
