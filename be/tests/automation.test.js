const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fake } = require('./helpers/testApp');
const cloudinary = require('cloudinary').v2;

test('n8n endpoint: needs key, adds 5, then waits 2 days', async () => {
  process.env.AUTOMATION_API_KEY = 'k'.repeat(40);
  cloudinary.uploader.upload = async () => ({ secure_url: 'https://res.cloudinary.com/x/a.jpg' });
  fake.seed('categories', 'c1', { id: 'c1', slug: 'fruits', name: 'Fruits' });
  const rows = Array.from({ length: 7 }, (_, i) => ({ sku: `T-${i}`, name: `Item ${i}`, category: 'Fruits', price: '3', originalPrice: '', stock: '5', unit: 'kg', description: 'd', imageUrl: 'https://example.com/a.jpg' }));
  const send = (key) => request(app).post('/api/automation/products').set('X-Automation-Key', key).send({ rows });
  assert.equal((await send('wrong')).status, 401);
  const first = await send('k'.repeat(40));
  assert.deepEqual(first.body.data.errors, []);
  assert.equal(first.body.data.created.length, 5);
  assert.equal((await send('k'.repeat(40))).body.data.skipped, true);
});

test('AI products: publishes with a photo; the form price wins', async (t) => {
  cloudinary.uploader.upload_stream = (o, cb) => ({ end: () => cb(null, { secure_url: 'https://res.cloudinary.com/x/b.jpg' }) });
  t.mock.method(global, 'fetch', async (url) => String(url).includes('/summary/')
    ? { ok: true, json: async () => ({ thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/A.jpg/320px-A.jpg' } }) }
    : { ok: true, arrayBuffer: async () => Uint8Array.from([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0]).buffer });
  const res = await request(app).post('/api/automation/ai-products').set('X-Automation-Key', 'k'.repeat(40))
    .send({ price: 9, text: '```json\n[{"name":"Fig","category":"fruits","price":1,"description":"d"}]\n```' });
  assert.deepEqual(res.body.data.errors, []);
  const fig = Object.values(fake.dump('products')).find((p) => p.name === 'Fig');
  assert.equal(fig.price, 9);
  assert.equal(fig.status, 'active');
});
