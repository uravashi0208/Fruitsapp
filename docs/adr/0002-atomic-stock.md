# ADR 0002 — Stock is checked and deducted in one transaction

**Status:** accepted

## Context
Stock was deducted *after* saving the order, per product, with errors swallowed. Two buyers racing for the last unit both succeeded and stock was clamped to 0 (overselling).

## Decision
`createOrder` runs one Firestore transaction that reads all products, rejects the order (`409`) if any is unavailable or short, writes the order and — for payments that are settled at order time (COD, already paid) — decrements stock. Methods that settle later (card via webhook, PayPal, BLIK) validate stock at order time and deduct when the payment is confirmed.

## Consequences
* 10 concurrent buyers for 5 units → exactly 5 orders, stock 0 (test models Firestore's serialisable transactions).
* Multi-item orders are all-or-nothing.
* **Known gap:** for deferred-payment methods stock is *checked* but not *reserved*; the last unit can still be taken before the webhook arrives. A reservation with expiry would close it.
