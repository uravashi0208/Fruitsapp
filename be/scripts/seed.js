/**
 * scripts/seed.js — demo data for the Firestore emulator (used by `docker compose up`).
 *   node scripts/seed.js          seed once (skips if already seeded)
 *   node scripts/seed.js --force  wipe the demo collections and seed again
 *
 * Refuses to run against a real Firebase project: FIRESTORE_EMULATOR_HOST must be set.
 */
require('dotenv').config();
if (!process.env.FIRESTORE_EMULATOR_HOST && !process.env.DEMO_IN_MEMORY) {
  console.error('✖ FIRESTORE_EMULATOR_HOST is not set — refusing to seed a real Firestore project.');
  process.exit(1);
}
process.env.JWT_SECRET ||= 'demo-secret-change-me';
process.env.FIREBASE_PROJECT_ID ||= 'vegefoods-demo';

const bcrypt = require('bcryptjs');
const { db, FieldValue } = require('../config/firebase');

const IMG = (n) => `/images/demo/${n}.jpg`;
const now = () => FieldValue.serverTimestamp();
const daysAgo = (d) => new Date(Date.now() - d * 864e5).toISOString();
const TR = require('./seedTranslations');
const COLLECTIONS = ['settings', 'sliders', 'categories', 'products', 'testimonials', 'blogs', 'faqs', 'coupons', 'users', 'admins', 'orders', 'reviews', 'meta'];

const categories = [
  ['fruits', 'Fruits', 'Sun-ripened and seasonal', 'category-2'],
  ['vegetables', 'Vegetables', 'Farm to table', 'category-1'],
  ['juice', 'Juice', 'Cold-pressed, no added sugar', 'category-3'],
  ['dried', 'Dried', 'Naturally sweet snacks', 'category-4'],
];

// slug, name, category, price, originalPrice, stock, rating, reviews, featured, new, tags, description
const products = [
  ['red-apple', 'Red Apple', 'fruits', 3.2, 4.0, 120, 4.8, 42, true, false, ['sweet', 'crisp'], 'Crisp, juicy apples picked at peak ripeness. Perfect for snacking, baking or slicing into a salad.'],
  ['banana', 'Organic Banana', 'fruits', 2.1, null, 200, 4.6, 31, false, false, ['organic', 'snack'], 'Creamy organic bananas, ripened naturally and delivered green-tipped so they last all week.'],
  ['strawberry', 'Strawberries 500g', 'fruits', 5.9, 7.2, 60, 4.9, 58, true, true, ['sweet', 'berries'], 'Fragrant, ruby-red strawberries from a family farm. Best eaten the day they arrive.'],
  ['orange', 'Navel Orange', 'fruits', 2.8, null, 150, 4.5, 19, false, false, ['citrus', 'vitamin-c'], 'Seedless navel oranges, bursting with vitamin C and easy to peel.'],
  ['mango', 'Alphonso Mango', 'fruits', 6.5, 8.0, 40, 4.9, 77, true, true, ['tropical', 'premium'], 'The king of mangoes: buttery, fibre-free and intensely aromatic.'],
  ['watermelon', 'Watermelon', 'fruits', 7.9, null, 25, 4.4, 12, false, false, ['summer', 'hydrating'], 'A whole seedless watermelon — cold, sweet and ridiculously refreshing.'],
  ['carrot', 'Organic Carrots 1kg', 'vegetables', 2.4, null, 180, 4.7, 36, true, false, ['organic', 'root'], 'Sweet, crunchy carrots grown without pesticides. Great raw, roasted or juiced.'],
  ['broccoli', 'Broccoli Crown', 'vegetables', 2.9, 3.5, 90, 4.6, 24, false, false, ['green', 'fibre'], 'Tight, deep-green crowns. Steam for three minutes and you’re done.'],
  ['tomato', 'Vine Tomatoes', 'vegetables', 4.2, null, 110, 4.8, 53, true, false, ['salad', 'sun-ripened'], 'Vine-ripened tomatoes with real flavour — nothing like the supermarket kind.'],
  ['bell-pepper', 'Mixed Bell Peppers', 'vegetables', 3.7, null, 0, 4.5, 15, false, false, ['colourful', 'roast'], 'A red, yellow and green trio. Currently out of stock — back on Friday.'],
  ['spinach', 'Baby Spinach 250g', 'vegetables', 2.5, null, 3, 4.7, 28, false, true, ['leafy', 'iron'], 'Tender, pre-washed baby spinach. Only a few bags left.'],
  ['corn', 'Sweet Corn (2 cobs)', 'vegetables', 2.2, null, 75, 4.3, 9, false, false, ['bbq', 'sweet'], 'Sweet corn picked this morning. Grill it, boil it, or eat it raw.'],
  ['orange-juice', 'Fresh Orange Juice 1L', 'juice', 5.5, 6.5, 50, 4.8, 44, true, false, ['cold-pressed', 'no-sugar'], 'Cold-pressed from 100 % oranges — nothing added, nothing taken away.'],
  ['green-juice', 'Green Detox Juice 500ml', 'juice', 4.9, null, 35, 4.2, 17, false, true, ['detox', 'vegan'], 'Spinach, cucumber, apple, lemon and ginger in a bottle.'],
  ['raisins', 'Sun-dried Raisins 300g', 'dried', 3.4, null, 140, 4.4, 14, false, false, ['snack', 'baking'], 'Plump, naturally sweet raisins with no added sugar or oil.'],
  ['dried-mango', 'Dried Mango Slices 200g', 'dried', 4.6, 5.4, 85, 4.9, 61, true, false, ['snack', 'tropical'], 'Soft, chewy slices of sun-dried mango. Dangerously snackable.'],
];

// product translations also carry the translated category name (shown on cards)
const withCategory = (t, cat) => Object.fromEntries(Object.entries(t).map(([l, v]) => [l, { ...v, categoryName: TR.categories[cat][l].name }]));

const run = async ({ force = process.argv.includes('--force') } = {}) => {
  const marker = db.collection('meta').doc('seed');
  if ((await marker.get()).exists && !force) { console.log('✔ Demo data already present — nothing to do (use --force to reseed).'); return; }
  if (force) for (const c of COLLECTIONS) for (const d of (await db.collection(c).get()).docs) await d.ref.delete();

  // Settings
  await db.collection('settings').doc('site').set({
    siteName: 'Vegefoods', email: 'hello@vegefoods.dev', phone: '+48 22 123 45 67', address: 'ul. Zielona 12, 00-001 Warsaw',
    aboutUs: 'Vegefoods delivers fresh, organic produce from local farms straight to your door.',
    metaTitle: 'Vegefoods — Fresh Organic Delivery', metaDescription: 'Order fresh organic vegetables, fruits and juices online.',
    logo: '', favicon: '', shippingThreshold: 100, shippingFee: 9.99, updatedAt: now(),
  });

  // Sliders
  const slides = [
    ['Fresh from the farm, *to your door*', 'Seasonal fruit and vegetables, picked this morning.', 'Shop now', '/shop', 'slide-1'],
    ['Cold-pressed juices', 'No sugar. No shortcuts. Just fruit.', 'See juices', '/shop?category=juice', 'slide-2'],
    ['Free shipping over $100', 'Stock up the basket — we’ll carry it.', 'Start shopping', '/shop', 'slide-3'],
  ];
  for (const [i, [title, subtitle, buttonText, buttonLink, img]] of slides.entries())
    await db.collection('sliders').doc(`slide-${i + 1}`).set({ id: `slide-${i + 1}`, title, subtitle, buttonText, buttonLink, image: IMG(img), sortOrder: i + 1, status: 'active', translations: TR.sliders[i], createdAt: now(), updatedAt: now() });

  // Categories
  for (const [i, [slug, name, description, img]] of categories.entries())
    await db.collection('categories').doc(slug).set({ id: slug, name, slug, description, image: `/images/${img}.jpg`, status: 'active', sortOrder: i + 1, translations: TR.categories[slug], createdAt: now(), updatedAt: now() });

  // Products (newest first by creation order)
  for (const [i, [slug, name, category, price, originalPrice, stock, rating, reviews, isFeatured, isNew, tags, description]] of products.entries()) {
    const created = new Date(Date.now() - i * 36e5);
    await db.collection('products').doc(slug).set({
      id: slug, name, slug, description, shortDescription: description.split('.')[0] + '.', categoryId: category, categoryName: categories.find((c) => c[0] === category)[1], category,
      price, originalPrice, discount: originalPrice ? Math.round((1 - price / originalPrice) * 100) : null, sku: `VF-${slug.toUpperCase().slice(0, 6)}`,
      stock, unit: 'pcs', thumbnail: IMG(slug), image: IMG(slug), images: [IMG(slug)], tags, isFeatured, isNew, badge: isNew ? 'New' : '', status: stock === 0 ? 'out_of_stock' : 'active',
      rating, reviews, reviewCount: reviews, translations: withCategory(TR.products[slug], category), createdAt: created, updatedAt: created,
    });
  }

  // Testimonials, FAQs, blogs, coupons
  [['Asha Patel', 'Home cook', 'The tomatoes taste like my grandmother’s garden. I’ve stopped buying vegetables anywhere else.'], ['Marek Nowak', 'Café owner', 'Reliable, fresh and always on time. Our customers notice the difference in the salads.'], ['Julia Kowalska', 'Busy parent', 'Ordering takes two minutes and the kids actually eat the fruit now.']]
    .forEach(([name, position, message], i) => db.collection('testimonials').doc(`t${i + 1}`).set({ id: `t${i + 1}`, name, position, message, rating: 5, avatar: '/images/person_1.jpg', translations: TR.testimonials[i], status: 'active', createdAt: now(), updatedAt: now() }));
  [['How fast is delivery?', 'Orders placed before 2 pm arrive the next day in Warsaw; elsewhere in 3–5 days.', 'Shipping'], ['Is shipping free?', 'Yes — on every order over $100. Otherwise it’s $9.99.', 'Shipping'], ['Can I return fresh produce?', 'If something isn’t right, tell us within 24 hours and we’ll refund or replace it.', 'Returns'], ['Which payment methods do you accept?', 'Cards, Apple Pay, Google Pay, PayPal, BLIK and cash on delivery.', 'Payments'], ['Are your products organic?', 'Items tagged “organic” are certified; the rest come from small local farms.', 'Products']]
    .forEach(([question, answer, category], i) => db.collection('faqs').doc(`f${i + 1}`).set({ id: `f${i + 1}`, question, answer, category, sortOrder: i + 1, translations: TR.faqs[i], status: 'active', createdAt: now(), updatedAt: now() }));
  [['Seasonal eating: what to buy in winter', 'Root vegetables, citrus and cabbage are at their best right now.', ['seasonal', 'tips']], ['5 ways to use up a bag of spinach', 'From smoothies to a five-minute pasta sauce.', ['recipes']], ['Why cold-pressed juice tastes different', 'No heat means more flavour — here’s how it works.', ['juice', 'health']]]
    .forEach(([title, excerpt, tags], i) => db.collection('blogs').doc(`b${i + 1}`).set({ id: `b${i + 1}`, title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''), excerpt, content: `<p>${excerpt}</p><p>Fresh produce, explained simply. This is demo content seeded for the portfolio build.</p>`, cover: `/images/image_${[1, 2, 3][i]}.jpg`, tags, status: 'published', author: 'Vegefoods Team', authorName: 'Vegefoods Team', category: 'Guides', translations: TR.blogs[i], views: 120 - i * 30, publishedAt: daysAgo(i * 6 + 1), createdAt: now(), updatedAt: now() }));
  await db.collection('coupons').doc('welcome10').set({ id: 'welcome10', code: 'WELCOME10', type: 'percent', value: 10, minOrder: 0, maxUses: null, usedCount: 0, expiresAt: null, status: 'active', createdAt: now(), updatedAt: now() });
  await db.collection('coupons').doc('fiver').set({ id: 'fiver', code: 'FIVER', type: 'fixed', value: 5, minOrder: 30, maxUses: null, usedCount: 0, expiresAt: null, status: 'active', createdAt: now(), updatedAt: now() });

  // Accounts
  const hash = (p) => bcrypt.hash(p, 10);
  const account = async (col, uid, name, email, password, role) =>
    db.collection(col).doc(uid).set({ uid, name, email, phone: '', role, status: 'active', passwordHash: await hash(password), avatar: '', createdAt: now(), updatedAt: now(), lastLogin: null });
  await account('users', 'demo-user', 'Demo Customer', 'demo@vegefoods.dev', 'demo1234', 'user');
  await account('admins', 'demo-admin', 'Demo Admin', 'admin@vegefoods.dev', 'admin1234', 'admin');

  // Orders through the real service (totals, stock deduction, status history)
  const orderService = require('../services/orderService');
  const billing = { firstName: 'Demo', lastName: 'Customer', email: 'demo@vegefoods.dev', phone: '+48500100200', address: 'ul. Marszałkowska 1', city: 'Warsaw', state: 'MZ', zip: '00-001', country: 'PL' };
  const lines = (...a) => a.map(([slug, qty]) => { const p = products.find((x) => x[0] === slug); return { productId: slug, name: p[1], price: p[3], quantity: qty, image: IMG(slug) }; });
  const samples = [['delivered', lines(['red-apple', 5], ['carrot', 2]), 'card'], ['shipped', lines(['strawberry', 2], ['orange-juice', 1]), 'paypal'], ['processing', lines(['mango', 3], ['dried-mango', 2]), 'cod'], ['pending', lines(['tomato', 4]), 'cod']];
  for (const [i, [status, items, method]] of samples.entries()) {
    const o = await orderService.createOrder({ items, billing, payment: { method, status: method === 'cod' ? 'pending' : 'paid' } }, 'demo-user');
    await db.collection('orders').doc(o.id).update({ status, createdAt: new Date(Date.now() - (samples.length - i) * 2 * 864e5) });
  }

  await marker.set({ seededAt: new Date().toISOString() });
  console.log(`✔ Seeded: ${products.length} products, ${categories.length} categories, 4 orders, 2 coupons.`);
  console.log('  Customer  demo@vegefoods.dev  / demo1234');
  console.log('  Admin     admin@vegefoods.dev / admin1234');
};

module.exports = { run };
if (require.main === module) run().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
