const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fake, bearer } = require('./helpers/testApp');

const product = (id, over = {}) => ({
  id, name: `Product ${id}`, slug: `product-${id}`, price: 4.5, stock: 10, status: 'active',
  category: 'fruits', categoryId: 'fruits', isFeatured: false, tags: [], createdAt: new Date(2026, 0, Number(id) || 1).toISOString(), ...over,
});

test.beforeEach(() => {
  fake.reset();
  fake.seed('products', '1', product('1', { name: 'Red Apple', tags: ['sweet'], isFeatured: true }));
  fake.seed('products', '2', product('2', { name: 'Carrot', category: 'vegetables', categoryId: 'vegetables' }));
  fake.seed('products', '3', product('3', { name: 'Hidden Pear', status: 'inactive' }));
  fake.seed('products', '4', product('4', { name: 'Deleted Kiwi', deleted: 1 }));
});

test('public list only returns active, non-deleted products', async () => {
  const res = await request(app).get('/api/products');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.map((p) => p.name).sort(), ['Carrot', 'Red Apple']);
});

test('public list filters by category, search and featured', async () => {
  const byCat = await request(app).get('/api/products?category=vegetables');
  assert.deepEqual(byCat.body.data.map((p) => p.name), ['Carrot']);
  const bySearch = await request(app).get('/api/products?search=sweet');
  assert.deepEqual(bySearch.body.data.map((p) => p.name), ['Red Apple']);
  const featured = await request(app).get('/api/products?featured=true');
  assert.deepEqual(featured.body.data.map((p) => p.name), ['Red Apple']);
});

test('public list honours ?limit', async () => {
  const res = await request(app).get('/api/products?limit=1');
  assert.equal(res.body.data.length, 1);
});

test('product detail: 200 for a real id, 404 for an unknown one', async () => {
  assert.equal((await request(app).get('/api/products/1')).body.data.name, 'Red Apple');
  assert.equal((await request(app).get('/api/products/missing')).status, 404);
});

test('admin product list needs auth (401) and an editor/admin role (403)', async () => {
  assert.equal((await request(app).get('/api/admin/products')).status, 401);
  assert.equal((await request(app).get('/api/admin/products').set(bearer('user'))).status, 403);
  const ok = await request(app).get('/api/admin/products').set(bearer('editor'));
  assert.equal(ok.status, 200);
  assert.ok(!ok.body.data.some((p) => p.deleted));
});

test('admin can create a product, and validation rejects a negative price', async () => {
  const res = await request(app).post('/api/admin/products').set(bearer('admin')).send({ name: 'Mango', price: 3.2, stock: 5 });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.name, 'Mango');
  assert.equal(res.body.data.slug, 'mango');
  const bad = await request(app).post('/api/admin/products').set(bearer('admin')).send({ name: 'Bad', price: -1 });
  assert.equal(bad.status, 422);
});

test('admin can change status, and an inactive product disappears from the storefront', async () => {
  const res = await request(app).patch('/api/admin/products/1/status').set(bearer('admin')).send({ status: 'inactive' });
  assert.equal(res.status, 200);
  const list = await request(app).get('/api/products');
  assert.deepEqual(list.body.data.map((p) => p.name), ['Carrot']);
});
