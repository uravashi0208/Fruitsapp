# Vegefoods — Frontend

React 18 + TypeScript single-page app: the storefront and the admin panel (`/admin`).
See the **[root README](../README.md)** for the project overview, screenshots and architecture.

## Run
```bash
cp .env.example .env     # set REACT_APP_API_URL, REACT_APP_STRIPE_PUBLISHABLE_KEY, REACT_APP_PAYPAL_CLIENT_ID
npm install              # .npmrc enables legacy-peer-deps
npm start                # http://localhost:3000
npm run build            # production build
npx tsc --noEmit         # type-check
```

## Where things live
| Path | What |
|---|---|
| `src/styles/theme.css` | all design tokens (colour, radius, shadow, easing) mapped onto Bootstrap 5.3 |
| `src/styles/common.css` | shared `vf-` classes and Bootstrap re-skin — write a style once, reuse by class name |
| `src/components/common/` | design-system components (`Button`, `Section`, `Modal`, `Pagination`, form fields…) |
| `src/components/motion/` | `SmoothScroll`, `Cursor`, `SplitText`, `Parallax`, `HScroll`, `Counter`, `Magnetic` |
| `src/components/sections/` | home-page sections |
| `src/hooks/` | data fetching, shop filters, cart/auth, scroll & motion hooks (all honour `prefers-reduced-motion`) |
| `src/store/` | Redux Toolkit slices (cart, wishlist, ui) |
| `src/api/` | typed API client |
| `src/App.tsx` | lazy-loaded routes in a single route table |

## Conventions
- Layout and spacing use Bootstrap utilities; anything else is one `vf-` class in `common.css`.
- New UI uses the components in `components/common`; the admin panel and a few legacy pages still use styled-components (see the root roadmap).
- Motion must degrade gracefully: wrap new effects with `useReducedMotion`.
