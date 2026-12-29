const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fake } = require('./helpers/testApp');
const translator = require('../services/translator');

// Fake provider: wraps text so we can see it was translated, keeps HTML tags intact like DeepL.
let calls = [];
const provider = async (texts, lang) => { calls.push({ texts, lang }); return texts.map((t) => `[${lang}] ${t}`); };
const wait = () => new Promise((r) => setTimeout(r, 30));

test.beforeEach(() => {
  fake.reset();
  calls = [];
  translator._setProvider(provider);
  fake.seed('sliders', 's1', { id: 's1', title: 'Nature\'s Rainbow on *Your Plate*', subtitle: 'Fresh & local', buttonText: 'Explore Now', status: 'active', sortOrder: 1 });
  fake.seed('products', 'a', { id: 'a', name: 'Apple', description: 'Crisp', categoryName: 'Fruits', price: 1, stock: 2, status: 'active', category: 'fruits', createdAt: '2026-01-01T00:00:00Z' });
  fake.seed('products', 'b', { id: 'b', name: 'Pear', description: 'Crisp', categoryName: 'Fruits', price: 1, stock: 2, status: 'active', category: 'fruits', createdAt: '2026-01-02T00:00:00Z' });
});
test.after(() => translator._setProvider(null));

test('untranslated database text is translated on first request and stored', async () => {
  const res = await request(app).get('/api/sliders?lang=de');
  const s = res.body.data[0];
  assert.equal(s.buttonText, '[de] Explore Now');
  assert.equal(s.subtitle, '[de] Fresh &amp; local'.replace('&amp;', '&'));   // markup is escaped for the provider and restored
  assert.equal(s.title, "[de] Nature's Rainbow on *Your Plate*");            // *emphasis* survives the round trip
  await wait();
  const stored = fake.dump('sliders').s1.translations.de;
  assert.equal(stored.buttonText, '[de] Explore Now');
  assert.ok(stored._h.buttonText, 'source hash stored');
});

test('the second request is served from the database: provider not called again', async () => {
  await request(app).get('/api/sliders?lang=de');
  await wait();
  const n = calls.length;
  const again = await request(app).get('/api/sliders?lang=de');
  assert.equal(again.body.data[0].buttonText, '[de] Explore Now');
  assert.equal(calls.length, n);
});

test('identical strings are sent once, in one batch', async () => {
  await request(app).get('/api/products?lang=pl');
  assert.equal(calls.length, 1);
  const crisp = calls[0].texts.filter((t) => t === 'Crisp');
  assert.equal(crisp.length, 1);
});

test('English requests never call the provider', async () => {
  await request(app).get('/api/products');
  await request(app).get('/api/products?lang=en');
  assert.equal(calls.length, 0);
});

test('a human translation is never overwritten, a machine one is redone when the source changes', async () => {
  fake.seed('products', 'a', { ...fake.dump('products').a, translations: { de: { name: 'Roter Apfel' } } });   // human: no hash
  const res = await request(app).get('/api/products?lang=de');
  assert.equal(res.body.data.find((p) => p.id === 'a').name, 'Roter Apfel');
  assert.ok(!calls.some((c) => c.texts.includes('Apple')));

  await wait();
  const machine = fake.dump('products').b.translations.de;
  assert.equal(machine.name, '[de] Pear');
  fake.seed('products', 'b', { ...fake.dump('products').b, name: 'Conference Pear' });     // editor changes the English text
  const res2 = await request(app).get('/api/products?lang=de');
  assert.equal(res2.body.data.find((p) => p.id === 'b').name, '[de] Conference Pear');
});

test('provider failure falls back to the original text, never an error', async () => {
  translator._setProvider(async () => { throw new Error('quota exceeded'); });
  const res = await request(app).get('/api/products?lang=de');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.find((p) => p.id === 'a').name, 'Apple');
  assert.equal(fake.dump('products').a.translations, undefined);
});

test('no provider configured → English, no error', async () => {
  translator._setProvider(null);
  delete process.env.DEEPL_API_KEY; delete process.env.GOOGLE_TRANSLATE_API_KEY; delete process.env.LIBRETRANSLATE_URL;
  const res = await request(app).get('/api/products?lang=de');
  assert.equal(res.body.data.find((p) => p.id === 'a').name, 'Apple');
});

test('encode/decode: markup, ampersands and entities round-trip', () => {
  assert.equal(translator._encode('Fresh *harvest* & more <b>', false), 'Fresh <em>harvest</em> &amp; more &lt;b&gt;');
  assert.equal(translator._decode('Frische <em>Ernte</em> &amp; mehr &#39;x&#39;', false), "Frische *Ernte* & mehr 'x'");
  assert.equal(translator._decode('<p>Hallo</p>', true), '<p>Hallo</p>');
});
