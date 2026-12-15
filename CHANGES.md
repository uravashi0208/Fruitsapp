# Refactor notes — Vegefoods (fe + be)

## 1. Design direction — "Night Market" (v6)
Cinematic, dark-first, with **one** electric accent. Defined once in `fe/src/styles/theme.css`.

| Role | Hex | Used for |
|---|---|---|
| Night / Pine | `#0b1d15` / `#11291e` | page stage, surfaces |
| Cream / Paper | `#f1ede0` / `#faf8f1` | product cards, reading pages |
| **Lime** | `#c8f25a` | the only accent: CTAs, highlights, motion |
| Brick red | `#c4503f` | errors only |

Typography: **Bricolage Grotesque** (display) + **Instrument Serif** italic (accent words) + Inter (body).
Wrap any area in `.vf-dark` to put it on the night stage; everything else is a cream reading surface.

### Light / dark rhythm (v7) — about 50 / 50
Three colours only: **Ink** (neutral charcoal `#0c1612`, no longer "all green"), **Cream** (`#f1ede0` / `#faf8f1`) and **Lime** (`#c8f25a`, also as a solid band and a lime→cream gradient).
Home: hero *dark* → marquee *lime* → intro *cream* → categories *dark* → featured *paper* → deal *dark photo* → process *cream* → quotes *dark* → newsletter *lime gradient* → footer *dark*.
Shop / Journal: dark hero + dark filter pill, products and stories on cream. Blog post: dark hero, cream reading column.
Use `.vf-dark` on a section for the night stage; leave it off for light. `.vf-band-lime`, `.vf-bg-lime` give the lime surfaces.

### Motion system (all custom, only dependency added: `lenis`)
`SmoothScroll` (inertial scroll) · `Cursor` (dot + ring with `data-cursor="Label"` bubbles) · `SplitText` (masked word-by-word headline reveal) · `ScrollStatement` (words light up with scroll) · `HScroll` (pinned horizontal gallery) · `Parallax` · `Counter` · `Magnetic` buttons · product-card spotlight + 3D tilt (`useSpotlight`) · cursor-trailing image preview (`useFloatPreview`) · `Marquee` · route transitions · `<Fx grain vignette glow tint/>` cinematic overlays.

### Accessibility & performance (worth mentioning in interviews)
* `prefers-reduced-motion` switches off smooth-scroll, cursor, parallax, split/clip reveals and the pinned scroller (see `useReducedMotion` + CSS media query).
* Custom cursor only on `pointer: fine` devices; real focus ring (`:focus-visible`) in lime; headline splits keep the full text in `aria-label`.
* Pinned horizontal scroller degrades to a native swipe carousel under 992px.
* Routes are lazy-loaded; images lazy-loaded; no animation library, only rAF + IntersectionObserver.

### Pages redesigned in v6
Home (hero → marquee → scroll-lit statement + counters → pinned categories → featured → deal → process → quotes → newsletter → footer), **Shop** (sticky filter bar with live counts, Gallery view with mixed card sizes, Index view with hover-reveal list), **Journal** (featured story + staggered editorial grid + category chips), **Blog post** (reading-progress bar, parallax cover, drop cap, read-next), Navbar (glass pill, hide-on-scroll, full-screen mobile menu), Footer (giant outlined wordmark).

## 2. CSS rule: write once, reuse by class name
* Layout / spacing / flex / text → **Bootstrap utilities** (`d-flex justify-content-between gap-3 mb-4 text-center rounded-pill`…).
* Bootstrap components (`btn`, `card`, `form-control`, `modal`, `dropdown-menu`, `badge`, `table`) are re-skinned **once** in `styles/common.css`, so plain `className="btn btn-primary"` is already on-brand.
* Only what Bootstrap lacks lives in `common.css`, prefixed `vf-`:

| Class | Purpose |
|---|---|
| `vf-section` / `vf-section-sm` | vertical rhythm |
| `vf-bg-cine` `vf-bg-brand` `vf-bg-soft` `vf-bg-surface` | backgrounds |
| `vf-text-gradient` `vf-eyebrow` `vf-title` `vf-display` | typography |
| `vf-cover` + `style={{'--vf-img': 'url(..)'}}` | any background photo |
| `vf-scrim` `vf-glass` `vf-tone` + `<Fx grain vignette glow tint/>` | cinematic overlays |
| `vf-zoom` `vf-lift` `vf-reveal` `vf-rise` `vf-kenburns` | motion |
| `vf-icon-box` (`sm/lg`, `brand/amber`) | round icon holders |
| `vf-hover-parent` + `vf-hover-show/hide` | hover reveal (product actions) |
| `vf-skeleton` `vf-spinner` `vf-toast` `vf-dot` `vf-ribbon` | small UI |

## 3. Reusable components — `fe/src/components/common`
`Button` `Section` `SectionHeader` `Reveal` `Fx` `Marquee` `IconBox` `Rating` `Price` `Skeleton/PageLoader` `Input/Select/TextArea` `Modal` `EmptyState` `QuantityStepper` `PageHero` `StatCard` `Pagination`
Import from one place: `import { Button, Section, Reveal } from '../components/common'`.

Feature components: `components/sections/*` (Hero, Features, Categories, Products, Deal, Testimonials, Partners, Newsletter, ProductCard, Toast), `components/cart/*` (CartRow, CouponBox), `components/layout/*` (Navbar, Footer, AppShell).
Logic moved out of pages into hooks: `useShopFilters`, `useSiteSettings`; helper `utils/image.ts`.

## 4. Status — be honest about scope
**Fully converted to Bootstrap + common classes:** App routing (one route table), Navbar, Footer, Home page + all sections (the placeholder Microsoft/Google/Adobe partner strip was removed), ProductCard, Toast, PageHero, Newsletter, Shop, Cart, Wishlist, About, Blog list, Contact (+ reusable `Pagination`).

**Re-coloured but still styled-components** (work unchanged, new palette applied automatically via remapped tokens): Checkout, Product detail, Account, My orders, Tracking, Blog detail, FAQ, Terms/Privacy/Shipping/Returns, and the whole admin panel (~25k lines).
Migration recipe per page: replace `styled.div` wrappers with Bootstrap classes → swap local buttons/inputs/modals for `components/common` → delete the styled block. Old import paths (`components/ui/*`) are kept as one-line re-exports so nothing breaks while you migrate.

## 5. Backend fixes
* **Bug:** `DELETE /bulk` was shadowed by `DELETE /:id` in sliders, categories, coupons, faqs, blogs, users → bulk delete never worked. Now one shared `utils/bulkRoutes.js`, registered before `/:id` (also validates ids, chunks batches > 450).
* `resolveSortOrder` was copy-pasted in 3 services → `utils/sortOrder.js`.
* CORS origins moved from hard-coded (incl. a LAN IP) to `CORS_ORIGINS` env; added `.env.example`.

## 6. Things to look at next (not changed)
* `fe/src/components/layout/Navbar` previously linked to `/orders`; route is `/my-orders` (fixed).
* `be/vercel.json` is a create-react-app config; the API (cron + `app.listen`) fits Render, not Vercel serverless.
* `be/public/` contains CRA leftovers (index.html, manifest…).
* `fe/.env` was in the archive: the Stripe/PayPal keys are public test keys, but keep real `.env` files out of git (use `.env.example`).
* `PATCH /sliders/:id/status`-style single-status routes and the other per-service CRUD could also be generated from one factory.

## 7. Install notes
`fe/package.json` pins `styled-components 6.3.11`, `@types/react 18.3.28`, `@types/react-dom 18.3.7`, `react-apexcharts 1.5.0` (the versions the original lockfile used / compatible with apexcharts 3), and `fe/.npmrc` sets `legacy-peer-deps=true`. Run `npm i` in a clean folder (no old `node_modules`/lockfile).
Backend: `FIREBASE_PRIVATE_KEY` must be ONE line in double quotes with literal `\n`.

## v9 — bug-fix pass (based on the uploaded fe_1.tar; your edits were kept)
Kept as you had them: footer watermark commented out, lime marquee removed from Home, 7 featured products, 10 per shop page, tighter `.vf-section` padding, shorter category cards.
Fixed (each one measured in a real browser before/after):
* Testimonials were clipped (stage 352px, quote needed 517px) → stage now sizes to the tallest quote (CSS grid stacking).
* Shop Index-view photo stuck at the top → `.vf-page` kept a `transform` after its intro animation, which made every `position:fixed` child follow the page instead of the viewport. Now `animation-fill-mode: backwards`. (Also protects modals.)
* Pinned category scroller: removing `height` made the last card unreachable (max 57% visible). Rewritten: the pin lasts exactly as long as the cards need (no empty screens), last card 100% reachable.
* Shop filter bar: opaque, and slides up when the navbar hides.
* Mobile: Bootstrap `g-5` gutters caused a 12px sideways scroll on Home/About/Contact/Account; `/my-orders` "Look Up" button was clipped off-screen.
* `SplitText` no longer crashes if a title is missing.

## v10 — documentation & security pass
* Added root `README.md` (recruiter-oriented), `LICENSE`, `.gitignore`, `docs/screenshots/`, `.github/workflows/ci.yml`, and short `fe/` + `be/` READMEs.
* **Security fix:** `POST /api/admin/auth/register` was public and accepted `role: "admin"`. It is now guarded (first-admin bootstrap or authenticated admin) — `be/middleware/adminRegisterGuard.js` + 6 tests (`npm test`). Public "Sign up" link removed from the admin login page.
* **Bug fix:** Stripe webhook hung because `express.json()` consumed the body before the raw-body collector; `express.raw()` now precedes it in `app.js` (reproduced and verified with a minimal Express app).
