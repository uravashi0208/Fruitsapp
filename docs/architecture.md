# Architecture

## System context

```mermaid
flowchart LR
  subgraph Browser
    SPA["React 18 SPA<br/>(Redux Toolkit, i18n en/gu/pl)"]
    SW["Service worker<br/>(Workbox, offline shell)"]
    LS[("localStorage<br/>cart · wishlist · language")]
  end
  subgraph API["Express API (Node 22)"]
    MW["helmet · CORS · rate limits<br/>pino request log · metrics"]
    R["Routes + Joi validation"]
    S["Services<br/>(orders, products, wishlist…)"]
    DOCS["/api/docs (Swagger UI)"]
    HEALTH["/health · /health/ready"]
  end
  FS[("Firestore")]
  STRIPE["Stripe"]
  PAYPAL["PayPal"]
  SMTP["SMTP"]
  SENTRY["Sentry (optional)"]

  SPA <--> SW
  SPA <--> LS
  SPA -- "JSON + JWT" --> MW --> R --> S --> FS
  STRIPE -- "signed webhook" --> MW
  S --> STRIPE & PAYPAL & SMTP
  MW -. errors .-> SENTRY
```

## Placing an order (the part that has to be right)

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant F as Firestore
  participant S as Stripe

  B->>A: POST /api/orders {productId, quantity}[]  (client prices ignored)
  A->>F: BEGIN transaction
  A->>F: read every product
  Note over A,F: unavailable → 409 · not enough stock → 409
  A->>F: write order (prices from the DB) + deduct stock (COD / paid)
  A->>F: COMMIT (all-or-nothing, serialised per product)
  A-->>B: 201 order
  Note over B,S: async methods (card/PayPal/BLIK) start as "pending"
  S->>A: webhook payment_intent.succeeded (signed)
  A->>F: event id seen? → ack and stop (idempotent)
  A->>F: mark paid + deduct stock exactly once
  A-->>B: status e-mail with tracking link (on every status change)
```

## Repository layout

| Path | What lives there |
|---|---|
| `backend/` | Express API, services, Joi schemas, OpenAPI generation, tests (`node:test` + Supertest, in-memory Firestore) |
| `frontend/` | React storefront + admin, RTL/Jest tests, PWA service worker |
| `e2e/` | Playwright tests against the real API and the production build |
| `docs/` | Architecture, ADRs, accessibility report, demo media |
| `.github/` | CI, CodeQL, Dependabot |

## Observability

* **Logs** – JSON via pino, one line per request with `X-Request-Id` (callers may supply it). Auth headers, cookies and password-like fields are redacted.
* **Health** – `GET /health` (liveness + uptime, request counts by class, p50/p95 latency, memory); `GET /health/ready` (checks Firestore, `503` if unreachable).
* **Errors** – 5xx are logged and sent to Sentry when `SENTRY_DSN` is set (no-op otherwise).
