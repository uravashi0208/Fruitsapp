# Vegefoods — Backend API

Node.js + Express REST API on Firestore. See the **[root README](../README.md)** for the project overview and architecture.

## Run
```bash
cp .env.example .env     # fill in the variables (see the root README for the table)
npm install
npm run dev              # nodemon, http://localhost:4000
npm start                # production
npm test                 # node:test + Supertest, on an in-memory Firestore (no credentials)
npm run demo             # API on :4000 with seed data, no Firebase needed
npm run seed             # seed a running Firestore emulator (FIRESTORE_EMULATOR_HOST)
npm run docs:export      # write docs/openapi.json
```
Required at start-up: `JWT_SECRET`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` — the app fails fast if they are missing.
`FIREBASE_PRIVATE_KEY` must be in double quotes (or one line with `\n`).

## Layers
```text
routes/        HTTP only: wire URLs → validation → services (public / user / admin routers)
services/      business rules: orders & stock, coupons, payments, loyalty, e-mails, CRUD per resource
middleware/    auth (JWT), RBAC (admin / editor / viewer), rate limiting, error handling, admin-register guard
validations/   Joi schemas
cron/          cartAbandonment (2 h) · orderStatusAutomation (5 h) · calendar reminders (daily)
utils/         mailer, uploads (Multer → Cloudinary), bulkRoutes, sortOrder, response helpers
config/        env validation, Firebase init, private-key normaliser
tests/         node:test suites
```

## Notes
- **Stripe webhook** — `express.raw()` is mounted for `/api/stripe/webhook` *before* `express.json()` so the signature can be verified.
- **Admin sign-up** is locked: first-admin bootstrap only, or an authenticated admin (`middleware/adminRegisterGuard.js`, tested).
- **Bulk routes** (`PATCH /bulk/status`, `DELETE /bulk`) come from one helper and must be registered before `/:id` routes.
- Not a serverless app: it runs `node-cron` jobs and listens on a port — use a long-running host.
