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
  fake.seed('products', 'p1', { id: 'p1', name: 'Red Apple', price: 60, stock: 5, status: 'active' });
  const res = await request(app).post('/api/orders').send(order({ items: [{ productId: 'p1', quantity: 2 }] }));
  assert.equal(res.body.data.shipping, 0);
});

test('asking for more than the stock is refused (409) and nothing is written', async () => {
  const res = await request(app).post('/api/orders').send(order({ items: [{ productId: 'p1', quantity: 99 }] }));
  assert.equal(res.status, 409);
  assert.match(res.body.message, /Only 5/);
  assert.equal(fake.dump('products').p1.stock, 5);
  assert.equal(Object.keys(fake.dump('orders')).length, 0);
});

test('the server prices the order from the product, ignoring a tampered client price', async () => {
  const res = await request(app).post('/api/orders').send(order({ items: [{ productId: 'p1', name: 'Free apple!', price: 0.01, quantity: 2 }] }));
  assert.equal(res.status, 201);
  assert.equal(res.body.data.items[0].price, 10);
  assert.equal(res.body.data.items[0].name, 'Red Apple');
  assert.equal(res.body.data.subtotal, 20);
});

test('the client does not even need to send a price', async () => {
  const res = await request(app).post('/api/orders').send(order({ items: [{ productId: 'p1', quantity: 1 }] }));
  assert.equal(res.status, 201);
  assert.equal(res.body.data.subtotal, 10);
});

test('unknown, inactive and id-less items are rejected', async () => {
  assert.equal((await request(app).post('/api/orders').send(order({ items: [{ productId: 'ghost', quantity: 1 }] }))).status, 409);
  fake.seed('products', 'p2', { id: 'p2', name: 'Draft', price: 1, stock: 9, status: 'draft' });
  assert.equal((await request(app).post('/api/orders').send(order({ items: [{ productId: 'p2', quantity: 1 }] }))).status, 409);
  assert.equal((await request(app).post('/api/orders').send(order({ items: [{ name: 'x', quantity: 1 }] }))).status, 422);
});

test('duplicate lines for one product are merged before the stock check', async () => {
  const res = await request(app).post('/api/orders').send(order({ items: [{ productId: 'p1', quantity: 3 }, { productId: 'p1', quantity: 3 }] }));
  assert.equal(res.status, 409); // 6 > 5 even though each line alone fits
});

test('oversell: 10 simultaneous checkouts for 5 units → exactly 5 succeed, stock ends at 0', async () => {
  const results = await Promise.all(
    Array.from({ length: 10 }, () => request(app).post('/api/orders').send(order({ items: [{ productId: 'p1', quantity: 1 }] }))),
  );
  const ok = results.filter((r) => r.status === 201).length;
  const refused = results.filter((r) => r.status === 409).length;
  assert.equal(ok, 5);
  assert.equal(refused, 5);
  assert.equal(fake.dump('products').p1.stock, 0);
  assert.equal(Object.keys(fake.dump('orders')).length, 5);
});

test('a multi-item order is all-or-nothing', async () => {
  fake.seed('products', 'p3', { id: 'p3', name: 'Pear', price: 4, stock: 0, status: 'active' });
  const res = await request(app).post('/api/orders').send(order({ items: [{ productId: 'p1', quantity: 1 }, { productId: 'p3', quantity: 1 }] }));
  assert.equal(res.status, 409);
  assert.equal(fake.dump('products').p1.stock, 5); // p1 untouched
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
