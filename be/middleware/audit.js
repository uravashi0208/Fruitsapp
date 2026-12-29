const asyncHandler = require('../utils/asyncHandler');
const { db } = require('../config/firebase');

/** Records every successful admin change: who, what, when. Bodies are not stored (secrets). */
const audit = (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'OPTIONS') {
    res.on('finish', () => {
      if (res.statusCode >= 400 || !req.user) return;
      db.collection('audit_logs').add({
        adminId: req.user.uid, email: req.user.email, method: req.method,
        path: req.originalUrl.split('?')[0], ip: req.ip, at: new Date().toISOString(),
      }).catch((e) => console.error('[audit]', e.message));
    });
  }
  next();
};
const listAudit = asyncHandler(async (req, res) => {
  const snap = await db.collection('audit_logs').orderBy('at', 'desc').limit(200).get();
  res.json({ success: true, data: snap.docs.map((d) => d.data()) });
});
module.exports = { audit, listAudit };
