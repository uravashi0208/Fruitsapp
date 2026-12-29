const test = require('node:test');
const assert = require('node:assert/strict');
const { fake } = require('./helpers/testApp');
const cloudinary = require('cloudinary').v2;
const { addProducts } = require('../cron/autoProducts');

test('adds 5 inactive products with a photo, then waits 2 days', async (t) => {
  cloudinary.uploader.upload_stream = (opts, cb) => ({ end: () => cb(null, { secure_url: 'https://res.cloudinary.com/x/a.jpg' }) });
  t.mock.method(global, 'fetch', async (url) => String(url).includes('/summary/')
    ? { ok: true, json: async () => ({ thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/A.jpg/320px-A.jpg' } }) }
    : { ok: true, arrayBuffer: async () => Uint8Array.from([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0]).buffer });
  assert.equal((await addProducts()).length, 5);
  const made = Object.values(fake.dump('products')).filter((p) => p.thumbnail.includes('cloudinary'));
  assert.equal(made.length, 5);
  assert.ok(made.every((p) => p.status === 'inactive'));
  assert.equal((await addProducts()).length, 0);
});
