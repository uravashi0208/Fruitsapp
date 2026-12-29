/**
 * Generates the placeholder artwork used by the demo seed (emoji on a soft gradient → JPG).
 * Usage: node scripts/generate-demo-images.js      (needs Playwright + Chromium)
 * Replace the files in frontend/public/images with real photos any time — names are what matter.
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const out = path.join(__dirname, '../frontend/public/images');
fs.mkdirSync(path.join(out, 'demo'), { recursive: true });

const products = {
  'red-apple': ['🍎', '#fde2e0', '#f7a8a0'], banana: ['🍌', '#fff6c8', '#f7dc6f'], strawberry: ['🍓', '#ffe0e8', '#f28ba8'],
  orange: ['🍊', '#ffe9cc', '#f5b25c'], mango: ['🥭', '#fff0c2', '#f5c04a'], watermelon: ['🍉', '#ffe0e0', '#8fd18f'],
  carrot: ['🥕', '#ffe8d2', '#f4a259'], broccoli: ['🥦', '#e3f4d8', '#8cc66b'], tomato: ['🍅', '#ffe0dc', '#ee7b6e'],
  'bell-pepper': ['🫑', '#e6f5d6', '#9ccc65'], spinach: ['🥬', '#e0f2dc', '#6dbb73'], corn: ['🌽', '#fff7cf', '#f2d45c'],
  'orange-juice': ['🧃', '#fff0d6', '#f6b45f'], 'green-juice': ['🥤', '#e4f5dc', '#8ccf7e'],
  raisins: ['🍇', '#efe3f7', '#b48bd6'], 'dried-mango': ['🥭', '#fdf0d0', '#e8b765'],
};
const scenes = { // names the storefront already references
  'category-1': ['🥬', '#e3f4d8', '#8cc66b'], 'category-2': ['🍎', '#fde2e0', '#f7a8a0'],
  'category-3': ['🧃', '#fff0d6', '#f6b45f'], 'category-4': ['🍇', '#efe3f7', '#b48bd6'],
  image_1: ['🥕', '#ffe8d2', '#f4a259'], image_2: ['🍅', '#ffe0dc', '#ee7b6e'], image_3: ['🥦', '#e3f4d8', '#8cc66b'], image_6: ['🍓', '#ffe0e8', '#f28ba8'],
  about: ['🧑‍🌾', '#e6f2d5', '#9ccc65'], person_1: ['🧑', '#e8eefc', '#9bb3ee'], bg_1: ['🌿', '#e3f4d8', '#7fbf6a'],
};
const page = (emoji, a, b, w, h) => `<body style="margin:0;width:${w}px;height:${h}px;display:grid;place-items:center;background:radial-gradient(circle at 30% 25%,${a} 0%,${b} 120%);font-family:'Noto Color Emoji',sans-serif">
<div style="font-size:${Math.min(w, h) * 0.5}px;filter:drop-shadow(0 ${h * 0.03}px ${h * 0.04}px rgba(0,0,0,.18))">${emoji}</div></body>`;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const shot = async (file, [e, a, b], w, h) => {
    const p = await ctx.newPage(); await p.setViewportSize({ width: w, height: h });
    await p.setContent(page(e, a, b, w, h)); await p.screenshot({ path: file, type: 'jpeg', quality: 82 }); await p.close();
  };
  for (const [k, v] of Object.entries(products)) await shot(path.join(out, 'demo', `${k}.jpg`), v, 800, 800);
  for (const [k, v] of Object.entries(scenes)) await shot(path.join(out, `${k}.jpg`), v, /^(bg_1|about|image_)/.test(k) ? 1600 : 800, /^(bg_1|about|image_)/.test(k) ? 900 : 800);
  // hero slider slides
  for (const [i, v] of [['🥗', '#e3f4d8', '#7fbf6a'], ['🍊', '#ffe9cc', '#f5b25c'], ['🧺', '#fff6c8', '#f0cf6a']].entries()) await shot(path.join(out, 'demo', `slide-${i + 1}.jpg`), v, 1600, 900);
  await browser.close();
  console.log('done');
})();
