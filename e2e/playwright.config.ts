import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the REAL stack:
 *   • API  : `npm run demo` in /backend  (real Express app on an in-memory, pre-seeded Firestore)
 *   • Web  : the production CRA build served statically (so the service worker / PWA is real too)
 * Build the frontend first:  cd frontend && npm run build
 */
const WEB = process.env.WEB_URL || 'http://localhost:3000';
const API = process.env.API_URL || 'http://localhost:4000';

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,         // tests share one in-memory database; keep the order deterministic
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: { baseURL: WEB, trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'off', serviceWorkers: 'allow' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run demo',
      cwd: '../backend',
      url: `${API}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: { PORT: '4000', CLIENT_URL: WEB, RATE_LIMIT_MAX: '100000', AUTH_RATE_LIMIT_MAX: '1000', ORDER_RATE_LIMIT_MAX: '1000' },
    },
    {
      command: 'npx --yes serve -s ../frontend/build -l 3000',
      url: WEB,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
