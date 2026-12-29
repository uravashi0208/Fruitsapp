/**
 * routes/auth.js
 *
 * PUBLIC USER:
 *   POST /api/auth/register
 *   POST /api/auth/login
 *   POST /api/auth/refresh
 *   POST /api/auth/logout
 *   GET  /api/auth/me
 *   PATCH /api/auth/me/password
 *
 * ADMIN:
 *   POST /api/admin/auth/register   (guarded: first admin only, or by a logged-in admin)
 *   POST /api/admin/auth/login
 *   POST /api/admin/auth/refresh
 *   POST /api/admin/auth/logout
 *   GET  /api/admin/auth/me
 *   PATCH /api/admin/auth/me/password
 */
const { Router }      = require('express');
const authService     = require('../services/authService');
const asyncHandler    = require('../utils/asyncHandler');
const { success, created } = require('../utils/response');
const { authenticate, requireEditor } = require('../middleware/auth');
const jwt = require('jsonwebtoken');
const { AppError } = require('../middleware/errorHandler');
const { authRateLimiter }  = require('../middleware/rateLimiter');
const { adminRegisterGuard } = require('../middleware/adminRegisterGuard');
const {
  loginSchema, registerSchema, adminPassword,
  changePasswordSchema, refreshTokenSchema,
  validate,
} = require('../validations/schemas');

const strong = (password) => {
  if (adminPassword.validate(password).error)
    throw new AppError('Admin password needs 12+ characters with upper, lower case and a number.', 422);
};
const cookie = () => {
  const prod = process.env.NODE_ENV === 'production';
  return { httpOnly: true, secure: prod, sameSite: process.env.COOKIE_SAMESITE || (prod ? 'none' : 'lax'), path: '/api/admin/auth' };
};
/** Admin refresh token goes into an httpOnly cookie, never into JavaScript. */
const forBrowser = (res, result) => {
  if (result.user.role === 'user') return result;
  const { refreshToken, ...rest } = result;
  res.cookie('vf_rt', refreshToken, { ...cookie(), maxAge: 7 * 864e5 });
  return rest;
};

const makeAuthRouter = (collection) => {
  const router = Router();

  // Customer sign-up is public. Admin sign-up is guarded (first admin bootstrap, or an existing admin).
  const registerGuard = collection === 'admins' ? [adminRegisterGuard] : [];
  router.post('/register', authRateLimiter, ...registerGuard, asyncHandler(async (req, res) => {
    const data   = validate(registerSchema, req.body);
    if (collection === 'admins') strong(data.password);
    const result = await authService.register(data, collection);
    created(res, forBrowser(res, result), 'Registration successful');
  }));

  router.post('/login', authRateLimiter, asyncHandler(async (req, res) => {
    const data   = validate(loginSchema, req.body);
    const result = await authService.login(data, collection);
    success(res, forBrowser(res, result), 'Login successful');
  }));

  router.post('/refresh', asyncHandler(async (req, res) => {
    let token = req.body?.refreshToken;
    const fromBody = !!token;
    if (!token && collection === 'admins') {
      // CSRF: a custom header forces a CORS preflight, which foreign sites fail.
      if (req.headers['x-requested-with'] !== 'vf') throw new AppError('Missing CSRF header.', 403);
      token = /(?:^|; )vf_rt=([^;]+)/.exec(req.headers.cookie || '')?.[1];
    }
    if (!token) throw new AppError('No refresh token.', 401);
    // admin refresh tokens are accepted only from the httpOnly cookie
    if (fromBody && jwt.decode(token)?.collection === 'admins') throw new AppError('Invalid refresh token.', 401);
    const result = await authService.refreshAccessToken(token);
    success(res, result);
  }));

  router.post('/logout', authenticate, asyncHandler(async (req, res) => {
    await authService.revokeTokens(req.user.uid, req.user.collection);
    if (collection === 'admins') res.clearCookie('vf_rt', cookie());
    success(res, null, 'Logged out successfully');
  }));

  if (collection === 'admins') {
    router.post('/2fa/setup', authRateLimiter, authenticate, requireEditor, asyncHandler(async (req, res) =>
      success(res, await authService.setup2fa(req.user.uid, req.body.password))));
    for (const [path, on] of [['enable', true], ['disable', false]])
      router.post(`/2fa/${path}`, authRateLimiter, authenticate, requireEditor, asyncHandler(async (req, res) => {
        await authService.set2fa(req.user.uid, req.body.otp, on);
        success(res, null, on ? '2FA enabled' : '2FA disabled');
      }));
  }

  router.get('/me', authenticate, asyncHandler(async (req, res) => {
    const profile = await authService.getProfile(req.user.uid, collection);
    success(res, profile);
  }));

  // Update own profile
  router.patch('/me', authenticate, asyncHandler(async (req, res) => {
    const { updateUserSchema } = require('../validations/schemas');
    const allowed = (({ name, phone, bio, firstName, lastName, country, city, postalCode, taxId, facebook, twitter, linkedin, instagram }) =>
      ({ name, phone, bio, firstName, lastName, country, city, postalCode, taxId, facebook, twitter, linkedin, instagram })
    )(req.body);
    // strip undefined keys
    Object.keys(allowed).forEach(k => allowed[k] === undefined && delete allowed[k]);
    const updated = await authService.updateProfile(req.user.uid, allowed, collection);
    success(res, updated, 'Profile updated');
  }));

  router.patch('/me/password', authenticate, asyncHandler(async (req, res) => {
    const data = validate(changePasswordSchema, req.body);
    if (collection === 'admins') strong(data.newPassword);
    await authService.changePassword(req.user.uid, data, collection);
    success(res, null, 'Password changed successfully');
  }));

  // ── Loyalty points (user-only) ──────────────────────────────────────────────
  router.get('/loyalty/balance', authenticate, asyncHandler(async (req, res) => {
    const loyaltyService = require('../services/loyaltyService');
    const result = await loyaltyService.getBalance(req.user.uid);
    success(res, result);
  }));

  router.get('/loyalty/history', authenticate, asyncHandler(async (req, res) => {
    const loyaltyService = require('../services/loyaltyService');
    const result = await loyaltyService.getHistory(req.user.uid);
    success(res, result);
  }));

  return router;
};

module.exports = { userAuthRouter: makeAuthRouter('users'), adminAuthRouter: makeAuthRouter('admins') };
