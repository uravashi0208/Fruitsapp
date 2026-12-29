<div align="center">

# 🥬 Vegefoods

### Full-stack organic grocery platform — storefront, admin back-office and REST API

Fresh fruit and vegetables, sold online: a cinematic multilingual storefront, a complete admin panel,
Stripe / **BLIK** / PayPal / Google Pay checkout, transactional stock, automated e-mails and a tested, documented API.

[**🔗 Live demo**](https://fruitsapp-one.vercel.app/) &nbsp;·&nbsp; [Quick start](#-quick-start) &nbsp;·&nbsp; [Features](#-features) &nbsp;·&nbsp; [Architecture](#-architecture) &nbsp;·&nbsp; [Quality](#-testing--quality) &nbsp;·&nbsp; [Engineering notes](#-engineering-notes)

[![CI](https://github.com/OWNER/REPO/actions/workflows/ci.yml/badge.svg)](https://github.com/OWNER/REPO/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/OWNER/REPO/graph/badge.svg)](https://codecov.io/gh/OWNER/REPO)
[![CodeQL](https://github.com/OWNER/REPO/actions/workflows/codeql.yml/badge.svg)](https://github.com/OWNER/REPO/actions/workflows/codeql.yml)
![Tests](https://img.shields.io/badge/tests-157%20passing-2f6a1c)
![Languages](https://img.shields.io/badge/i18n-EN%20%C2%B7%20DE%20%C2%B7%20PL-2f6a1c)
![PWA](https://img.shields.io/badge/PWA-installable%20%2B%20offline-2f6a1c)
![Lighthouse](https://img.shields.io/badge/Lighthouse-a11y%2094–100%20·%20SEO%20100-2f6a1c)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-4.9-3178C6?logo=typescript&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-764ABC?logo=redux&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22_·_Express-339933?logo=nodedotjs&logoColor=white)
![Firestore](https://img.shields.io/badge/Firestore-Firebase_Admin-FFCA28?logo=firebase&logoColor=black)
![Stripe](https://img.shields.io/badge/Stripe-BLIK_·_Cards-635BFF?logo=stripe&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-45BA4B?logo=playwright&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-compose-2496ED?logo=docker&logoColor=white)

<img src="docs/screenshots/01-home-hero.jpg" alt="Vegefoods home page — cinematic hero with kinetic typography" width="100%">

![Demo: browse, add to cart, coupon, sign in, checkout, admin](docs/media/demo.gif)

<sub>60-second tour — [watch the MP4](docs/media/demo.mp4): storefront → product → cart + coupon → sign in → checkout → order appears in the admin panel.</sub>

</div>

---

## 📑 Contents
[Overview](#-overview) · [What this project demonstrates](#-what-this-project-demonstrates) · [Quick start](#-quick-start) · [Features](#-features) · [Internationalisation](#-internationalisation) · [Tech stack](#-tech-stack) · [Architecture](#-architecture) · [Security](#-security) · [Testing & quality](#-testing--quality) · [API](#-api) · [Configuration](#-configuration) · [Operations](#-operations) · [Deployment](#-deployment) · [Engineering notes](#-engineering-notes) · [Limitations & roadmap](#-limitations--roadmap) · [Author](#-author)

## 🌱 Overview
Vegefoods is a complete e-commerce system built end to end: a React/TypeScript single-page storefront, a role-based admin
dashboard and a Node/Express REST API on Firestore. It covers the whole customer journey — browse, search, wishlist,
cart, coupons, checkout, order tracking — and the operational side: catalogue, orders, invoices, reviews, newsletters,
a blog/CMS, a calendar and cron-driven e-mails.

It is built for the **Polish and German markets** as well as English: the interface, the database content and the
currency all follow the visitor's language, and **BLIK** payments run through Stripe PaymentIntents (PLN).

## 🎯 What this project demonstrates
| Area | Evidence |
|---|---|
| **Payments & money flows** | Stripe PaymentIntents incl. **BLIK (PLN)**, PayPal create/capture, Google Pay / Apple Pay, cash on delivery; **idempotent webhooks** (event-id store), refund handling — `backend/routes/stripe.js`, `services/stripeService.js` |
| **Data integrity** | **Server-side pricing** (a tampered price in the request is ignored) and **stock deducted in one Firestore transaction** — no overselling under concurrency, all-or-nothing multi-item orders — `backend/services/orderService.js` |
| **Security** | JWT access/refresh, RBAC (admin / editor / viewer), Joi validation, Helmet, CORS allow-list, rate limits on login/register/checkout, locked-down admin sign-up with a regression test, CSV export safe against formula injection, CodeQL + Dependabot |
| **Testing & CI/CD** | 157 automated tests (API, UI, browser E2E), GitHub Actions, Codecov, Playwright against the real API and the production build |
| **Internationalisation** | UI in EN/DE/PL, **database content translated automatically** and cached in Firestore, **currency follows the language** |
| **Front-end craft** | Design system on Bootstrap + CSS variables, custom motion system (no animation library), `prefers-reduced-motion`, PWA with offline shell, lazy-loaded routes, measured accessibility |
| **Operability** | Structured pino logs with request ids and secret redaction, `/health` metrics + readiness probe, optional Sentry, OpenAPI/Swagger generated from the live router |
| **Back-office thinking** | KPI dashboard, **sales-per-day chart, CSV export**, bulk actions, Excel/CSV product import, invoices, shipment timeline, newsletter campaigns |

## 🚀 Quick start

```bash
docker compose up --build
```

| | |
|---|---|
| Storefront | http://localhost:3000 |
| Admin panel | http://localhost:3000/admin |
| API · Swagger UI | http://localhost:4000/api/docs |
| Customer login | `demo@vegefoods.dev` / `demo1234` |
| Admin login | `admin@vegefoods.dev` / `admin1234` |

No Firebase project and no API keys are needed: compose starts the **Firestore emulator**, seeds it (16 products, 4 categories,
coupons `WELCOME10` and `FIVER`, sample orders, blog, FAQ, testimonials — with German and Polish translations) and then boots
the API and the web app. Data is wiped on `docker compose down`.

<details><summary><b>No Docker?</b> Run the same demo with Node only</summary>

```bash
# terminal 1 — the real API on an in-memory, pre-seeded Firestore
cd backend && npm ci && npm run demo                                          # → http://localhost:4000

# terminal 2 — the web app
cd frontend && npm ci && REACT_APP_API_URL=http://localhost:4000 npm start    # → http://localhost:3000
```
</details>

<details><summary><b>Run against your own Firebase project</b></summary>

```bash
cd backend && cp .env.example .env     # fill in the values (see Configuration)
npm ci && npm run dev                  # http://localhost:4000
cd ../frontend && cp .env.example .env && npm ci && npm start
```
On a fresh database open `/admin/register` once to create the first admin; after that sign-up is locked.
</details>

## ✨ Features

### 🛍️ Storefront
- Cinematic home page: CMS-driven hero slider, scroll-linked storytelling, pinned category gallery, deal of the day, testimonials, newsletter
- **Shop:** category tabs with live counts, search, price range, in-stock filter, sorting, Gallery and Index views, load-more; **filters live in the URL** (shareable, survive a reload)
- Product pages with gallery, reviews, stock awareness (low-stock / out-of-stock) and share button
- **Cart that survives a refresh** (localStorage, versioned, 30-day expiry, synced across tabs, re-validated against the live catalogue); coupons and free-shipping progress
- **Wishlist** synced to the customer's account
- **Checkout:** inline-validated form; card, Apple Pay, **BLIK**, PayPal, Google Pay and cash on delivery; guest checkout
- Accounts: profile, address book, order history, cancellation, loyalty points
- **Order tracking** by tracking code (event timeline), guest look-up by order number, **status e-mails with a tracking link**
- Journal (blog), FAQ, contact form, legal pages, newsletter sign-up
- **Installable PWA** with an offline shell

### 🧰 Admin panel
- Dashboard: KPIs, revenue charts, **sales-per-day chart**, world map
- CRUD with search, filters, pagination and **bulk actions** for products, categories, coupons, FAQs, blog posts, sliders, testimonials and users
- Orders: status workflow, payment status, invoices, tracking code / carrier / events, internal notes, **CSV export**
- Reviews, contact inbox, newsletter subscribers and campaigns, bulk product import from **Excel / CSV**
- Calendar with reminders, notifications, site settings; roles **admin / editor / viewer**

### ⚙️ Backend automation
| Job | Schedule | What it does |
|---|---|---|
| Cart abandonment | every 2 h | e-mails customers who left items in their cart (once per cart) |
| Order status pipeline | every 5 h | pending → processing → shipped → delivered → complete after configured delays |
| Calendar reminders | daily | e-mails reminders for upcoming admin events |

## 🌍 Internationalisation

**Three layers, all driven by the language switcher** (saved in `localStorage`, defaults to the browser language, falls back to English):

| Layer | How it works |
|---|---|
| **Interface text** | `react-i18next`; the whole storefront is translated into **English · Deutsch · Polski** (Polish plural forms included). A test enforces that every key and `{{placeholder}}` exists in all three files. |
| **Database content** | Products, categories, banners, testimonials, FAQs and blog posts carry `translations: { de, pl }`. Public `GET` endpoints accept `?lang=de\|pl` and overlay only whitelisted text fields, field by field, falling back to English. |
| **Currency** | English → **USD**, German → **EUR**, Polish → **PLN**, formatted with `Intl` (`12,50 €`, `45,63 zł`). |

### Automatic translation of database content
When a visitor picks German or Polish, the API translates every field that has no stored translation, **saves it on the document with a hash of the English source** and serves it — the next visitor reads it straight from the database. If the English text changes, the machine translation is detected as stale and redone; translations written by hand (no hash) are never overwritten. If the provider fails, English is served, so a translation outage can never break a page.

Configure **one** provider in `backend/.env`:

| Variable | Provider |
|---|---|
| `DEEPL_API_KEY` | DeepL (free keys end in `:fx`) |
| `GOOGLE_TRANSLATE_API_KEY` | Google Cloud Translation v2 |
| `LIBRETRANSLATE_URL` (+ optional `LIBRETRANSLATE_API_KEY`) | LibreTranslate |

```bash
cd backend
npm run translate                 # translate everything once, ahead of time (de + pl)
npm run translate -- --lang=de    # one language
npm run translate -- --force      # redo machine translations
```

### Currency
Prices are stored in USD and converted **for display** with configurable rates (`REACT_APP_FX_EUR` default `0.85`, `REACT_APP_FX_PLN` default `3.65` — set current values in `frontend/.env`). The shop price filter takes amounts in the displayed currency.
Payments (Stripe, PayPal, Google Pay) are still **charged in USD**, and checkout states this ("Charged in USD: $X") whenever another currency is shown.

## 🧱 Tech stack
| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, React Router 6, Redux Toolkit, Bootstrap 5.3 + CSS design system, styled-components (admin), react-i18next, Workbox (PWA), Lenis, lucide-react, ApexCharts |
| **Backend** | Node.js 22, Express 4, Firebase Admin SDK (**Firestore**), Joi, JWT, bcryptjs, Multer + Cloudinary, Nodemailer, node-cron, pino, swagger-ui-express, optional Sentry |
| **Payments** | Stripe (PaymentIntents, **BLIK**, wallets, webhooks), PayPal, Google Pay |
| **Quality & tooling** | `node:test` + Supertest, React Testing Library, Playwright, axe-core, Lighthouse, Codecov, GitHub Actions, CodeQL, Dependabot, Docker Compose |

## 🏗 Architecture
```mermaid
flowchart LR
  U([Browser / PWA]) --> FE["React SPA"]
  FE -- "REST + JWT · ?lang=" --> API["Express API<br/>routes → services → Firestore"]
  API --> FS[("Firestore")]
  API --> TR["DeepL · Google · LibreTranslate<br/>(content translation)"]
  API --> CL["Cloudinary"]
  API --> SMTP["SMTP · Nodemailer"]
  API <--> ST["Stripe<br/>cards · BLIK · wallets"]
  API <--> PP["PayPal"]
  CRON["node-cron jobs"] --> API
```

**BLIK checkout (asynchronous payment)**
```mermaid
sequenceDiagram
  participant C as Customer
  participant FE as React checkout
  participant API as Express API
  participant S as Stripe
  C->>FE: choose BLIK, enter 6-digit code
  FE->>API: POST /api/stripe/payment-intent (blik, PLN)
  API->>S: create PaymentIntent (payment_method_types: blik)
  API-->>FE: clientSecret
  FE->>S: confirmBlikPayment(code)
  C->>S: approves in banking app
  S-->>API: webhook payment_intent.succeeded (signature verified, event id stored)
  API->>API: mark order paid (idempotent)
  FE->>API: GET /api/stripe/verify/:id
```

The backend follows **routes → services → data**: route files only wire HTTP to validation and services; business rules
(pricing, stock, coupons, payments, e-mails, translation) live in `services/`. More diagrams and the reasoning behind the key
decisions are in [`docs/architecture.md`](docs/architecture.md) and the [Architecture Decision Records](docs/adr/README.md):
server-side pricing · atomic stock · webhook idempotency · client-state persistence · i18n · observability.

## 🔐 Security
- **Auth:** JWT access + refresh tokens, bcrypt-hashed passwords, separate customer and admin routers
- **Authorisation:** role-based middleware (`admin` / `editor` / `viewer`); admin sign-up is not public — it works once to create the first admin, or when called by an authenticated admin (regression-tested)
- **Trust boundary:** the server recalculates every price and checks stock itself; client-sent prices are ignored
- **Input validation:** Joi schemas for every write endpoint (unknown fields are stripped)
- **Abuse protection:** global rate limit, stricter limits on login/register and on checkout / guest order look-up; request-size limits
- **Hardening:** Helmet, CORS allow-list, CSV export neutralises spreadsheet formulas, secrets redacted from logs
- **Payments:** card data never touches the server (Stripe Elements); webhooks are signature-verified and idempotent
- **Supply chain:** CodeQL on every PR and weekly, Dependabot for npm, GitHub Actions and Docker
- **Secrets:** environment variables only; `.env` is git-ignored; the app fails fast when required variables are missing

## 🧪 Testing & quality

```bash
cd backend  && npm test                 # 80 tests · Supertest on an in-memory Firestore (no network, no credentials)
cd frontend && CI=true npm test         # 60 tests · React Testing Library
cd frontend && npm run build && cd ../e2e && npm ci && npx playwright install chromium && npm test   # 17 browser tests
```

| Layer | What is proven |
|---|---|
| **API** | auth and role escalation · product search / filters / sort / pagination · wishlist · **tampered price ignored** · **no overselling (10 concurrent buyers, 5 units → 5 orders)** · all-or-nothing orders · **Stripe webhook: bad signature, replay, refund** · rate-limit headers · `/health` · CSV export · daily sales · `?lang=` localisation and translator caching · OpenAPI validity and full route coverage |
| **UI** | cart reducer · **cart persistence (corrupt / expired / other tab / quota)** · cart ↔ catalogue sync · filters in the URL · i18n key + placeholder parity and Polish plurals · currency formatting · cart / checkout / product pages |
| **E2E** | browse → search → add to cart → **refresh keeps the cart** → login → COD checkout · German home page (UI **and** database content) · currency switches USD → PLN → EUR · offline page load via the service worker · Swagger UI · admin chart + CSV download · no *critical* axe violations |

**CI** (`.github/workflows`): backend tests with coverage → Codecov; frontend type-check, tests, coverage and build; Playwright against the production build; CodeQL; Dependabot.
Coverage: backend ≈ 60 % lines, frontend ≈ 24 % (the admin panel is excluded from the figure).

**Accessibility & performance** — Lighthouse **Accessibility 94–100 · SEO 100 · Best-practices 96 · Performance: desktop 99–100, mobile 84–96 (CLS 0)**; axe-core went from 39 violated rules to 4 (one false positive). Method, tables and open items: [`docs/accessibility`](docs/accessibility/README.md). *Mobile Home is the weakest page (LCP ≈ 3.6 s on throttled 4G, hero image).*

> **Badges:** replace `OWNER/REPO` with your GitHub path and add the repository to Codecov; they turn green after the first run on `main`.

## 🔌 API
Base path `/api`. JSON responses `{ success, data, message }`. Interactive documentation: **Swagger UI at `/api/docs`** (raw spec at `/api/docs.json`; `npm run docs:export` writes `backend/docs/openapi.json`). The spec is generated from the live Express router and a test fails if any route is undocumented. In production it is off unless `ENABLE_DOCS=true`.

| Area | Endpoints (prefix) | Access |
|---|---|---|
| Catalogue | `/products` (search, filters, sort, pagination, `X-Total-Count`), `/products/:id/reviews`, `/categories`, `/sliders`, `/testimonials`, `/faqs`, `/blogs` — all accept `?lang=` | public |
| Customer | `/auth`, `/wishlist`, `/orders`, `/addresses` | user |
| Orders & tracking | `/orders`, `/orders/lookup`, `/tracking`, `/coupons` | public / user |
| Payments | `/stripe` (payment-intent, verify, webhook), `/paypal`, `/gpay` | public / user |
| Engagement | `/newsletter`, `/contact`, `/calendar`, `/settings` | public |
| Admin | `/admin/auth`, `/admin/dashboard`, `/admin/orders` (+ `/sales/daily`, `/export.csv`), `/admin/products`, `/admin/users`, … | admin / editor / viewer |
| Operations | `/health`, `/health/ready` | public |

## ⚙️ Configuration
Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env`. With `FIRESTORE_EMULATOR_HOST` set, the API needs no Firebase credentials.

| Backend variable | Purpose |
|---|---|
| `PORT`, `NODE_ENV`, `CLIENT_URL`, `CORS_ORIGINS` | server and CORS allow-list |
| `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | token signing |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_STORAGE_BUCKET` | Firestore service account |
| `CLOUDINARY_*` · `MAIL_HOST/PORT/USER/PASS/FROM` | image uploads · transactional e-mail |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` · `PAYPAL_CLIENT_ID/SECRET/MODE` · `GPAY_MERCHANT_ID/NAME` | payments |
| `DEEPL_API_KEY` / `GOOGLE_TRANSLATE_API_KEY` / `LIBRETRANSLATE_URL` | automatic content translation (optional) |
| `LOG_LEVEL`, `SENTRY_DSN`, `ORDER_RATE_LIMIT_MAX`, `ENABLE_DOCS` | operations (optional) |

| Frontend variable | Purpose |
|---|---|
| `REACT_APP_API_URL` | base URL of the API, e.g. `http://localhost:4000` |
| `REACT_APP_STRIPE_PUBLISHABLE_KEY`, `REACT_APP_PAYPAL_CLIENT_ID` | payment widgets |
| `REACT_APP_FX_EUR`, `REACT_APP_FX_PLN` | display exchange rates (units per 1 USD) |

> `FIREBASE_PRIVATE_KEY` must be wrapped in double quotes (or written on one line with `\n`); the loader accepts quoted, escaped and base64 forms and explains failures.

## 🩺 Operations
- `GET /health` — liveness, uptime, request counts, p50/p95 latency, memory · `GET /health/ready` — checks Firestore (503 when down)
- JSON logs (pino) with an `X-Request-Id` on every request; secrets and tokens are redacted; `LOG_LEVEL` controls verbosity
- Set `SENTRY_DSN` to report 5xx errors
- Stripe: point the webhook at `POST /api/stripe/webhook`; locally `stripe listen --forward-to localhost:4000/api/stripe/webhook`

## ☁️ Deployment
- **Frontend:** Vercel (or any static host) — set the `REACT_APP_*` variables
- **Backend:** any long-running Node host (Render, Railway, Fly.io, a VPS). It runs `node-cron` jobs, so do **not** deploy it as short-lived serverless functions. Add the deployed origin to `CORS_ORIGINS` and point the Stripe webhook to `https://<api-host>/api/stripe/webhook`

## 🛠 Engineering notes
Problems found and solved while building and reviewing the project:

- **Overselling.** Stock is now checked and decremented in a single Firestore transaction together with order creation; a concurrency test (10 buyers, 5 units) proves exactly 5 orders succeed, and cancellation restores stock.
- **Client-controlled prices.** The API used to trust the price in the order payload. Prices are now looked up server-side; a test sends a tampered price and checks it is ignored.
- **Webhook replays.** Stripe can deliver an event more than once. Event ids are stored and duplicates acknowledged without side effects; refunds are handled too.
- **Stripe webhook hanging.** `express.json()` ran before the webhook route and consumed the stream. Mounting `express.raw()` for the webhook *before* the JSON parser fixed it — important for BLIK, which confirms asynchronously.
- **Route-order bug.** `DELETE /bulk` was shadowed by `DELETE /:id` in six routers. One shared `registerBulkRoutes` helper, registered first, replaced the copies.
- **Privilege escalation.** Admin registration accepted a client-supplied `role`; it is now locked down with a regression test.
- **Stale translations.** Machine translations store a hash of their English source, so editing a product description invalidates only the machine copy, never a human translation.
- **Hidden date bug.** A test double flattened `Date` objects, which a browser E2E test caught as "Invalid Date" in the admin CSV and the sales chart; fixed in the code (safe date helpers) and in the fake.
- **Positioning bug.** A leftover `transform` after the page-intro animation made `position: fixed` children follow the page; fixed with `animation-fill-mode: backwards`.

## 🗺 Limitations & roadmap
Honest status, so nothing here is a surprise:

- **Currency is display-only.** Charges are made in USD (BLIK in PLN). True multi-currency checkout needs per-currency amounts in the payment services and live exchange rates.
- **Translations:** the storefront UI and database content are translated; the **legal pages** (Privacy, Terms, Shipping, Returns), the **admin panel** and some payment-provider error messages are English only. Content without a stored translation stays English until a provider key is configured (or `npm run translate` is run).
- **Stock reservation:** for deferred payments (card via webhook, PayPal, BLIK) stock is checked at order time but not reserved until payment confirms ([ADR 0002](docs/adr/0002-atomic-stock.md)).
- **Payment providers** need external accounts, so Stripe / PayPal / Google Pay were not exercised end to end here; the webhook is tested with a stubbed signature check and cash on delivery end to end.
- **Coverage:** frontend ≈ 24 %; the admin panel has no unit tests.
- **Mobile performance** of the home page is 84 on throttled 4G (hero image); desktop is 99–100.
- Demo product art is generated placeholder artwork — drop real photos into `frontend/public/images`.

**Next:** Vite migration (CRA is in maintenance mode) · TypeScript on the backend with shared API types · charging in the display currency · stock reservation for deferred payments · image CDN transforms and Lighthouse CI.

## 👤 Author
**Uravashi Vagadiya** — full-stack developer, open to roles in Poland.

## 📄 License
Released under the [MIT License](LICENSE).