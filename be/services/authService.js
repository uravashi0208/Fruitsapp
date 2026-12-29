/**
 * services/authService.js
 * Authentication for both Users (storefront) and Admins (dashboard).
 * Collections: "users", "admins"
 */
const bcrypt          = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { db, FieldValue } = require('../config/firebase');
const { signAccessToken, signRefreshToken, verifyRefresh } = require('../utils/jwt');
const { AppError } = require('../middleware/errorHandler');
const { newSecret, verifyTotp } = require('../utils/totp');

const SALT = 12;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const safeUser = (u) => {
  const { passwordHash, totpSecret, totpLastStep, failedLogins, lockUntil, tokenVersion, ...rest } = u;
  return rest;
};

const findByEmail = async (collection, email) => {
  const snap = await db.collection(collection).where('email', '==', email).limit(1).get();
  return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() };
};

// ─── REGISTER (User or Admin) ─────────────────────────────────────────────────
const register = async ({ name, email, password, phone = '', role }, collection = 'users') => {
  const existing = await findByEmail(collection, email);
  if (existing) throw new AppError('Email already in use.', 409);

  const uid  = uuidv4();
  const hash = await bcrypt.hash(password, SALT);

  const finalRole = collection === 'admins' ? (role || 'viewer') : 'user';

  const doc = {
    uid, name, email, phone,
    role:         finalRole,
    status:       'active',
    passwordHash: hash,
    avatar:       '',
    createdAt:    FieldValue.serverTimestamp(),
    updatedAt:    FieldValue.serverTimestamp(),
    lastLogin:    null,
  };

  await db.collection(collection).doc(uid).set(doc);

  const payload      = { uid, email, role: finalRole, collection, tv: 0 };
  const accessToken  = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  return { accessToken, refreshToken, user: safeUser({ ...doc, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }) };
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────
// 5 wrong passwords / codes lock the account for 15 minutes, whatever the IP.
const fail = async (collection, user, message) => {
  const n = (user.failedLogins || 0) + 1;
  await db.collection(collection).doc(user.uid).update(n >= 5 ? { failedLogins: 0, lockUntil: Date.now() + 15 * 60000 } : { failedLogins: n });
  throw new AppError(message, 401);
};

const login = async ({ email, password, otp }, collection = 'users') => {
  const user = await findByEmail(collection, email);
  if (!user) throw new AppError('Invalid email or password.', 401);
  if (user.status === 'banned') throw new AppError('Account suspended.', 403);

  if (user.lockUntil > Date.now()) throw new AppError('Too many failed attempts. Try again in 15 minutes.', 429);
  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) await fail(collection, user, 'Invalid email or password.');
  let step = user.totpLastStep || 0;
  if (user.totpEnabled) {
    if (!otp) throw new AppError('Enter your 6-digit authenticator code.', 401);
    step = verifyTotp(user.totpSecret, otp, step);
    if (!step) await fail(collection, user, 'Invalid authenticator code.');
  }

  await db.collection(collection).doc(user.uid).update({
    lastLogin: FieldValue.serverTimestamp(),
    failedLogins: 0, lockUntil: 0, totpLastStep: step,
  });
  if (collection === 'admins') {
    Promise.resolve()
      .then(() => require('../utils/mailer').sendMail({ to: user.email, subject: 'New admin login', text: `Admin login at ${new Date().toISOString()}. Not you? Change your password now.`, html: `<p>Admin login at ${new Date().toISOString()}. Not you? Change your password now.</p>` }))
      .catch((e) => console.error('[auth] login alert failed:', e.message));
  }

  const payload      = { uid: user.uid, email: user.email, role: user.role, collection, tv: user.tokenVersion || 0 };
  const accessToken  = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  return { accessToken, refreshToken, user: safeUser(user) };
};

// ─── REFRESH TOKEN ────────────────────────────────────────────────────────────
const refreshAccessToken = async (token) => {
  let decoded;
  try { decoded = verifyRefresh(token); }
  catch { throw new AppError('Invalid or expired refresh token.', 401); }

  const col  = decoded.collection || 'users';
  const snap = await db.collection(col).doc(decoded.uid).get();
  if (!snap.exists) throw new AppError('User not found.', 401);

  const user = snap.data();
  if (['banned', 'inactive'].includes(user.status)) throw new AppError('Account suspended.', 403);
  if ((decoded.tv || 0) !== (user.tokenVersion || 0)) throw new AppError('Session revoked.', 401);

  const payload     = { uid: user.uid, email: user.email, role: user.role, collection: col, tv: user.tokenVersion || 0 };
  const accessToken = signAccessToken(payload);
  return { accessToken };
};

// ─── GET PROFILE ──────────────────────────────────────────────────────────────
const getProfile = async (uid, collection = 'users') => {
  const snap = await db.collection(collection).doc(uid).get();
  if (!snap.exists) throw new AppError('User not found.', 404);
  return safeUser(snap.data());
};

// ─── CHANGE PASSWORD ──────────────────────────────────────────────────────────
const changePassword = async (uid, { currentPassword, newPassword }, collection = 'users') => {
  const snap = await db.collection(collection).doc(uid).get();
  if (!snap.exists) throw new AppError('User not found.', 404);

  const user  = snap.data();
  const match = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!match) throw new AppError('Current password is incorrect.', 400);

  const hash = await bcrypt.hash(newPassword, SALT);
  await db.collection(collection).doc(uid).update({ passwordHash: hash, tokenVersion: (user.tokenVersion || 0) + 1, updatedAt: FieldValue.serverTimestamp() });
};

const revokeTokens = async (uid, collection) => {
  const ref = db.collection(collection).doc(uid);
  const snap = await ref.get();
  if (snap.exists) await ref.update({ tokenVersion: (snap.data().tokenVersion || 0) + 1 });
};

// ─── 2FA ─────────────────────────────────────────────────────
const setup2fa = async (uid, password) => {
  const ref = db.collection('admins').doc(uid);
  const user = (await ref.get()).data();
  if (user.totpEnabled) throw new AppError('2FA is already enabled.', 400);
  if (!(await bcrypt.compare(String(password || ''), user.passwordHash))) throw new AppError('Current password is incorrect.', 400);
  const secret = newSecret();
  await ref.update({ totpSecret: secret });
  return { secret, uri: `otpauth://totp/Vegefoods:${encodeURIComponent(user.email)}?secret=${secret}&issuer=Vegefoods` };
};
const set2fa = async (uid, otp, enabled) => {
  const ref = db.collection('admins').doc(uid);
  const user = (await ref.get()).data();
  const step = user.totpSecret && verifyTotp(user.totpSecret, otp, user.totpLastStep || 0);
  if (!step) throw new AppError('Invalid authenticator code.', 400);
  await ref.update({ totpEnabled: enabled, totpLastStep: step, ...(enabled ? {} : { totpSecret: '' }) });
};

const updateProfile = async (uid, data, collection = 'users') => {
  const ref = db.collection(collection).doc(uid);
  const snap = await ref.get();
  if (!snap.exists) throw new AppError('User not found.', 404);
  const update = { ...data, updatedAt: FieldValue.serverTimestamp() };
  // If firstName/lastName provided, auto-update name
  if (data.firstName || data.lastName) {
    const current = snap.data();
    const fn = data.firstName ?? (current.firstName || current.name?.split(' ')[0] || '');
    const ln = data.lastName  ?? (current.lastName  || current.name?.split(' ').slice(1).join(' ') || '');
    update.name = `${fn} ${ln}`.trim();
  }
  await ref.update(update);
  return { ...snap.data(), ...update };
};

module.exports = { revokeTokens, setup2fa, set2fa, register, login, refreshAccessToken, getProfile, changePassword, updateProfile };
