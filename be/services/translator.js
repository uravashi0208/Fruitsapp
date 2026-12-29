/**
 * services/translator.js — automatic translation of database content, cached in the database.
 *
 * When a storefront request asks for ?lang=de|pl and a document has no (or an outdated)
 * translation for a field, the missing strings are sent to a translation provider in ONE batch,
 * the result is written back into  doc.translations[lang]  and reused from then on.
 *   • Human translations (entered via the API) are never overwritten.
 *   • Machine translations remember a hash of the source text (`_h`), so when an editor changes
 *     the English text the next request re-translates it.
 *   • If no provider is configured, or it fails, the original text is shown — never an error.
 *
 * Providers (set one):
 *   DEEPL_API_KEY                (free keys end with ":fx")
 *   GOOGLE_TRANSLATE_API_KEY     (Cloud Translation v2)
 *   LIBRETRANSLATE_URL [+ LIBRETRANSLATE_API_KEY]   (self-hosted, free)
 * Pre-translate everything once with:  npm run translate
 */
const crypto = require('crypto');
const logger = require('../utils/logger');

const LANG_CODE = { de: 'DE', pl: 'PL' };
const HTML_FIELDS = new Set(['content']);          // already HTML: pass through untouched
const MAX_STRINGS_PER_REQUEST = 120;
const CHUNK = 40;
const CACHE_MAX = 5000;

const cache = new Map();      // `${lang}|${text}` → translation
const inflight = new Map();   // same key → Promise
let providerOverride = null;  // tests

const hash = (s) => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 10);

// ── text ⇄ provider format ────────────────────────────────────────────────────
// Plain strings are sent as HTML so the provider leaves markup alone: & < > are escaped and
// *emphasis* (used by headings, e.g. "Fresh *harvest*") travels as <em>…</em>.
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = (t) => t
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const encode = (t, isHtml) => (isHtml ? t : esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>'));
const decode = (t, isHtml) => (isHtml ? t : unesc(t.replace(/<em>(.*?)<\/em>/gis, '*$1*').replace(/<\/?[a-z][^>]*>/gi, '')));

// ── providers ─────────────────────────────────────────────────────────────────
const providerName = () =>
  providerOverride ? 'custom'
    : process.env.TRANSLATE_PROVIDER || (process.env.DEEPL_API_KEY ? 'deepl' : process.env.GOOGLE_TRANSLATE_API_KEY ? 'google' : process.env.LIBRETRANSLATE_URL ? 'libre' : 'none');

const post = async (url, body, headers = {}) => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`translation provider HTTP ${res.status}`);
  return res.json();
};

const PROVIDERS = {
  async deepl(texts, lang) {
    const key = process.env.DEEPL_API_KEY;
    const host = key.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';
    const data = await post(`https://${host}/v2/translate`, { text: texts, source_lang: 'EN', target_lang: LANG_CODE[lang], tag_handling: 'html' }, { Authorization: `DeepL-Auth-Key ${key}` });
    return data.translations.map((t) => t.text);
  },
  async google(texts, lang) {
    const data = await post(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(process.env.GOOGLE_TRANSLATE_API_KEY)}`, { q: texts, source: 'en', target: lang, format: 'html' });
    return data.data.translations.map((t) => t.translatedText);
  },
  async libre(texts, lang) {
    const url = process.env.LIBRETRANSLATE_URL.replace(/\/$/, '') + '/translate';
    const out = [];
    for (const q of texts) out.push((await post(url, { q, source: 'en', target: lang, format: 'html', api_key: process.env.LIBRETRANSLATE_API_KEY || undefined })).translatedText);
    return out;
  },
};

const enabled = () => providerName() !== 'none' && (providerOverride || PROVIDERS[providerName()]);

/** items: [{ text, html }] → translated strings (same order). Uses cache, de-duplicates, batches. */
const translateTexts = async (items, lang) => {
  const provider = providerOverride || PROVIDERS[providerName()];
  const results = new Array(items.length);
  const todo = new Map(); // key → { item, idx[] }
  items.forEach((it, i) => {
    const key = `${lang}|${it.html ? 'h' : 'p'}|${it.text}`;
    if (cache.has(key)) { results[i] = cache.get(key); return; }
    if (inflight.has(key)) { todo.set(key, { ...(todo.get(key) || { item: it, idx: [] }), wait: inflight.get(key), idx: [...(todo.get(key)?.idx || []), i] }); return; }
    const e = todo.get(key) || { item: it, idx: [] };
    e.idx.push(i); todo.set(key, e);
  });

  const fresh = [...todo.entries()].filter(([, e]) => !e.wait);
  for (let c = 0; c < fresh.length; c += CHUNK) {
    const part = fresh.slice(c, c + CHUNK);
    const p = provider(part.map(([, e]) => encode(e.item.text, e.item.html)), lang);
    part.forEach(([key], k) => { const q = p.then((arr) => arr[k]); q.catch(() => {}); inflight.set(key, q); });
    const arr = await p.finally(() => part.forEach(([key]) => inflight.delete(key)));
    part.forEach(([key, e], k) => {
      const out = decode(String(arr[k] ?? ''), e.item.html).trim();
      if (!out) return;
      if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
      cache.set(key, out);
      e.idx.forEach((i) => { results[i] = out; });
    });
  }
  for (const e of todo.values()) if (e.wait) { const v = await e.wait; e.idx.forEach((i) => { results[i] = results[i] ?? decode(String(v), e.item.html).trim(); }); }
  return results;
};

const isFresh = (tr, field, src) => {
  const v = tr?.[field];
  if (typeof v !== 'string' || !v.trim()) return false;
  const h = tr._h?.[field];
  return !h || h === hash(src);          // no hash ⇒ written by a human ⇒ always trusted
};

/**
 * Ensure doc.translations[lang] covers `fields`. Returns the docs with `translations` filled in
 * (in memory) and the list of ids that changed. Never throws.
 */
const ensureTranslations = async (docs, lang, fields) => {
  const changed = new Map();
  if (!enabled() || !LANG_CODE[lang]) return { docs, changed };
  try {
    const jobs = [];
    for (const doc of docs) {
      if (!doc || typeof doc !== 'object') continue;
      const tr = doc.translations?.[lang];
      for (const f of fields) {
        const src = doc[f];
        if (typeof src !== 'string' || !src.trim() || isFresh(tr, f, src)) continue;
        jobs.push({ doc, f, src });
      }
    }
    if (!jobs.length) return { docs, changed };
    const batch = jobs.slice(0, MAX_STRINGS_PER_REQUEST);       // the rest is done by the next request
    const out = await translateTexts(batch.map((j) => ({ text: j.src, html: HTML_FIELDS.has(j.f) })), lang);
    const result = docs.map((d) => d);
    batch.forEach((j, i) => {
      if (!out[i]) return;
      const idx = docs.indexOf(j.doc);
      let d = result[idx];
      if (d === j.doc) d = result[idx] = { ...j.doc, translations: { ...(j.doc.translations || {}) } };
      const cur = d.translations[lang] = { ...(d.translations[lang] || {}) };
      cur[j.f] = out[i];
      cur._h = { ...(cur._h || {}), [j.f]: hash(j.src) };
      changed.set(d.id, d.translations);
    });
    return { docs: result, changed };
  } catch (err) {
    logger.warn({ err: err.message, provider: providerName() }, 'translation failed; showing original text');
    return { docs, changed: new Map() };
  }
};

/** Write machine translations back so the next request is instant (and free). */
const persist = async (collection, changed) => {
  const { db } = require('../config/firebase');
  await Promise.all([...changed].map(([id, translations]) =>
    db.collection(collection).doc(String(id)).update({ translations }).catch((e) => logger.warn({ err: e.message, id }, 'could not store translation'))));
};

module.exports = {
  ensureTranslations, persist, enabled, providerName, hash,
  _setProvider: (fn) => { providerOverride = fn; cache.clear(); inflight.clear(); },
  _encode: encode, _decode: decode,
};
