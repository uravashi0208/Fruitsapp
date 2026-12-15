<div align="center">

# 🥬 Vegefoods

### Full-stack organic grocery e-commerce platform — storefront, admin panel and API

A production-style shop for fresh fruit and vegetables: cinematic storefront, a complete admin back-office,
Stripe / **BLIK** / PayPal payments, automated e-mails and order workflows.

[**🔗 Live demo**](https://fruitsapp-one.vercel.app/) &nbsp;·&nbsp; [Features](#-features) &nbsp;·&nbsp; [Architecture](#-architecture) &nbsp;·&nbsp; [Getting started](#-getting-started) &nbsp;·&nbsp; [Engineering notes](#-engineering-notes)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-4.9-3178C6?logo=typescript&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2-764ABC?logo=redux&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?logo=nodedotjs&logoColor=white)
![Firebase](https://img.shields.io/badge/Firestore-Firebase_Admin-FFCA28?logo=firebase&logoColor=black)
![Stripe](https://img.shields.io/badge/Stripe-BLIK_·_Cards-635BFF?logo=stripe&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

<img src="docs/screenshots/01-home-hero.jpg" alt="Vegefoods home page — cinematic hero with kinetic typography" width="100%">

</div>

---

## 📑 Table of contents
- [Overview](#-overview) · [What this project demonstrates](#-what-this-project-demonstrates) · [Screenshots](#-screenshots)
- [Features](#-features) · [Tech stack](#-tech-stack) · [Architecture](#-architecture) · [Project structure](#-project-structure)
- [Design system & UX engineering](#-design-system--ux-engineering) · [Security](#-security)
- [Getting started](#-getting-started) · [API overview](#-api-overview) · [Testing](#-testing) · [Deployment](#-deployment)
- [Engineering notes](#-engineering-notes) · [Roadmap & known limitations](#-roadmap--known-limitations) · [Author](#-author)

## 🌱 Overview
Vegefoods is a complete e-commerce system built end-to-end: a React/TypeScript single-page storefront, a
role-based admin dashboard, and a Node/Express REST API backed by Firestore.
It covers the full customer journey — browse, filter, wishlist, cart, coupons, checkout with several payment
methods, order tracking — and the full operational side: catalogue, orders, invoices, reviews, newsletters,
a blog/CMS, a calendar and automated e-mails driven by cron jobs.

> The storefront targets the **Polish market** too: **BLIK** payments are implemented through Stripe PaymentIntents (PLN).

## 🎯 What this project demonstrates
| Skill | Evidence in the code |
|---|---|
| **Payments & money flows** | Stripe PaymentIntents incl. **BLIK (PLN)**, PayPal create/capture, Google Pay / Apple Pay, cash on delivery — `be/routes/stripe.js`, `be/services/stripeService.js`, `fe/src/pages/CheckoutPage.tsx` |
| **Data integrity** | Stock is deducted inside a **Firestore transaction** and restored on cancellation — `be/services/orderService.js` |
| **Async automation** | 3 `node-cron` jobs: abandoned-cart e-mails (every 2 h), order-status pipeline (pending → processing → shipped → delivered → complete), calendar reminders — `be/cron/` |
| **Security** | JWT access/refresh, role-based access (admin / editor / viewer), Joi validation, Helmet, CORS allow-list, rate limiting, locked-down admin sign-up with a regression test — `be/middleware/`, `be/tests/` |
| **Front-end craft** | Design system built on Bootstrap + CSS variables, reusable component library, custom motion system (no animation library), `prefers-reduced-motion` support — `fe/src/components/`, `fe/src/styles/` |
| **State & architecture** | Redux Toolkit slices, typed API layer, lazy-loaded routes, one route table, hooks for data/filters — `fe/src/store/`, `fe/src/hooks/`, `fe/src/api/` |
| **Back-office product thinking** | Dashboard with charts and a country map, bulk actions, **Excel/CSV product import**, invoices, shipment tracking timeline, newsletter campaigns |

## 📸 Screenshots
<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/02-home-categories.jpg" alt="Pinned horizontal category gallery"><br><sub><b>Scroll-driven category gallery</b> — vertical scroll drives the cards sideways</sub></td>
    <td width="50%"><img src="docs/screenshots/03-home-products.jpg" alt="Featured products on a light section"><br><sub><b>Featured products</b> — spotlight + tilt on hover, quick add-to-cart</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/04-home-deal.jpg" alt="Deal of the day with countdown"><br><sub><b>Deal of the day</b> — parallax photo, live countdown</sub></td>
    <td><img src="docs/screenshots/05-shop-gallery.jpg" alt="Shop gallery with sticky filter bar"><br><sub><b>Shop · Gallery view</b> — sticky filter bar with live counts, mixed card sizes</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/06-shop-index-hover-preview.jpg" alt="Shop index view with hover preview"><br><sub><b>Shop · Index view</b> — typographic list, product photo follows the cursor</sub></td>
    <td><img src="docs/screenshots/07-journal.jpg" alt="Journal (blog) with featured story"><br><sub><b>Journal</b> — featured story and editorial grid</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/08-blog-post.jpg" alt="Blog post page"><br><sub><b>Article</b> — reading-progress bar, parallax cover, drop cap</sub></td>
    <td><img src="docs/screenshots/09-footer.jpg" alt="Newsletter band and footer"><br><sub><b>Newsletter & footer</b> — lime gradient band, compact footer</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/10-mobile.jpg" alt="Mobile layouts: hero, shop grid, full-screen menu" width="80%"><br><sub><b>Fully responsive</b> — mobile hero, 2-column shop grid, full-screen animated menu</sub></p>

> Screenshots are rendered from the project's own UI.

## ✨ Features

### 🛍️ Storefront
- Cinematic home page: CMS-driven hero slider, scroll-linked storytelling, pinned category gallery, deal of the day, testimonials, newsletter
- **Shop** with category tabs + live counts, search, price range, sorting, **Gallery** and **Index** views, load-more pagination
- Product pages with reviews, wishlist, stock-aware cards (low-stock / out-of-stock states)
- Cart with quantity limits, out-of-stock detection, **coupon codes** and free-shipping threshold
- **Checkout** with Card, **BLIK**, PayPal, Google Pay / Apple Pay and Cash on delivery; guest checkout supported
- Accounts: profile, address book, order history, order cancellation, loyalty-points balance & history
- **Public order tracking** by tracking code (timeline of events) and guest order look-up by order number
- Journal (blog), FAQ, contact form, legal pages (shipping, returns, terms, privacy), newsletter sign-up

### 🧰 Admin panel
- Dashboard with KPIs, charts (ApexCharts) and a world map
- CRUD with search, filters, pagination and **bulk actions** for products, categories, coupons, FAQs, blog posts, sliders, testimonials, users
- Orders: status workflow, payment status, **invoice view**, tracking code / carrier / delivery events, internal notes
- Review management, contact-form inbox, newsletter subscribers and **campaign sending**; bulk product import from **Excel / CSV**
- Calendar with reminders, notifications, site settings (name, contact, social links)
- Role-based access: **admin**, **editor**, **viewer**

### ⚙️ Backend automation
| Job | Schedule | What it does |
|---|---|---|
| Cart abandonment | every 2 h | e-mails customers who left items in their cart (once per cart) |
| Order status pipeline | every 5 h | moves orders pending → processing → shipped → delivered → complete after configured delays |
| Calendar reminders | daily | e-mails reminders for upcoming admin events |

## 🧱 Tech stack
| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, React Router 6, Redux Toolkit, Bootstrap 5.3 + custom CSS design system, styled-components (admin & legacy pages), Lenis (smooth scroll), lucide-react, ApexCharts |
| **Backend** | Node.js, Express 4, Firebase Admin SDK (**Firestore**), Joi, JSON Web Tokens, bcryptjs, Multer + **Cloudinary**, Nodemailer, node-cron, `xlsx` |
| **Payments** | Stripe (PaymentIntents, **BLIK**, wallets, webhooks), PayPal, Google Pay |
| **Security** | Helmet, CORS allow-list, express-rate-limit, Joi validation, RBAC middleware |
| **Tooling / hosting** | Create React App, Node test runner, GitHub Actions (CI), Vercel (frontend) |

## 🏗 Architecture
```mermaid
flowchart LR
  U([Browser]) --> FE["React SPA<br/>Vercel"]
  FE -- "REST + JWT" --> API["Express API<br/>routes → services → Firestore"]
  API --> FS[("Firestore")]
  API --> CL["Cloudinary<br/>image uploads"]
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
  S-->>API: webhook payment_intent.succeeded (signature verified)
  API->>API: mark order paid, store payment details
  FE->>API: GET /api/stripe/verify/:id  (status check)
```

The backend follows **routes → services → data**: route files only wire HTTP to validation and services; business rules
(stock, coupons, payments, e-mails) live in `services/`; shared helpers (bulk routes, sort order, private-key parsing) in `utils/` and `config/`.

## 📁 Project structure
```text
.
├── fe/                         # React + TypeScript storefront & admin
│   └── src/
│       ├── components/
│       │   ├── common/         # design-system components (Button, Section, Modal, Pagination…)
│       │   ├── motion/         # SmoothScroll, Cursor, SplitText, Parallax, HScroll, Counter…
│       │   ├── sections/       # home sections (Hero, Categories, Products, Deal…)
│       │   ├── layout/         # Navbar, Footer, AppShell
│       │   └── cart/           # CartRow, CouponBox
│       ├── pages/              # route components
│       ├── hooks/              # data, filters, cart, auth, scroll & motion hooks
│       ├── store/              # Redux Toolkit slices
│       ├── api/                # typed API client
│       ├── styles/             # theme.css (tokens) · common.css (shared classes)
│       └── admin/              # admin app (layout, pages, shared UI)
├── be/                         # Express API
│   ├── routes/                 # HTTP layer (public / user / admin routers)
│   ├── services/               # business logic
│   ├── middleware/             # auth, RBAC, rate limiting, error handling
│   ├── validations/            # Joi schemas
│   ├── cron/                   # scheduled jobs
│   ├── utils/                  # mailer, uploads, bulk routes, helpers
│   ├── config/                 # env validation, Firebase init
│   └── tests/                  # node:test suites
├── docs/screenshots/           # images used in this README
└── .github/workflows/ci.yml    # CI: backend tests + frontend type-check
```

## 🎨 Design system & UX engineering
- **Tokens first** — every colour, radius, shadow and easing lives in `theme.css` (CSS variables mapped onto Bootstrap 5.3). Palette: a charcoal **ink** stage, warm **cream** surfaces and a single **lime** accent.
- **Write a style once** — layout is Bootstrap utilities; anything Bootstrap lacks is one `vf-` class in `common.css`, reused everywhere.
- **Reusable components** — `Button`, `Section`, `SectionHeader`, `Reveal`, `Modal`, `Pagination`, `QuantityStepper`, form fields, and more.
- **Motion system without a library** (only `lenis` for inertial scroll): split-text headline reveals, scroll-linked text, a pinned horizontal scroller, parallax, counters, magnetic buttons, a custom cursor and spotlight/tilt cards — built on `requestAnimationFrame` and `IntersectionObserver`.
- **Accessibility** — `prefers-reduced-motion` disables smooth-scroll, cursor, parallax and reveals; visible `:focus-visible` rings; headlines keep full text in `aria-label`; the custom cursor only runs on fine pointers. (E-commerce in the EU falls under the **European Accessibility Act**.)
- **Performance** — lazy-loaded routes, lazy images, no animation framework, pinned scroller degrades to a native swipe row on mobile.

## 🔐 Security
- **Auth:** JWT access + refresh tokens, bcrypt-hashed passwords, separate customer and admin auth routers
- **Authorisation:** role-based middleware (`admin` / `editor` / `viewer`). **Admin sign-up is not public** — it only works once to create the first admin, or when called by an authenticated admin (covered by [tests](be/tests/adminRegisterGuard.test.js))
- **Input validation:** 18 Joi schemas validate request bodies (auth, products, orders, coupons, content…)
- **Hardening:** Helmet, CORS allow-list from env, global + auth-specific rate limits, request-size limits
- **Payments:** card data never touches the server (Stripe Elements); webhooks are verified with Stripe's signature
- **Secrets:** all credentials via environment variables; the app fails fast if required variables are missing; `.env.example` provided

## 🚀 Getting started

### Prerequisites
Node.js 18+, a Firebase project (Firestore + service account), and — for the full feature set — Stripe, PayPal, Cloudinary and SMTP credentials.

### 1 · Backend
```bash
cd be
cp .env.example .env        # then fill in the values below
npm install
npm run dev                 # http://localhost:4000
```
| Variable | Purpose |
|---|---|
| `PORT`, `NODE_ENV`, `CLIENT_URL`, `CORS_ORIGINS` | server & CORS allow-list (comma-separated origins) |
| `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | token signing |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_STORAGE_BUCKET` | Firestore (service account) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | image uploads |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` | transactional e-mail |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe payments & webhooks |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_MODE` | PayPal |
| `GPAY_MERCHANT_ID`, `GPAY_MERCHANT_NAME` | Google Pay |

> **Tip:** `FIREBASE_PRIVATE_KEY` must be wrapped in double quotes (or written on one line with `\n`). The loader normalises quoted, escaped and base64 forms and prints a clear error if the key is truncated.

### 2 · Frontend
```bash
cd fe
cp .env.example .env
npm install                 # .npmrc enables legacy-peer-deps
npm start                   # http://localhost:3000
```
| Variable | Purpose |
|---|---|
| `REACT_APP_API_URL` | base URL of the API, e.g. `http://localhost:4000` |
| `REACT_APP_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key |
| `REACT_APP_PAYPAL_CLIENT_ID` | PayPal client id |

### 3 · First admin
On a fresh database open **`/admin/register`** once to create the first admin account. After that, sign-up is locked and
only an authenticated admin can create more accounts. Then sign in at **`/admin/login`**.

<!-- Demo admin credentials for reviewers (use a read-only/viewer account):
     Email: ...      Password: ...   -->

### Stripe webhook (local)
```bash
stripe listen --forward-to localhost:4000/api/stripe/webhook   # copy the signing secret into STRIPE_WEBHOOK_SECRET
```

## 🔌 API overview
Base path `/api`. Responses are JSON `{ success, data, message }`; errors use a consistent error handler.

| Area | Endpoints (prefix) | Access |
|---|---|---|
| Catalogue | `/products`, `/products/:id/reviews`, `/categories`, `/sliders`, `/testimonials`, `/faqs`, `/blogs` | public |
| Customer | `/auth`, `/wishlist`, `/orders`, `/addresses` | user |
| Orders & tracking | `/orders`, `/tracking`, `/coupons` | public / user |
| Payments | `/stripe` (payment-intent, verify, webhook), `/paypal`, `/gpay` | public / user |
| Engagement | `/newsletter`, `/contact`, `/calendar`, `/settings` | public |
| Admin | `/admin/auth`, `/admin/dashboard`, `/admin/products`, `/admin/orders`, `/admin/users`, `/admin/coupons`, `/admin/blogs`, `/admin/newsletter`, `/admin/calendar`, `/admin/notifications`, `/admin/settings` … | admin / editor / viewer |

## 🧪 Testing
```bash
cd be && npm test           # Node's built-in test runner (no extra dependencies)
cd fe && npx tsc --noEmit   # strict TypeScript check
```
Current automated coverage focuses on a **security regression suite** (admin sign-up can't be abused — 6 cases). See the roadmap for what's next.

## ☁️ Deployment
- **Frontend:** Vercel — set `REACT_APP_API_URL`, `REACT_APP_STRIPE_PUBLISHABLE_KEY`, `REACT_APP_PAYPAL_CLIENT_ID`.
- **Backend:** any long-running Node host (Render, Railway, Fly.io, a VPS…). It runs scheduled jobs with `node-cron`, so it should **not** be deployed as short-lived serverless functions. Set all backend variables and add the deployed origin to `CORS_ORIGINS`; point the Stripe webhook to `https://<api-host>/api/stripe/webhook`.

## 🛠 Engineering notes
A few problems found and solved while building / reviewing this project:

- **Stripe webhook hanging.** `express.json()` ran before the webhook route, consuming the stream, so the "collect raw body" step waited forever. Reproduced with a minimal Express app and fixed by mounting `express.raw()` for `/api/stripe/webhook` *before* the JSON parser — important for BLIK, which confirms asynchronously.
- **Route-order bug.** `DELETE /bulk` was shadowed by `DELETE /:id` in six routers, so bulk delete never worked. Extracted one shared `registerBulkRoutes` helper, registered before the `/:id` routes (also chunks Firestore batches at 450 writes).
- **Privilege escalation.** Admin registration accepted a client-supplied `role`. Locked down to first-admin bootstrap or authenticated admins, with a regression test.
- **Overselling.** Stock is decremented inside a Firestore transaction and restored when an order is cancelled.
- **Positioning bug.** A leftover `transform` after the page-intro animation made `position: fixed` children follow the page instead of the viewport; fixed with `animation-fill-mode: backwards`.
- **Config robustness.** Required env vars are validated at start-up; the Firebase private key loader accepts every common paste format and explains failures.
- **Duplication removed.** Shared helpers for sort order, bulk routes and image URLs; a single route table on the frontend; one place for every colour.

## 🗺 Roadmap & known limitations
Honest status, so nothing here is a surprise:
- [ ] **Automated tests** — only the security suite exists today; add API tests (Supertest) and component tests (React Testing Library)
- [ ] **Design-system migration** — Home, Shop, Journal, Cart, About, Contact, Wishlist use the new system; Checkout, Product detail, Account, Orders, Tracking and the admin panel still use styled-components
- [ ] **Vite migration** — Create React App is in maintenance mode
- [ ] **TypeScript on the backend** and shared API types
- [ ] **i18n** (Polish / English) and true multi-currency pricing (BLIK charges are created in PLN today)
- [ ] **Observability** — structured logging and error tracking; OpenAPI documentation
- [ ] **Performance budget** — image CDN transforms, Lighthouse CI

## 👤 Author
** Uravashi Vagadiya** — full-stack developer, open to roles in Poland.


## 📄 License
Released under the [MIT License](LICENSE).
