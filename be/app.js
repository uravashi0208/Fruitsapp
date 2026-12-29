/**
 * app.js
 * Express application — all middleware + route mounting.
 *
 * ══════════════════════════════════════════════════════════════════
 *  PUBLIC (no auth)
 * ══════════════════════════════════════════════════════════════════
 *  GET  /health
 *  GET  /api/settings
 *  GET  /api/sliders
 *  GET  /api/categories
 *  GET  /api/categories/:id
 *  GET  /api/products             ?category&search&featured&limit
 *  GET  /api/products/:id
 *  GET  /api/testimonials
 *  POST /api/newsletter
 *  POST /api/newsletter/unsubscribe
 *  GET  /api/blogs                ?tag&search&page&limit
 *  GET  /api/blogs/tags
 *  GET  /api/blogs/:idOrSlug
 *  POST /api/contact
 *  GET  /api/faqs                  ?category
 *  GET  /api/faqs/categories
 *
 * ══════════════════════════════════════════════════════════════════
 *  USER AUTH
 * ══════════════════════════════════════════════════════════════════
 *  POST   /api/auth/register
 *  POST   /api/auth/login
 *  POST   /api/auth/refresh
 *  POST   /api/auth/logout          JWT
 *  GET    /api/auth/me              JWT
 *  PATCH  /api/auth/me/password     JWT
 *
 * ══════════════════════════════════════════════════════════════════
 *  USER PROTECTED
 * ══════════════════════════════════════════════════════════════════
 *  GET    /api/wishlist             JWT
 *  POST   /api/wishlist             JWT
 *  GET    /api/wishlist/check/:pid  JWT
 *  DELETE /api/wishlist/clear       JWT
 *  DELETE /api/wishlist/:pid        JWT
 *  POST   /api/orders               (optionalAuth — guest or user)
 *  GET    /api/orders/my            JWT
 *  GET    /api/orders/my/:id        JWT
 *
 * ══════════════════════════════════════════════════════════════════
 *  ADMIN AUTH
 * ══════════════════════════════════════════════════════════════════
 *  POST   /api/admin/auth/register
 *  POST   /api/admin/auth/login
 *  POST   /api/admin/auth/refresh
 *  POST   /api/admin/auth/logout
 *  GET    /api/admin/auth/me
 *  PATCH  /api/admin/auth/me/password
 *
 * ══════════════════════════════════════════════════════════════════
 *  ADMIN PROTECTED  (JWT + role: admin | editor)
 * ══════════════════════════════════════════════════════════════════
 *  GET                /api/admin/dashboard
 *  GET/PATCH          /api/admin/settings          (logo, favicon upload)
 *  GET/POST/PUT/DEL   /api/admin/sliders           (image upload)
 *  GET/POST/PUT/DEL   /api/admin/categories        (image upload)
 *  GET/POST/PUT/DEL   /api/admin/products          (thumbnail + images upload)
 *    DELETE           /api/admin/products/:id/image
 *    PATCH            /api/admin/products/:id/status
 *  GET/POST/PUT/DEL   /api/admin/testimonials      (avatar upload)
 *  GET/DEL            /api/admin/newsletter
 *  GET/POST/PUT/DEL   /api/admin/blogs             (cover upload)
 *  GET/DEL + PATCH    /api/admin/contacts          (status update)
 *  GET/PATCH/DEL      /api/admin/orders
 *    GET              /api/admin/orders/stats
 *  GET/PATCH/DEL      /api/admin/users             (storefront users)
 *  GET/PATCH/DEL      /api/admin/admins            (admin accounts)
 *  GET                /api/admin/wishlist          (all user wishlists)
 *  GET/POST/PUT/DEL   /api/admin/faqs
 *  GET/POST/PUT/DEL   /api/admin/calendar
 * ══════════════════════════════════════════════════════════════════
 */

const express = require("express");
const bodyParser = require("body-parser");
const helmet = require("helmet");
const cors = require("cors");
const path = require("path");

const { CLIENT_URL, CORS_ORIGINS, CORS_ORIGIN_PATTERNS } = require("./config/env");
const { audit, listAudit } = require("./middleware/audit");
const { authenticate, requireAdmin } = require("./middleware/auth");
const { globalRateLimiter } = require("./middleware/rateLimiter");
const { requestLogger, metrics, snapshot } = require("./middleware/observability");
const { localizeResponses } = require("./utils/localize");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");

// ── Route modules ─────────────────────────────────────────────────────────────
const { userAuthRouter, adminAuthRouter } = require("./routes/auth");
const { usersRouter, adminsRouter } = require("./routes/users");
const {
  publicRouter: catPublic,
  adminRouter: catAdmin,
} = require("./routes/categories");
const {
  publicRouter: prodPublic,
  adminRouter: prodAdmin,
} = require("./routes/products");
const {
  publicRouter: sliderPublic,
  adminRouter: sliderAdmin,
} = require("./routes/sliders");
const {
  publicRouter: testPublic,
  adminRouter: testAdmin,
} = require("./routes/testimonials");
const {
  publicRouter: newsPublic,
  adminRouter: newsAdmin,
} = require("./routes/newsletter");
const {
  publicRouter: settPublic,
  adminRouter: settAdmin,
} = require("./routes/settings");
const {
  publicRouter: blogPublic,
  adminRouter: blogAdmin,
} = require("./routes/blogs");
const {
  publicRouter: contPublic,
  adminRouter: contAdmin,
} = require("./routes/contacts");
const {
  userRouter: orderUser,
  adminRouter: orderAdmin,
} = require("./routes/orders");
const {
  userRouter: wishUser,
  adminRouter: wishAdmin,
} = require("./routes/wishlist");
const cardsRouter = require("./routes/cards");
const {
  publicRouter: faqPublic,
  adminRouter: faqAdmin,
} = require("./routes/faqs");
const {
  publicRouter: reviewPublic,
  adminRouter: reviewAdmin,
} = require("./routes/reviews");
const {
  publicRouter: calPublic,
  adminRouter: calAdmin,
} = require("./routes/calendar");
const dashboardRouter = require("./routes/dashboard");
const stripeRouter = require("./routes/stripe");
const gpayRouter = require("./routes/gpay");
const paypalRouter = require("./routes/paypal");
const {
  publicRouter: trackPublic,
  adminRouter: trackAdmin,
} = require("./routes/tracking");
const {
  publicRouter: couponPublic,
  adminRouter: couponAdmin,
} = require("./routes/coupons");
const notificationsRouter = require("./routes/notifications");
const addressesRouter     = require("./routes/addresses");

const app = express();

// ── Trust proxy ───────────────────────────────────────────────────────────────
// Required when running behind a reverse proxy (Render, Heroku, Nginx, etc.)
// Without this, express-rate-limit throws ERR_ERL_UNEXPECTED_X_FORWARDED_FOR
// and req.ip returns the proxy IP instead of the real client IP.
app.set("trust proxy", 1);

// ── Security ──────────────────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    origin: [...CORS_ORIGINS, CLIENT_URL, ...CORS_ORIGIN_PATTERNS].filter(Boolean),
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  }),
);

// ── Body parsing ──────────────────────────────────────────────────────────────
// Stripe signs the RAW request body, so the webhook must get a Buffer. This has to be registered
// BEFORE express.json(): otherwise the stream is already consumed and the webhook request hangs.
app.use(requestLogger);
app.use(metrics);
app.use("/api/stripe/webhook", express.raw({ type: "application/json", limit: "1mb" }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ── Rate limiting ─────────────────────────────────────────────────────────────
app.use(globalRateLimiter);
app.use('/api/admin', audit);
app.use(localizeResponses); // translated DB content for public GETs (?lang=de|pl)

app.use("/api/automation", require("./routes/automation"));
app.get("/api/admin/audit-logs", authenticate, requireAdmin, listAudit);

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (req, res) =>
  res.json({ status: "ok", env: process.env.NODE_ENV, ts: Date.now(), version: process.env.GIT_SHA || "dev", ...snapshot() }),
);

// Readiness: can we actually reach the database? (use this for load-balancer / k8s probes)
app.get("/health/ready", async (req, res) => {
  const t0 = Date.now();
  try {
    const { db } = require("./config/firebase");
    await Promise.race([
      db.collection("_health").doc("ping").get(),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 3000)),
    ]);
    res.json({ status: "ready", checks: { firestore: { ok: true, ms: Date.now() - t0 } } });
  } catch (err) {
    res.status(503).json({ status: "unavailable", checks: { firestore: { ok: false, error: err.message } } });
  }
});

// ── Apple Pay domain verification ─────────────────────────────────────────────
// Required for Apple Pay to work on a custom domain.
// In Stripe test-mode, this file is served automatically by Stripe's JS SDK,
// but serving it here ensures it works for custom backend domains too.
// File source: https://stripe.com/docs/stripe-js/elements/payment-request-button#verifying-your-domain
app.use(
  "/.well-known",
  express.static(path.join(__dirname, ".well-known"), { dotfiles: "allow" }),
);

// ── Public API ────────────────────────────────────────────────────────────────
app.use("/api/tracking", trackPublic);
app.use("/api/settings", settPublic);
app.use("/api/sliders", sliderPublic);
app.use("/api/categories", catPublic);
app.use("/api/products", prodPublic);
app.use("/api/products/:productId/reviews", reviewPublic);
app.use("/api/testimonials", testPublic);
app.use("/api/newsletter", newsPublic);
app.use("/api/blogs", blogPublic);
app.use("/api/contact", contPublic);
app.use("/api/faqs", faqPublic);
app.use("/api/calendar", calPublic);
app.use("/api/coupons", couponPublic);

// ── User Auth ─────────────────────────────────────────────────────────────────
app.use("/api/auth", userAuthRouter);

// ── Stripe ────────────────────────────────────────────────────────────────────
app.use("/api/stripe", stripeRouter);

// ── PayPal (native — no Stripe) ───────────────────────────────────────────────
app.use("/api/paypal", paypalRouter);

// ── Google Pay (direct — no Stripe) ──────────────────────────────────────────
app.use("/api/gpay", gpayRouter);

// ── User Protected ────────────────────────────────────────────────────────────
app.use("/api/wishlist", wishUser);
app.use("/api/orders", orderUser);
app.use("/api/addresses", addressesRouter);

// ── Admin Auth ────────────────────────────────────────────────────────────────
app.use("/api/admin/auth", adminAuthRouter);

// ── Admin Protected ───────────────────────────────────────────────────────────
app.use("/api/admin/dashboard", dashboardRouter);
app.use("/api/admin/settings", settAdmin);
app.use("/api/admin/sliders", sliderAdmin);
app.use("/api/admin/categories", catAdmin);
app.use("/api/admin/products", prodAdmin);
app.use("/api/admin/testimonials", testAdmin);
app.use("/api/admin/newsletter", newsAdmin);
app.use("/api/admin/blogs", blogAdmin);
app.use("/api/admin/contacts", contAdmin);
app.use("/api/admin/orders", orderAdmin);
app.use("/api/admin/users", usersRouter);
app.use("/api/admin/admins", adminsRouter);
app.use("/api/admin/cards", cardsRouter);
app.use("/api/admin/faqs", faqAdmin);
app.use("/api/admin/wishlist", wishAdmin);
app.use("/api/admin/tracking", trackAdmin);
app.use("/api/admin/calendar", calAdmin);
app.use("/api/admin/coupons", couponAdmin);
app.use("/api/admin/notifications", notificationsRouter);
app.use("/api/admin", reviewAdmin);

// ── API docs (Swagger UI) — generated from the live routes, so it can't go stale ──────────
if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_DOCS === 'true') {
  const swaggerUi = require("swagger-ui-express");
  const { buildSpec } = require("./docs/openapi");
  let spec;
  const getSpec = () => (spec ||= buildSpec(app));
  app.get("/api/docs.json", (req, res) => res.json(getSpec()));
  app.use("/api/docs", swaggerUi.serve, (req, res, next) =>
    swaggerUi.setup(getSpec(), { customSiteTitle: "Vegefoods API", swaggerOptions: { persistAuthorization: true } })(req, res, next));
}

// ── Error handling ────────────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;