/**
 * tests/helpers/testApp.js
 * Boots the real Express app against an in-memory Firestore (no network, no credentials).
 *   const { app, fake, tokenFor } = require('./helpers/testApp');
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.FIREBASE_PROJECT_ID = 'test';
process.env.FIREBASE_CLIENT_EMAIL = 'test@test.iam';
process.env.FIREBASE_PRIVATE_KEY = 'test';
process.env.AUTH_RATE_LIMIT_MAX = '1000';
process.env.RATE_LIMIT_MAX = '100000';
delete process.env.MAIL_USER; // never try to send admin e-mails from tests

const { createFakeFirestore } = require('./fakeFirestore');
const fake = createFakeFirestore();

const inject = (rel, exports) => {
  const file = require.resolve(rel);
  require.cache[file] = { id: file, filename: file, loaded: true, exports };
};
inject('../../config/firebase', fake);
inject('../../utils/mailer', { sendMail: async () => {}, buildEmailTemplate: () => '', verifySmtp: async () => true });

const app = require('../../app');
const { signAccessToken } = require('../../utils/jwt');

const tokenFor = (role = 'user', uid = `${role}-1`, collection = role === 'user' ? 'users' : 'admins') => {
  fake.seed(collection, uid, { uid, role, status: 'active' });
  return signAccessToken({ uid, email: `${uid}@example.com`, role, collection });
};
const bearer = (role, uid) => ({ Authorization: `Bearer ${tokenFor(role, uid)}` });

module.exports = { app, fake, tokenFor, bearer };
