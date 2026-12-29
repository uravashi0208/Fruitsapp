# ADR 0003 — Stripe webhooks are verified and idempotent

**Status:** accepted

## Context
Stripe retries deliveries and can send the same event twice. Handlers that deduct stock or mark paid must not run twice.

## Decision
1. Verify the signature on the **raw** body (route registered before `express.json`).
2. Store each processed `event.id` in `stripe_events`; a repeat is acknowledged (`200`, `duplicate: true`) and skipped.
3. Orders additionally guard on "was already paid", so a *different* event for a paid order cannot deduct stock again.
4. `charge.refunded` (full refund) marks the order `refunded`.

## Consequences
Bad signature → `400`, nothing changes. The event is recorded *after* handling, so a crash mid-handler lets Stripe retry.
