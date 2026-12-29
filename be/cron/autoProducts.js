/**
 * Adds 5 products every 2 days from the built-in list below. No n8n, sheet or AI key.
 * Photos are real photographs from Wikipedia / Wikimedia Commons.
 * Prices and stock are STARTING VALUES: check them in the admin panel.
 */
const { db } = require('../config/firebase');
const { uploadToFirebase } = require('../utils/upload');
const productService = require('../services/productService');
const logger = require('../utils/logger');

// name | Wikipedia article | category | price USD | unit | description
const CATALOG = `
Apple|Apple|fruits|3.20|kg|Crisp, sweet-tart apples for snacking and baking.
Carrot|Carrot|vegetables|1.60|kg|Crunchy carrots, good raw, roasted or in soups.
Banana|Banana|fruits|1.90|kg|Soft, sweet bananas, an easy everyday snack.
Tomato|Tomato|vegetables|3.50|kg|Juicy tomatoes for salads and sauces.
Dried apricots|Dried apricot|dried|6.50|pack|Chewy dried apricots with a tangy sweetness.
Orange|Orange (fruit)|fruits|2.80|kg|Juicy oranges, rich in vitamin C.
Broccoli|Broccoli|vegetables|3.00|kg|Fresh green florets for steaming or stir-fries.
Strawberry|Strawberry|fruits|5.50|pack|Fragrant strawberries, best eaten fresh.
Potato|Potato|vegetables|1.20|kg|All-purpose potatoes for mashing, frying and roasting.
Raisins|Raisin|dried|4.00|pack|Sweet raisins for baking and breakfast bowls.
Pear|Pear|fruits|3.40|kg|Tender, juicy pears.
Onion|Onion|vegetables|1.30|kg|Everyday cooking onions.
Lemon|Lemon|fruits|3.10|kg|Zesty lemons for drinks and dressings.
Cucumber|Cucumber|vegetables|2.20|kg|Cool, crisp cucumbers.
Dates|Date palm|dried|7.00|pack|Naturally sweet, soft dates.
Grapes|Grape|fruits|4.50|kg|Sweet table grapes.
Bell pepper|Bell pepper|vegetables|4.20|kg|Crunchy, mildly sweet peppers.
Mango|Mango|fruits|5.00|kg|Rich, tropical mangoes.
Cauliflower|Cauliflower|vegetables|2.90|pcs|Firm white cauliflower.
Almonds|Almond|dried|8.50|pack|Crunchy whole almonds.
Pineapple|Pineapple|fruits|3.60|pcs|Sweet and tangy pineapple.
Spinach|Spinach|vegetables|3.80|pack|Tender spinach leaves.
Watermelon|Watermelon|fruits|4.00|pcs|Refreshing watermelon.
Garlic|Garlic|vegetables|6.00|kg|Aromatic garlic bulbs.
Walnuts|Walnut|dried|9.00|pack|Walnuts for snacking and baking.
Kiwi|Kiwifruit|fruits|4.30|kg|Tart-sweet green kiwis.
Cabbage|Cabbage|vegetables|1.50|pcs|Crisp cabbage for slaws and stews.
Peach|Peach|fruits|4.60|kg|Juicy, fragrant peaches.
Pumpkin|Pumpkin|vegetables|2.00|kg|Sweet pumpkin for soups and roasting.
Cashews|Cashew|dried|9.50|pack|Buttery cashew nuts.
Cherry|Cherry|fruits|7.50|kg|Glossy, sweet cherries.
Eggplant|Eggplant|vegetables|3.30|kg|Glossy eggplants for grilling and curries.
Plum|Plum|fruits|3.90|kg|Sweet, juicy plums.
Zucchini|Zucchini|vegetables|2.60|kg|Mild, tender zucchini.
Prunes|Prune|dried|5.00|pack|Soft dried plums.
Pomegranate|Pomegranate|fruits|5.20|kg|Ruby seeds with a sweet-tart taste.
Beetroot|Beetroot|vegetables|1.80|kg|Earthy, sweet beetroot.
Avocado|Avocado|fruits|2.00|pcs|Creamy avocados.
Ginger|Ginger|vegetables|6.50|kg|Fresh, warming ginger root.
Pistachios|Pistachio|dried|11.00|pack|Roasted-snack favourite pistachios.
`.trim().split('\n').map((line) => {
  const [name, wiki, category, price, unit, description] = line.split('|');
  return { name, wiki, category, price: Number(price), unit, description };
});

const PER_RUN = 5;
const GAP_MS = 48 * 3600 * 1000;
const headers = { 'User-Agent': `VegefoodsShop/1.0 (${process.env.MAIL_USER || process.env.CLIENT_URL || 'shop'})` };

const isWikimedia = (u) => /^https:\/\/[a-z]+\.wikimedia\.org\//.test(u || '');

/** Tries two Wikipedia APIs; the error says what each one answered. */
const findPhotoUrl = async (title) => {
  const t = encodeURIComponent(title);
  const sources = [
    [`https://en.wikipedia.org/api/rest_v1/page/summary/${t}`,
      (j) => j.thumbnail?.source || j.originalimage?.source],
    [`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=960&titles=${t}`,
      (j) => j.query?.pages?.[0]?.thumbnail?.source],
  ];
  const problems = [];
  for (const [url, pick] of sources) {
    try {
      const res = await fetch(url, { headers });
      if (!res.ok) { problems.push(`HTTP ${res.status}`); continue; }
      const src = pick(await res.json());
      if (isWikimedia(src)) return src;
      problems.push(src ? `unexpected image address ${String(src).slice(0, 60)}` : 'no image in reply');
    } catch (e) {
      problems.push(e.message);
    }
  }
  throw new Error(`No photo for "${title}": ${problems.join(' / ')}`);
};

const fetchPhoto = async (title) => {
  const src = await findPhotoUrl(title);
  let img = await fetch(src.replace(/\/\d+px-/, '/960px-'), { headers });
  if (!img.ok) img = await fetch(src, { headers });
  if (!img.ok) throw new Error(`Photo download HTTP ${img.status}`);
  const parts = src.split('?')[0].split('/');
  const file = src.includes('/thumb/') ? parts[parts.length - 2] : parts[parts.length - 1];
  return { buffer: Buffer.from(await img.arrayBuffer()), credit: `https://commons.wikimedia.org/wiki/File:${file}` };
};

let running = false;
const addProducts = async () => {
  if (running) return [];
  running = true;
  try {
    const stateRef = db.collection('automation_state').doc('auto_products');
    const state = (await stateRef.get()).data() || {};
    if (Date.now() - (state.lastRun || 0) < GAP_MS) return [];
    const [cats, products] = await Promise.all([db.collection('categories').get(), db.collection('products').get()]);
    const names = new Set([...(state.names || []), ...products.docs.map((d) => String(d.data().name).toLowerCase())]);
    const added = [];
    for (const item of CATALOG) {
      if (added.length >= PER_RUN) break;
      const key = item.name.toLowerCase();
      if (names.has(key)) continue;
      try {
        const { buffer, credit } = await fetchPhoto(item.wiki);
        const url = await uploadToFirebase(buffer, `${key}.jpg`, 'image/jpeg', 'products');
        const cat = cats.docs.map((d) => ({ id: d.id, ...d.data() }))
          .find((c) => [c.slug, c.name].some((v) => String(v || '').toLowerCase().startsWith(item.category)));
        const categoryId = cat?.slug || cat?.id || item.category;
        await productService.createProduct({
          name: item.name, price: item.price, unit: item.unit, stock: 50, isNew: true,
          description: `${item.description}\n\nPhoto: ${credit}`, shortDescription: item.description,
          category: categoryId, categoryId, categoryName: cat?.name || item.category,
          status: process.env.AUTO_PRODUCTS_PUBLISH === 'true' ? 'active' : 'inactive',
        }, url);
        added.push(key);
      } catch (e) {
        logger.warn(`[auto-products] ${item.name} skipped: ${e.message}`);
      }
    }
    if (added.length) await stateRef.set({ lastRun: Date.now(), names: [...(state.names || []), ...added] });
    logger.info(`[auto-products] added ${added.length}`);
    return added;
  } finally {
    running = false;
  }
};

const startAutoProductsCron = () => {
  if (process.env.AUTO_PRODUCTS !== 'true') return;
  const run = () => addProducts().catch((e) => logger.error(`[auto-products] ${e.message}`));
  setTimeout(run, 10000); // on start, then hourly; the 48 h gap is kept in the database
  setInterval(run, 3600 * 1000);
};

module.exports = { fetchPhoto, startAutoProductsCron, addProducts, CATALOG };