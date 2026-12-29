# ADR 0001 — The server prices every order

**Status:** accepted

## Context
The cart lives in the browser (and, since localStorage persistence, can be edited by the user). The original `POST /api/orders` trusted `price` from the request, so a user could pay $0.01 for anything.

## Decision
The client sends only `productId` and `quantity`. The API loads each product inside the order transaction and uses *its* name, price and image. Any `price` in the request is ignored (and optional in the schema). Shipping (free over 100, else 9.99) and tax (8 %) are computed from those prices.

## Consequences
* A tampered cart cannot change what is charged (covered by a Supertest test and an E2E test).
* The cart page can show a stale price; on load the saved cart is reconciled with the live catalogue (`syncCartWithCatalog`).
* Unknown, inactive or draft products now fail the order with `409` instead of silently passing through.
