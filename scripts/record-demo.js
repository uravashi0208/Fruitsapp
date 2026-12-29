/**
 * Records the ~60 s README demo against a running stack (API :4000, web :3000):
 *   cd backend && npm run demo        # terminal 1
 *   cd frontend && npm run build && npx serve -s build -l 3000   # terminal 2 (REACT_APP_API_URL=http://localhost:4000)
 *   node scripts/record-demo.js       # → docs/media/demo.webm
 * Needs Playwright + Chromium (not a project dependency).
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const WEB = process.env.WEB || 'http://localhost:3000';
const OUT = path.join(__dirname, '../docs/media');
const TMP = process.env.REC_TMP || path.join(require('os').tmpdir(), 'vf-rec');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(TMP, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: TMP, size: { width: 1280, height: 720 } } });
  const p = await ctx.newPage();
  const scroll = async (dy, ms) => { const steps = Math.max(1, Math.round(ms / 40)); for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, dy / steps); await sleep(ms / steps); } };
  const type = async (loc, text) => { await loc.click(); await loc.pressSequentially(text, { delay: 55 }); };

  // 1 · Home
  await p.goto(WEB, { waitUntil: 'load' }); await sleep(3500);
  await scroll(1500, 5500); await sleep(500);
  // 2 · Shop
  await scroll(-4000, 1200);   // the header hides while scrolling down — scroll up to reveal it
  await p.getByRole('link', { name: /^shop$/i }).first().click(); await sleep(2000);
  await scroll(700, 3500); await sleep(500);
  // 3 · Product
  await p.locator('.vf-pcard a').first().click(); await sleep(2500);
  await scroll(300, 1200); await sleep(600);
  await p.getByRole('button', { name: /increase/i }).click(); await sleep(700);
  await p.getByRole('button', { name: /add to cart/i }).click(); await sleep(1800);
  await scroll(1100, 3500); await sleep(500);
  // 4 · Cart + coupon
  await scroll(-4000, 1200);
  await p.locator('a.vf-cart-btn').click(); await sleep(2200);
  await type(p.getByPlaceholder(/coupon code/i), 'WELCOME10'); await p.getByRole('button', { name: /^apply$/i }).click(); await sleep(2500);
  // 5 · Sign in at checkout
  await p.getByRole('link', { name: /proceed to checkout/i }).click(); await sleep(2000);
  await type(p.getByPlaceholder('you@example.com'), 'demo@vegefoods.dev');
  await type(p.getByPlaceholder('Your password'), 'demo1234'); await sleep(400);
  await p.keyboard.press('Enter'); await sleep(2500);   // submit the modal form
  // 6 · Checkout
  await type(p.getByLabel(/first name/i), 'Asha'); await type(p.getByLabel(/last name/i), 'Patel');
  await type(p.getByLabel(/e-mail/i), 'asha@example.com'); await type(p.getByLabel(/^address/i), 'ul. Zielona 12'); await type(p.getByLabel(/^city/i), 'Warsaw');
  await scroll(500, 1500); await p.getByLabel(/cash on delivery/i).check(); await sleep(1500);
  await p.getByRole('button', { name: /place order/i }).click(); await sleep(4000);
  // 7 · Admin
  await p.goto(`${WEB}/admin/login`, { waitUntil: 'load' }); await sleep(1500);
  await type(p.locator('input[type=email]'), 'admin@vegefoods.dev'); await type(p.locator('input[type=password]'), 'admin1234');
  await p.getByRole('button', { name: /sign in/i }).click(); await sleep(4000);
  await scroll(600, 3000); await sleep(1000);
  await p.getByRole('link', { name: /orders/i }).first().click(); await sleep(4500);

  const video = p.video(); await ctx.close(); await browser.close();
  fs.copyFileSync(await video.path(), path.join(OUT, 'demo.webm'));
  console.log('saved docs/media/demo.webm');
})().catch((e) => { console.error(e); process.exit(1); });
