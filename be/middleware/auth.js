const { verifyToken } = require('../utils/jwt');
const { AppError }    = require('./errorHandler');

/** Verify JWT and attach req.user */
const authenticate = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer '))
    return next(new AppError('No token provided.', 401));

  try {
    const user = verifyToken(header.slice(7));
    const { db } = require('../config/firebase');
    const snap = await db.collection(user.collection === 'admins' ? 'admins' : 'users').doc(user.uid).get();
    const doc = snap.exists ? snap.data() : null;
    if (!doc || ['banned', 'inactive'].includes(doc.status) || (user.tv || 0) !== (doc.tokenVersion || 0))
      return next(new AppError('Session revoked. Please log in again.', 401));
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

/** Optionally attach req.user (no error if missing) */
const optionalAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try { req.user = verifyToken(header.slice(7)); } catch (_) {}
  }
  next();
};

/** Role is re-read from the DB so demoted / banned / deleted admins lose access immediately. */
const requireRole = (roles, message) => async (req, res, next) => {
  try {
    if (!req.user || req.user.collection !== 'admins') return next(new AppError(message, 403));
    const { db } = require('../config/firebase');
    const snap = await db.collection('admins').doc(req.user.uid).get();
    const admin = snap.exists ? snap.data() : null;
    if (!admin || ['banned', 'inactive'].includes(admin.status) || !roles.includes(admin.role))
      return next(new AppError(message, 403));
    req.user.role = admin.role;
    next();
  } catch (err) {
    next(err);
  }
};
const requireAdmin  = requireRole(['admin'], 'Admin access required.');
const requireEditor = requireRole(['admin', 'editor'], 'Editor or Admin access required.');

module.exports = { authenticate, optionalAuth, requireAdmin, requireEditor };
