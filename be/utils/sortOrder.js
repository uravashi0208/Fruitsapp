/**
 * utils/sortOrder.js
 * Auto-increment `sortOrder` for ordered collections (sliders, categories, faqs).
 *  - empty collection        -> honour the incoming value (default 0)
 *  - incoming empty / 0      -> max(existing) + 1
 *  - incoming non-zero value -> honour it
 */
const { db } = require('../config/firebase');

const isBlank = (v) => v === undefined || v === null || v === '';

const resolveSortOrder = async (collection, incoming) => {
  const snap = await db.collection(collection).get();
  if (snap.empty) return isBlank(incoming) ? 0 : Number(incoming);

  const next = Math.max(...snap.docs.map((d) => d.data().sortOrder ?? 0)) + 1;
  return isBlank(incoming) || Number(incoming) === 0 ? next : Number(incoming);
};

module.exports = { resolveSortOrder };
