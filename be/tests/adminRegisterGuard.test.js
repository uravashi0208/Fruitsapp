/**
 * Security regression test: admin sign-up must never be public.
 * Run with:  npm test      (uses Node's built-in test runner — no extra dependencies)
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_REFRESH_EXPIRES_IN = '1d';
process.env.FIREBASE_PROJECT_ID = 'test';
process.env.FIREBASE_CLIENT_EMAIL = 'test@test.iam';
process.env.FIREBASE_PRIVATE_KEY = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

// Fake Firestore: only what the guard needs (db.collection().limit().get() -> { empty })
let adminsEmpty = true;
const fakeFirebase = { db: { collection: () => ({ limit: () => ({ get: async () => ({ empty: adminsEmpty }) }),
  doc: (id) => ({ get: async () => ({ exists: true, data: () => ({ role: id === 'e1' ? 'editor' : 'admin' }) }) }) }) } };
require.cache[require.resolve('../config/firebase')] = { id: 'fake', filename: 'fake', loaded: true, exports: fakeFirebase };

const { adminRegisterGuard } = require('../middleware/adminRegisterGuard');
const { signAccessToken } = require('../utils/jwt');

const run = (headers = {}, body = {}) =>
  new Promise((resolve) => {
    const req = { headers, body };
    adminRegisterGuard(req, {}, (err) => resolve({ err, body: req.body }));
  });
const bearer = (payload) => ({ authorization: `Bearer ${signAccessToken(payload)}` });

test('first admin can bootstrap, and the role is forced to "admin"', async () => {
  adminsEmpty = true;
  const { err, body } = await run({}, { role: 'viewer' });
  assert.equal(err, undefined);
  assert.equal(body.role, 'admin');
});

test('anonymous visitors cannot create admins once one exists (401)', async () => {
  adminsEmpty = false;
  const { err } = await run({}, { role: 'admin' });
  assert.equal(err.statusCode, 401);
});

test('a logged-in customer cannot create admins (403)', async () => {
  adminsEmpty = false;
  const { err } = await run(bearer({ uid: 'u1', role: 'user', collection: 'users' }), { role: 'admin' });
  assert.equal(err.statusCode, 403);
});

test('an editor cannot create admins (403)', async () => {
  adminsEmpty = false;
  const { err } = await run(bearer({ uid: 'e1', role: 'editor', collection: 'admins' }), { role: 'admin' });
  assert.equal(err.statusCode, 403);
});

test('a forged token is rejected', async () => {
  adminsEmpty = false;
  const { err } = await run({ authorization: 'Bearer not.a.jwt' }, { role: 'admin' });
  assert.ok(err);
});

test('an existing admin can create accounts', async () => {
  adminsEmpty = false;
  const { err, body } = await run(bearer({ uid: 'a1', role: 'admin', collection: 'admins' }), { role: 'editor' });
  assert.equal(err, undefined);
  assert.equal(body.role, 'editor');
});
