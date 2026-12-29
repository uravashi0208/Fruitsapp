/**
 * utils/localize.js — translated database content.
 *
 * Every translatable document may carry
 *     translations: { de: { name, description }, pl: { name, … } }
 * Public GET responses are overlaid with the requested language (`?lang=de` or `X-Lang: de`);
 * anything that has no translation silently falls back to the original (English) text.
 * Admin endpoints are never localised, so editors always see and edit the source text.
 */
const SUPPORTED = ['en', 'de', 'pl'];

/** Public path prefix → collection + translatable fields. */
const COLLECTION = { '/api/products': 'products', '/api/categories': 'categories', '/api/sliders': 'sliders', '/api/testimonials': 'testimonials', '/api/faqs': 'faqs', '/api/blogs': 'blogs' };

const FIELDS = {
  '/api/products':     ['name', 'description', 'shortDescription', 'categoryName', 'badge'],
  '/api/categories':   ['name', 'description'],
  '/api/sliders':      ['title', 'subtitle', 'buttonText'],
  '/api/testimonials': ['position', 'message'],
  '/api/faqs':         ['question', 'answer', 'category'],
  '/api/blogs':        ['title', 'excerpt', 'content', 'category'],
};

const pickLang = (req) => {
  const raw = String(req.query.lang || req.headers['x-lang'] || '').slice(0, 2).toLowerCase();
  return SUPPORTED.includes(raw) ? raw : 'en';
};

const localizeDoc = (doc, lang, fields) => {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return doc;
  const { translations, ...rest } = doc;          // never leak the raw translation tables
  const t = translations && translations[lang];
  if (!t || lang === 'en') return rest;
  for (const f of fields) if (typeof t[f] === 'string' && t[f].trim()) rest[f] = t[f];
  return rest;
};

const localizeData = (data, lang, fields) =>
  Array.isArray(data) ? data.map((d) => localizeDoc(d, lang, fields)) : localizeDoc(data, lang, fields);

/** Express middleware: wraps res.json for public GETs on translatable collections. */
const localizeResponses = (req, res, next) => {
  if (req.method !== 'GET') return next();
  const prefix = Object.keys(FIELDS).find((p) => req.path === p || req.path.startsWith(p + '/'));
  if (!prefix) return next();
  const lang = pickLang(req);
  res.setHeader('Content-Language', lang);
  res.vary('X-Lang');
  if (lang === 'en') return next();
  const json = res.json.bind(res);
  res.json = (body) => {
    if (!(body && body.success && body.data !== undefined)) return json(body);
    const translator = require('../services/translator');
    const list = Array.isArray(body.data) ? body.data : [body.data];
    translator.ensureTranslations(list, lang, FIELDS[prefix])
      .then(({ docs, changed }) => {
        if (changed.size) translator.persist(COLLECTION[prefix], changed);
        json({ ...body, data: localizeData(Array.isArray(body.data) ? docs : docs[0], lang, FIELDS[prefix]) });
      })
      .catch(() => json({ ...body, data: localizeData(body.data, lang, FIELDS[prefix]) }));
    return res;
  };
  next();
};

module.exports = { localizeResponses, localizeDoc, SUPPORTED, FIELDS };
