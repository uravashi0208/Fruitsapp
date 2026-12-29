# ADR 0004 — Cart and wishlist persist in localStorage

**Status:** accepted

## Decision
Redux state for cart and wishlist is written to `localStorage` (`vf_state_v1`, versioned, 30-day expiry), restored on boot, and synced across tabs through the `storage` event. Reads are validated line by line; corrupt or outdated data yields an empty cart, never a crash. When storage is unavailable the app keeps working in memory.

For signed-in users the wishlist also lives on the server: on login the guest list is merged into the account list, and toggles are optimistic with rollback on failure.

## Alternatives rejected
* Server-side cart for everyone — requires accounts or anonymous sessions; overkill for this scope.
* `redux-persist` — an extra dependency for ~60 lines we want to test directly.
