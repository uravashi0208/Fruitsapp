const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fake, bearer } = require('./helpers/testApp');

const billing = { firstName: 'Asha', lastName: 'Patel', email: 'asha@example.com', address: '1 Main St', city: 'Warsaw', country: 'PL' };
const order = (over = {}) => ({
  items: [{ productId: 'p1', name: 'Red Apple', price: 10, quantity: 2 }],
  billing, payment: { method: 'cod' }, ...over,
});

test.beforeEach(() => {
  fake.reset();
  fake.seed('products', 'p1', { id: 'p1', name: 'Red Apple', price: 10, stock: 5, status: 'active' });
});

test('a guest can place a COD order: totals are computed and stock is deducted', async () => {
  const res = await request(app).post('/api/orders').send(order());
  assert.equal(res.status, 201);
  const o = res.body.data;
  assert.match(o.orderNumber, /^ORD-/);
  assert.equal(o.status, 'pending');
  assert.equal(o.subtotal, 20);
  assert.equal(o.shipping, 9.99);      // under the free-shipping threshold
  assert.equal(o.tax, 1.6);            // 8 %
  assert.equal(o.total, 31.59);
  assert.equal(fake.dump('products').p1.stock, 3);
});

test('orders over the threshold ship free', async () => {
  const res = await request(app).post('/api/orders').send(order({ items: [{ productId: 'p1', name: 'Red Apple', price: 60, quantity: 2 }] }));
  assert.equal(res.body.data.shipping, 0);
});

test('stock never goes negative', async () => {
  await request(app).post('/api/orders').send(order({ items: [{ productId: 'p1', name: 'Red Apple', price: 10, quantity: 99 }] }));
  assert.equal(fake.dump('products').p1.stock, 0);
});

test('invalid orders are rejected (422): empty cart, missing billing, unknown payment method', async () => {
  assert.equal((await request(app).post('/api/orders').send(order({ items: [] }))).status, 422);
  assert.equal((await request(app).post('/api/orders').send({ ...order(), billing: undefined })).status, 422);
  assert.equal((await request(app).post('/api/orders').send(order({ payment: { method: 'bitcoin' } }))).status, 422);
});

test('"my orders" requires login and only returns the caller’s orders', async () => {
  assert.equal((await request(app).get('/api/orders/my')).status, 401);
  await request(app).post('/api/orders').set(bearer('user', 'u1')).send(order());
  await request(app).post('/api/orders').set(bearer('user', 'u2')).send(order());
  const mine = await request(app).get('/api/orders/my').set(bearer('user', 'u1'));
  assert.equal(mine.status, 200);
  assert.equal(mine.body.data.length, 1);
  assert.equal(mine.body.data[0].userId, 'u1');
});

test('admin order list is closed to customers', async () => {
  assert.equal((await request(app).get('/api/admin/orders')).status, 401);
  assert.equal((await request(app).get('/api/admin/orders').set(bearer('user'))).status, 403);
  assert.equal((await request(app).get('/api/admin/orders').set(bearer('admin'))).status, 200);
});
