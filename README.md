# 🥬 Vegefoods — full-stack e-commerce

[![CI](https://github.com/OWNER/REPO/actions/workflows/ci.yml/badge.svg)](https://github.com/OWNER/REPO/actions/workflows/ci.yml)
![Backend tests](https://img.shields.io/badge/backend%20tests-34%20passing-2f6a1c)
![Frontend tests](https://img.shields.io/badge/frontend%20tests-31%20passing-2f6a1c)
![Lighthouse a11y](https://img.shields.io/badge/Lighthouse%20a11y-94–100-2f6a1c)
![Lighthouse SEO](https://img.shields.io/badge/Lighthouse%20SEO-100-2f6a1c)

An online grocery store with a storefront, checkout (Stripe, PayPal, Google Pay, BLIK, cash on delivery) and a full admin panel.
**React 18 + TypeScript** on the front, **Node/Express + Firestore** on the back.

![Demo: browse, add to cart, coupon, sign in, checkout, admin](docs/media/demo.gif)

<sub>60-second tour — [watch the MP4](docs/media/demo.mp4) · storefront → product → cart + coupon → sign in → checkout → order appears in the admin panel.</sub>

---

## ▶ Run it in one command

```bash
docker compose up --build
```

| | |
|---|---|
| Store | http://localhost:3000 |
| Admin panel | http://localhost:3000/admin |
| API · Swagger UI | http://localhost:4000/api/docs |
| Customer login | `demo@vegefoods.dev` / `demo1234` |
| Admin login | `admin@vegefoods.dev` / `admin1234` |

No Firebase project, no API keys: compose starts the **Firestore emulator**, seeds it (16 products, 4 categories, coupons `WELCOME10` and `FIVER`, 4 sample orders, blog, FAQ, testimonials) and then boots the API and the web app. Data is wiped on `docker compose down`.

<details><summary><b>No Docker?</b> Run the same demo with Node only</summary>

```bash
# terminal 1 — the real API on an in-memory Firestore, pre-seeded
cd backend && npm ci && npm run demo            # → http://localhost:4000

# terminal 2 — the web app
cd frontend && npm ci && REACT_APP_API_URL=http://localhost:4000 npm start   # → http://localhost:3000
```
</details>

## What's inside

| | |
|---|---|
| **Storefront** | Home with scroll-driven motion, shop with filters/search/sort, product pages with gallery, stock awareness and reviews, wishlist, cart with coupons and free-shipping progress, blog, FAQ, contact, order tracking |
| **Checkout** | Inline-validated shipping form, 6 payment methods — card, Apple Pay and BLIK (Stripe Elements), PayPal, Google Pay, cash on delivery |
| **Admin** | Dashboard with revenue charts, products, categories, orders (+ invoices), users and roles (admin / editor / viewer), coupons, sliders, blog, FAQ, newsletter, calendar |
| **API** | 177 REST endpoints, JWT access + refresh tokens, role-based access, Joi validation, rate limiting, Helmet, Firestore transactions for stock |
| **Quality** | 65 automated tests, CI on every push, OpenAPI/Swagger generated from the live router, measured accessibility |

## Architecture

```
┌──────────────┐  REST/JSON + JWT   ┌───────────────────────┐        ┌────────────┐
│ React 18 SPA │ ─────────────────▶ │ Express API (Node 22) │ ─────▶ │ Firestore  │
│ Redux Toolkit│ ◀───────────────── │ routes → services     │        └────────────┘
│ Bootstrap 5  │                    │ Joi · Helmet · cron   │ ─────▶ Stripe · PayPal · SMTP · Cloudinary
└──────────────┘                    └───────────────────────┘
```

```
backend/    routes/ → services/ → config/firebase    (validations/, middleware/, cron/, utils/)
            tests/        Supertest suites + an in-memory Firestore fake (no network, no credentials)
            docs/         OpenAPI builder (reads the Express router stack, so it can't go stale)
            scripts/      seed.js · demo-server.js · listRoutes.js
frontend/   src/pages · src/components · src/store (Redux) · src/api · src/admin
docs/       media/ (demo GIF + MP4) · accessibility/ (Lighthouse + axe report)
```

## API documentation

Swagger UI at **`/api/docs`** (raw spec: `/api/docs.json`; `npm run docs:export` writes `backend/docs/openapi.json`).
The spec is built from the live Express router, so a test fails if any route is undocumented. In production it is off unless `ENABLE_DOCS=true`.

## Tests & CI

```bash
cd backend  && npm test                 # 34 tests · Supertest against the real app on an in-memory Firestore
cd frontend && CI=true npm test         # 31 tests · React Testing Library
```

Backend: auth (register/login/refresh/ban/role-escalation), products (filters, RBAC), orders (totals, stock deduction, validation, ownership), OpenAPI validity and coverage.
Frontend: cart reducer (stock caps), cart/checkout/product pages, coupon box, quantity stepper.
GitHub Actions (`.github/workflows/ci.yml`) runs backend tests, then type-check + tests + production build of the frontend on every push and pull request.

> **Badge:** replace `OWNER/REPO` at the top of this file with your GitHub path. It turns green after the first passing run on `main`.

## Accessibility & performance

Lighthouse **Accessibility 94–100 · SEO 100 · Best-practices 96 · Performance 87–100 (CLS 0)**, and axe-core went from 39 violated rules to 4 (one false positive, explained in the report).
Full tables, method and open items: **[docs/accessibility](docs/accessibility/README.md)**.

## Configuration

Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env` for real Firebase/Stripe/PayPal/Cloudinary/SMTP credentials.
`.env` files are git-ignored — never commit them. With `FIRESTORE_EMULATOR_HOST` set, the API needs no Firebase credentials.

## Known limitations

- The cart lives in Redux only, so a full page refresh empties it (localStorage persistence is a small, obvious next step).
- The order endpoint recomputes shipping/tax server-side but still trusts the **unit prices** sent by the client; production should look prices up from `products`.
- Demo product art is generated placeholder artwork (`scripts/generate-demo-images.js`) — drop real photos into `frontend/public/images`.
- Stripe/PayPal/Google Pay flows were not exercised end-to-end in the demo (they need external accounts); cash-on-delivery was.
