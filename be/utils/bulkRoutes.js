/**
 * utils/bulkRoutes.js
 * Shared admin bulk endpoints (replaces 6 copy-pasted blocks).
 *
 *   PATCH  <base>/bulk/status   { ids: string[], status: string }
 *   DELETE <base>/bulk          { ids: string[] }
 *
 * IMPORTANT: call this BEFORE any `/:id` route. Express matches in order, so a
 * `DELETE /:id` declared first swallows `DELETE /bulk` (id = "bulk").
 */
const asyncHandler = require('./asyncHandler');
const { success }  = require('./response');
const { db, FieldValue } = require('../config/firebase');

const MAX_BATCH = 450;                       // Firestore limit is 500 writes per batch

const readIds = (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids) || !ids.length || ids.some((i) => typeof i !== 'string')) {
    res.status(422).json({ success: false, message: 'ids must be a non-empty array of strings.' });
    return null;
  }
  return [...new Set(ids)];
};

const commitInChunks = async (ids, apply) => {
  for (let i = 0; i < ids.length; i += MAX_BATCH) {
    const batch = db.batch();
    ids.slice(i, i + MAX_BATCH).forEach((id) => apply(batch, id));
    await batch.commit();
  }
};

/**
 * @param {import('express').Router} router
 * @param {{ collection: string, label: string, statuses?: string[] }} opts
 */
const registerBulkRoutes = (router, { collection, label, statuses }) => {
  router.patch('/bulk/status', asyncHandler(async (req, res) => {
    const ids = readIds(req, res); if (!ids) return;
    const { status } = req.body;
    if (!status || (statuses && !statuses.includes(status)))
      return res.status(422).json({ success: false, message: `status must be one of: ${(statuses || ['<string>']).join(', ')}.` });

    await commitInChunks(ids, (b, id) =>
      b.update(db.collection(collection).doc(id), { status, updatedAt: FieldValue.serverTimestamp() }));
    success(res, { updated: ids.length }, `${ids.length} ${label} updated`);
  }));

  router.delete('/bulk', asyncHandler(async (req, res) => {
    const ids = readIds(req, res); if (!ids) return;
    await commitInChunks(ids, (b, id) => b.delete(db.collection(collection).doc(id)));
    success(res, { deleted: ids.length }, `${ids.length} ${label} deleted`);
  }));
};

module.exports = { registerBulkRoutes };
