# Accessibility & performance report

Measured on **2026-12-23** against the production build (`npm run build`) served locally with the demo data.
Tools: **Lighthouse 13.9.0** (mobile = default throttling, desktop = `--preset=desktop`) and **axe-core 4.14.1** via `@axe-core/playwright`
(rule tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `best-practice`).

## Lighthouse

| Page | Device | Performance | Accessibility | Best practices | SEO | LCP | CLS |
|---|---|:-:|:-:|:-:|:-:|--:|--:|
| Home | mobile | 87 | **100** | 96 | **100** | 3.6 s | 0 |
| Home | desktop | 99 | **100** | 96 | **100** | 0.8 s | 0 |
| Shop | mobile | 97 | 97 | 96 | **100** | 1.8 s | 0 |
| Shop | desktop | **100** | 97 | 96 | **100** | 0.5 s | 0 |
| Product | mobile | 91 | 96 | 96 | **100** | 3.3 s | 0 |
| Product | desktop | **100** | 96 | 96 | **100** | 0.8 s | 0 |
| Cart | mobile | 98 | 94 | 96 | **100** | 1.8 s | 0 |
| Cart | desktop | **100** | 94 | 96 | **100** | 0.5 s | 0 |

Raw data: [`lighthouse-summary.json`](lighthouse-summary.json).

## axe-core (8 pages: Home, Shop, Product, Cart, Checkout, Contact, FAQ, Blog)

| | Rules violated | Elements affected |
|---|--:|--:|
| First scan | 39 | 90 |
| After fixes | **4** | 25 |

Home, Checkout, Contact and FAQ now report **0 violations**. Fixed along the way: nested `<main>` landmarks, invalid ARIA
(`aria-label` on `<p>`/`<span>`, `role="status"` on `<aside>`), skipped heading levels, `<dl>` structure, accessible names that didn't
contain the visible label and low-contrast text. Beyond what axe checks, the new Checkout uses real, keyboard-focusable radio inputs for the payment methods with inline, `aria-invalid` form errors, and the review star picker is a proper radiogroup.

### Known, open
The 4 remaining items are the **same** `color-contrast` finding on Shop, Product, Cart and Blog: the transparent navbar is drawn over the
hero *photo* (white logo/links on a dark scrim — clearly legible by eye). axe and Lighthouse can't resolve a CSS background image, fall back to the page's
cream background and report 1.2:1. I treated it as a false positive after checking the rendered pixels by eye, but a
solid or blurred navbar background would remove it for good — that is a design call, not a bug.

## Notes on the numbers
- Measured in a sandbox with no access to Google Fonts, Stripe.js or PayPal, so "console errors" and font loading are not representative. Re-run on your own machine for production numbers.
- Mobile LCP on Home/Product (~3.5 s) is dominated by the hero/product image (unoptimised JPEGs). Serving WebP/AVIF with `srcset` would be the next win.

## Reproduce
```bash
cd backend && npm run demo                                   # API on :4000 with seed data
cd frontend && REACT_APP_API_URL=http://localhost:4000 npm run build && npx serve -s build -l 3000
npx lighthouse http://localhost:3000/shop --preset=desktop --view
# axe: @axe-core/playwright → new AxeBuilder({ page }).withTags([...]).analyze()
```
