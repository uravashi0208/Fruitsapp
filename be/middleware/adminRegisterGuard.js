/**
 * middleware/adminRegisterGuard.js
 *
 * Admin sign-up must NEVER be public (the body may carry `role: "admin"`).
 * It is allowed only:
 *   1. once, to create the very first admin (bootstrap) — role is forced to "admin"; or
 *   2. by an already authenticated admin, who may choose the new account's role.
 */
const { db } = require('../config/firebase');
const { authenticate, requireAdmin } = require('./auth');
const asyncHandler = require('../utils/asyncHandler');

const adminRegisterGuard = asyncHandler(async (req, res, next) => {
  const snap = await db.collection('admins').limit(1).get();
  const allowed = process.env.NODE_ENV !== 'production' || process.env.ALLOW_ADMIN_BOOTSTRAP === 'true';
  if (snap.empty && allowed) {
    req.body = { ...(req.body || {}), role: 'admin' };      // first-run bootstrap
    return next();
  }
  return authenticate(req, res, (err) => (err ? next(err) : requireAdmin(req, res, next)));
});

module.exports = { adminRegisterGuard };
