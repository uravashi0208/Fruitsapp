const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fake, bearer } = require('./helpers/testApp');
const { localizeDoc } = require('../utils/localize');

const apple = {
  id: 'apple', name: 'Red Apple', description: 'Crisp apples', categoryName: 'Fruits', price: 3, stock: 5, status: 'active', category: 'fruits',
  createdAt: '2026-01-01T00:00:00Z',
  translations: { de: { name: 'Roter Apfel', description: 'Knackige Äpfel', categoryName: 'Obst' }, pl: { name: 'Czerwone jabłko', description: '' } },
};

test.beforeEach(() => {
  fake.reset();
  fake.seed('products', 'apple', apple);
  fake.seed('products', 'plain', { id: 'plain', name: 'No translation', price: 1, stock: 1, status: 'active', category: 'fruits', createdAt: '2026-01-02T00:00:00Z' });
  fake.seed('categories', 'fruits', { id: 'fruits', name: 'Fruits', slug: 'fruits', status: 'active', sortOrder: 1, translations: { de: { name: 'Obst' } } });
  fake.seed('faqs', 'f1', { id: 'f1', question: 'Free shipping?', answer: 'Yes', category: 'Shipping', status: 'active', sortOrder: 1, translations: { de: { question: 'Kostenloser Versand?', answer: 'Ja' } } });
});

const byId = (res, id) => res.body.data.find((p) => p.id === id);

test('?lang=de translates product text, prices stay untouched', async () => {
  const res = await request(app).get('/api/products?lang=de');
  const p = byId(res, 'apple');
  assert.equal(p.name, 'Roter Apfel');
  assert.equal(p.categoryName, 'Obst');
  assert.equal(p.price, 3);
  assert.equal(res.headers['content-language'], 'de');
});

test('default / unknown language returns the original English text', async () => {
  assert.equal(byId(await request(app).get('/api/products'), 'apple').name, 'Red Apple');
  assert.equal(byId(await request(app).get('/api/products?lang=fr'), 'apple').name, 'Red Apple');
  assert.equal(byId(await request(app).get('/api/products?lang=en'), 'apple').name, 'Red Apple');
});

test('missing or empty translations fall back field by field', async () => {
  const pl = byId(await request(app).get('/api/products?lang=pl'), 'apple');
  assert.equal(pl.name, 'Czerwone jabłko');
  assert.equal(pl.description, 'Crisp apples');                       // empty PL description → English
  assert.equal(byId(await request(app).get('/api/products?lang=de'), 'plain').name, 'No translation');
});

test('single-item endpoints, X-Lang header and other collections are translated', async () => {
  assert.equal((await request(app).get('/api/products/apple?lang=de')).body.data.name, 'Roter Apfel');
  assert.equal((await request(app).get('/api/products/apple').set('X-Lang', 'de')).body.data.name, 'Roter Apfel');
  assert.equal((await request(app).get('/api/categories?lang=de')).body.data[0].name, 'Obst');
  assert.equal((await request(app).get('/api/faqs?lang=de')).body.data[0].question, 'Kostenloser Versand?');
});

test('raw translation tables are not leaked to the storefront', async () => {
  const res = await request(app).get('/api/products?lang=de');
  assert.equal('translations' in byId(res, 'apple'), false);
});

test('search still matches the original text, whatever the display language', async () => {
  const res = await request(app).get('/api/products?lang=de&search=apple');
  assert.equal(res.body.data.length, 1);
});

test('admin endpoints are never localised and can store translations', async () => {
  const admin = bearer('admin');
  const list = await request(app).get('/api/admin/products?lang=de').set(admin);
  assert.equal(list.status, 200);
  const row = (list.body.data.products || list.body.data).find((p) => p.id === 'apple');
  assert.equal(row.name, 'Red Apple');
  assert.ok(row.translations.de);

  const created = await request(app).post('/api/admin/categories').set(admin)
    .send({ name: 'Herbs', translations: { de: { name: 'Kräuter' }, xx: { name: 'nope' } } });
  assert.equal(created.status, 201);
  assert.equal('xx' in created.body.data.translations, false, 'unsupported language codes are dropped');
  assert.equal((await request(app).get('/api/categories?lang=de')).body.data.find((c) => c.slug === 'herbs').name, 'Kräuter');
});

test('localizeDoc: unit behaviour', () => {
  assert.deepEqual(localizeDoc({ a: 'x', translations: { de: { a: 'y' } } }, 'de', ['a']), { a: 'y' });
  assert.deepEqual(localizeDoc({ a: 'x', translations: { de: { a: '  ' } } }, 'de', ['a']), { a: 'x' });
  assert.equal(localizeDoc(null, 'de', ['a']), null);
  assert.deepEqual(localizeDoc({ a: 'x', translations: { de: { b: 'z' } } }, 'de', ['a']), { a: 'x' }); // only whitelisted fields
});
