import { test, expect, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const API = process.env.API_URL || 'http://localhost:4000';

const gotoShop = async (page: Page) => {
  await page.goto('/shop');
  await expect(page.locator('.vf-pcard').first()).toBeVisible();
};

test.describe('storefront', () => {
  test('home page renders and the shop lists products from the API', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Vegefoods/);
    await gotoShop(page);
    expect(await page.locator('.vf-pcard').count()).toBeGreaterThan(3);
  });

  test('search + filters are reflected in the URL and survive a reload', async ({ page }) => {
    await gotoShop(page);
    const all = await page.locator('.vf-pcard').count();
    await page.getByLabel('Search products').fill('apple');
    await expect(page).toHaveURL(/q=apple/);
    await expect.poll(() => page.locator('.vf-pcard').count()).toBeLessThan(all);
    await page.reload();
    await expect(page.getByLabel('Search products')).toHaveValue('apple');
    await expect(page.locator('.vf-pcard').first()).toBeVisible();
  });

  test('cart survives a page refresh (localStorage)', async ({ page }) => {
    await gotoShop(page);
    await page.locator('.vf-pcard a').first().click();
    await page.getByRole('button', { name: /add to cart/i }).click();
    await expect(page.locator('a.vf-cart-btn span')).toHaveText('1');
    await page.reload();
    await expect(page.locator('a.vf-cart-btn span')).toHaveText('1');
    await page.goto('/cart');
    await expect(page.getByRole('heading', { name: 'Order Summary' })).toBeVisible();
  });

  test('language switcher translates the UI and remembers the choice', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Language').first().selectOption('pl');
    await expect(page.getByRole('link', { name: 'Sklep' }).first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await page.reload();
    await expect(page.getByRole('link', { name: 'Sklep' }).first()).toBeVisible();
    await page.getByLabel('Język').first().selectOption('gu');
    await expect(page.getByRole('link', { name: 'દુકાન' }).first()).toBeVisible();
  });

  test('guest → login → checkout (cash on delivery) → confirmation', async ({ page }) => {
    await gotoShop(page);
    await page.locator('.vf-pcard a').first().click();
    await page.getByRole('button', { name: /add to cart/i }).click();
    await page.goto('/cart');
    await page.getByRole('link', { name: /proceed to checkout/i }).click();
    await page.getByPlaceholder('you@example.com').fill('demo@vegefoods.dev');
    await page.getByPlaceholder('Your password').fill('demo1234');
    await page.keyboard.press('Enter');
    await page.getByLabel(/first name/i).fill('Asha');
    await page.getByLabel(/last name/i).fill('Patel');
    await page.getByLabel(/e-mail/i).fill('asha@example.com');
    await page.getByLabel(/^address/i).fill('ul. Zielona 12');
    await page.getByLabel(/^city/i).fill('Warsaw');
    await page.getByLabel(/cash on delivery/i).check();
    await page.getByRole('button', { name: /place order/i }).click();
    await expect(page.getByRole('heading', { name: /thank you, asha/i })).toBeVisible();
    // the cart is emptied and stays empty after a refresh
    await expect(page.locator('a.vf-cart-btn span')).toHaveText('0');
    await page.reload();
    await expect(page.locator('a.vf-cart-btn span')).toHaveText('0');
  });
});

test.describe('API guarantees (through the real HTTP stack)', () => {
  test('a tampered price in the request is ignored', async ({ request }) => {
    const products = (await (await request.get(`${API}/api/products?limit=1`)).json()).data;
    const p = products[0];
    const res = await request.post(`${API}/api/orders`, {
      data: {
        items: [{ productId: p.id, name: 'FREE', price: 0.01, quantity: 1 }],
        billing: { firstName: 'T', lastName: 'T', email: 't@t.co', address: 'x', city: 'y' },
        payment: { method: 'cod' },
      },
    });
    expect(res.status()).toBe(201);
    const o = (await res.json()).data;
    expect(o.items[0].price).toBe(p.price);
    expect(o.items[0].name).toBe(p.name);
  });

  test('asking for more than the stock is a 409', async ({ request }) => {
    const p = (await (await request.get(`${API}/api/products?limit=1`)).json()).data[0];
    const res = await request.post(`${API}/api/orders`, {
      data: { items: [{ productId: p.id, quantity: 100000 }], billing: { firstName: 'T', lastName: 'T', email: 't@t.co', address: 'x', city: 'y' }, payment: { method: 'cod' } },
    });
    expect(res.status()).toBe(409);
  });

  test('Swagger UI, OpenAPI JSON and health metrics are served', async ({ request, page }) => {
    const spec = await (await request.get(`${API}/api/docs.json`)).json();
    expect(spec.openapi).toMatch(/^3\./);
    expect(Object.keys(spec.paths).length).toBeGreaterThan(100);
    const health = await (await request.get(`${API}/health`)).json();
    expect(health.status).toBe('ok');
    expect(health.requests.total).toBeGreaterThan(0);
    await page.goto(`${API}/api/docs`);
    await expect(page.locator('.swagger-ui').first()).toBeVisible();
  });
});

test.describe('PWA', () => {
  test('manifest is valid and the service worker takes control', async ({ page, request }) => {
    const manifest = await (await request.get('/manifest.json')).json();
    expect(manifest.name).toMatch(/Vegefoods/);
    expect(manifest.display).toBe('standalone');
    await page.goto('/');
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    expect(scope).toMatch(/\/$/);
  });

  test('a visited page still opens offline', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();                       // now controlled by the SW
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.goto('/about');
    await expect(page.locator('#root')).not.toBeEmpty();
    await expect(page.locator('main')).toBeVisible();
    await context.setOffline(false);
  });
});

test.describe('admin', () => {
  test('dashboard shows sales per day and the orders page exports CSV', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('input[type=email]').fill('admin@vegefoods.dev');
    await page.locator('input[type=password]').fill('admin1234');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText('Sales per day')).toBeVisible();
    await page.goto('/admin/orders');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /download all \(csv\)/i }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^orders-\d{4}-\d{2}-\d{2}\.csv$/);
  });
});

test.describe('accessibility', () => {
  for (const path of ['/', '/shop', '/cart']) {
    test(`no critical axe violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      const critical = violations.filter((v) => v.impact === 'critical');
      expect(critical.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
});
