const admin = require("firebase-admin");
const {
  FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY,
  FIREBASE_STORAGE_BUCKET,
  USING_EMULATOR,
} = require("./env");
const { normalizePrivateKey } = require("./privateKey");

if (!admin.apps.length && USING_EMULATOR) {
  // Demo mode: talk to the Firestore emulator (FIRESTORE_EMULATOR_HOST) — no credentials required.
  admin.initializeApp({ projectId: FIREBASE_PROJECT_ID });
} else if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: normalizePrivateKey(FIREBASE_PRIVATE_KEY),
    }),
    storageBucket: FIREBASE_STORAGE_BUCKET,
  });
}

const db = admin.firestore();
const storage = admin.storage();
const { FieldValue, Timestamp } = admin.firestore;

module.exports = { admin, db, storage, FieldValue, Timestamp };
