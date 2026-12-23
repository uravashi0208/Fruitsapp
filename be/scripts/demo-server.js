/**
 * npm run demo — zero-dependency demo: the real API on an in-memory Firestore, pre-seeded.
 * No Docker, no Firebase project, no credentials. Data resets on restart.
 */
process.env.DEMO_IN_MEMORY = '1';
process.env.NODE_ENV ||= 'development';
process.env.JWT_SECRET ||= 'demo-secret-change-me';
process.env.FIREBASE_PROJECT_ID ||= 'vegefoods-demo';
process.env.FIREBASE_CLIENT_EMAIL ||= 'demo@demo.iam';
process.env.FIREBASE_PRIVATE_KEY ||= 'demo';
process.env.PORT ||= '4000';
process.env.CORS_ORIGINS ||= 'http://localhost:3000,http://localhost:3001';
delete process.env.MAIL_USER; // never send real e-mail from the demo

const { createFakeFirestore } = require('../tests/helpers/fakeFirestore');
const inject = (rel, exports) => { const f = require.resolve(rel); require.cache[f] = { id: f, filename: f, loaded: true, exports }; };
inject('../config/firebase', createFakeFirestore());
inject('../utils/mailer', { sendMail: async () => {}, buildEmailTemplate: () => '', verifySmtp: async () => true });

require('./seed').run({ force: false }).then(() => {
  const app = require('../app');
  app.listen(process.env.PORT, () => console.log(`\n🥬 Vegefoods demo API  http://localhost:${process.env.PORT}   docs: /api/docs\n`));
});
