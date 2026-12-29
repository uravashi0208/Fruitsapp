/**
 * Pre-translate ALL database content (products, categories, banners, FAQ, testimonials, blog)
 * into German and Polish, so the storefront never has to wait for the provider.
 *
 *   DEEPL_API_KEY=… npm run translate                 # de + pl
 *   DEEPL_API_KEY=… npm run translate -- --lang=de    # one language
 *   npm run translate -- --force                      # redo machine translations
 * Human-entered translations are never overwritten.
 */
const { db } = require('../config/firebase');
const translator = require('../services/translator');
const { FIELDS } = require('../utils/localize');

const COLLECTIONS = { '/api/products': 'products', '/api/categories': 'categories', '/api/sliders': 'sliders', '/api/testimonials': 'testimonials', '/api/faqs': 'faqs', '/api/blogs': 'blogs' };

// drop machine translations (those with a source hash) so they get redone; keep human ones
const stripMachineTranslations = (lang) => (doc) => {
  const cur = doc.translations?.[lang];
  if (!cur?._h) return doc;
  const kept = Object.fromEntries(Object.entries(cur).filter(([k]) => k !== '_h' && !(k in cur._h)));
  return { ...doc, translations: { ...doc.translations, [lang]: kept } };
};

const run = async () => {
  if (!translator.enabled()) {
    console.error('No translation provider configured. Set DEEPL_API_KEY, GOOGLE_TRANSLATE_API_KEY or LIBRETRANSLATE_URL.');
    process.exit(1);
  }
  const arg = process.argv.find((a) => a.startsWith('--lang='));
  const langs = arg ? arg.slice(7).split(',') : ['de', 'pl'];
  const force = process.argv.includes('--force');
  let total = 0;
  for (const [prefix, col] of Object.entries(COLLECTIONS)) {
    const snap = await db.collection(col).get();
    for (const lang of langs) {
      let docs = snap.docs.map((d) => d.data());
      if (force) docs = docs.map(stripMachineTranslations(lang));
      for (let i = 0; i < docs.length; i += 25) {
        const { changed } = await translator.ensureTranslations(docs.slice(i, i + 25), lang, FIELDS[prefix]);
        if (changed.size) { await translator.persist(col, changed); total += changed.size; }
      }
    }
    console.log(`✔ ${col}`);
  }
  console.log(`Done — ${total} document updates.`);
};
run().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
