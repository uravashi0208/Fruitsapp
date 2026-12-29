/**
 * POST /api/automation/products  (used by n8n)
 * Own secret key instead of an admin login; it can only ADD products.
 */
const crypto = require('crypto');
const { Router } = require('express');
const cloudinary = require('cloudinary').v2;
require('../utils/upload'); // configures cloudinary
const { db } = require('../config/firebase');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const { productSchema, validate } = require('../validations/schemas');
const productService = require('../services/productService');
const { success } = require('../utils/response');

const PER_RUN = 5;
const GAP_MS = 47 * 3600 * 1000; // "every 2 days", with slack for scheduler jitter

const requireKey = (req, res, next) => {
  const key = process.env.AUTOMATION_API_KEY || '';
  const hash = (v) => crypto.createHash('sha256').update(v).digest();
  if (key.length < 32 || !crypto.timingSafeEqual(hash(key), hash(req.get('x-automation-key') || '')))
    return next(new AppError('Invalid automation key.', 401));
  next();
};

const router = Router();

const allProducts = async () => (await db.collection('products').get()).docs.map((d) => d.data());

// names already in the shop, so the AI does not suggest them again
router.get('/names', requireKey, asyncHandler(async (req, res) =>
  success(res, { names: (await allProducts()).map((p) => p.name) })));

/** AI writes the text (JSON array), the server attaches a real photo and publishes. */
router.post('/ai-products', requireKey, asyncHandler(async (req, res) => {
  const { fetchPhoto } = require('../cron/autoProducts');
  const manualPrice = Number(req.body.price) || 0; // typed by the owner in the n8n form
  const stateRef = db.collection('automation_state').doc('ai_products');
  if (!manualPrice && Date.now() - ((await stateRef.get()).data()?.lastRun || 0) < GAP_MS)
    return success(res, { skipped: true, created: [], errors: [] });

  let items;
  try {
    const text = String(req.body.text || '');
    items = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
    if (!Array.isArray(items)) throw new Error();
  } catch { throw new AppError('AI reply was not a JSON list.', 422); }

  const names = new Set((await allProducts()).map((p) => String(p.name).toLowerCase()));
  const cats = (await db.collection('categories').get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  const created = [];
  const errors = [];
  for (const item of items.slice(0, manualPrice ? 1 : PER_RUN)) {
    const name = String(item.name || '').trim();
    try {
      if (!name || names.has(name.toLowerCase())) throw new Error('Empty or already in the shop');
      const price = manualPrice || Number(item.price);
      if (!(price > 0)) throw new Error('No price');
      const wanted = String(item.category || '').toLowerCase();
      const cat = cats.find((c) => [c.slug, c.name].some((v) => String(v || '').toLowerCase() === wanted));
      if (!cat) throw new Error(`Unknown category "${item.category}"`);
      const { buffer, credit } = await fetchPhoto(item.wikiTitle || name);
      const url = await require('../utils/upload').uploadToFirebase(buffer, 'p.jpg', 'image/jpeg', 'products');
      const categoryId = cat.slug || cat.id;
      const data = validate(productSchema, {
        name, price, unit: item.unit || 'kg', stock: 50, isNew: true, tags: item.tags || [],
        shortDescription: item.shortDescription || '',
        description: `${item.description || ''}\n\nPhoto: ${credit}`, category: categoryId,
      });
      await productService.createProduct({ ...data, categoryId, categoryName: cat.name }, url, []);
      names.add(name.toLowerCase());
      created.push(name);
    } catch (e) { errors.push({ name, error: e.message }); }
  }
  if (created.length && !manualPrice) await stateRef.set({ lastRun: Date.now() });
  success(res, { skipped: false, created, errors });
}));
router.post('/products', requireKey, asyncHandler(async (req, res) => {
  const rows = Array.isArray(req.body.rows) ? req.body.rows : [];
  const stateRef = db.collection('automation_state').doc('products');
  const state = (await stateRef.get()).data() || {};
  if (Date.now() - (state.lastRun || 0) < GAP_MS) return success(res, { skipped: true, created: [], errors: [] });

  const [cats, products] = await Promise.all([db.collection('categories').get(), db.collection('products').get()]);
  const done = new Set([...(state.skus || []), ...products.docs.map((d) => d.data().sku)]);
  const created = [];
  const errors = [];

  for (const row of rows) {
    if (created.length >= PER_RUN) break;
    const sku = String(row.sku || '').trim();
    if (!sku || done.has(sku)) continue;
    try {
      const missing = ['name', 'category', 'price', 'stock', 'unit', 'description', 'imageUrl']
        .filter((f) => !String(row[f] ?? '').trim());
      if (missing.length) throw new Error(`Missing: ${missing.join(', ')}`);
      if (!(Number(row.price) > 0)) throw new Error('Price must be above 0');
      if (!/^https:\/\//i.test(row.imageUrl)) throw new Error('imageUrl must start with https://');
      const wanted = String(row.category).trim().toLowerCase();
      const cat = cats.docs.map((d) => ({ id: d.id, ...d.data() }))
        .find((c) => [c.slug, c.name].some((v) => String(v || '').toLowerCase() === wanted));
      if (!cat) throw new Error(`Unknown category "${row.category}"`);

      const { imageUrl, ...fields } = row;
      const clean = Object.fromEntries(Object.entries(fields).filter(([, v]) => String(v).trim() !== ''));
      const data = validate(productSchema, { isNew: true, ...clean, category: cat.slug || cat.id });
      // Cloudinary downloads the picture itself, so our server never opens the URL.
      const image = await cloudinary.uploader.upload(imageUrl, { folder: 'products', resource_type: 'image' });
      await productService.createProduct(
        { ...data, categoryId: cat.slug || cat.id, categoryName: cat.name }, image.secure_url, []);
      created.push(sku);
      done.add(sku);
    } catch (e) {
      errors.push({ sku, error: e.message });
    }
  }
  if (created.length) await stateRef.set({ lastRun: Date.now(), skus: [...(state.skus || []), ...created] });
  success(res, { skipped: false, created, errors });
}));

module.exports = router;
