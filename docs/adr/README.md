# Architecture Decision Records

Short notes on *why* things are the way they are. See also [../architecture.md](../architecture.md).

| # | Decision |
|---|---|
| [0001](0001-server-side-pricing.md) | The server prices every order |
| [0002](0002-atomic-stock.md) | Stock is checked and deducted in one transaction |
| [0003](0003-webhook-idempotency.md) | Stripe webhooks are verified and idempotent |
| [0004](0004-client-state-persistence.md) | Cart and wishlist persist in localStorage |
| [0005](0005-i18n.md) | i18next with en / gu / pl |
| [0006](0006-observability.md) | Structured logs, in-process metrics, optional Sentry |
