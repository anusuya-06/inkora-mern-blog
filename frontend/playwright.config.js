import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests run against an isolated stack:
 *   - Express API on 127.0.0.1:5055 using MongoDB database "inkora_e2e"
 *   - Production frontend build served by `vite preview` on 127.0.0.1:4174,
 *     which proxies /api and /images to the API (same origin as production).
 *
 * The global setup resets and seeds "inkora_e2e" before the servers start, and
 * global teardown wipes it again afterwards. Run `npm run build` first (the
 * root `npm run test:e2e` script does this for you).
 */
const API_PORT = 5055;
const WEB_PORT = 4174;
const BASE_URL = `http://127.0.0.1:${WEB_PORT}`;
const API_URL = `http://127.0.0.1:${API_PORT}`;
const E2E_JWT_SECRET = 'inkora-e2e-only-jwt-secret-please-never-use-in-production-9f2c';

// Uses the locally installed Google Chrome by default (no 150 MB browser
// download needed). Set PW_CHANNEL=bundled to use Playwright's own Chromium
// after running `npx playwright install chromium`.
const channel = process.env.PW_CHANNEL || 'chrome';
const browserUse = channel === 'bundled' ? {} : { channel };

export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.spec\.js/,
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  globalSetup: './e2e/global-setup.js',
  globalTeardown: './e2e/global-teardown.js',
  use: {
    baseURL: BASE_URL,
    headless: true,
    viewport: { width: 1440, height: 900 },
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...browserUse,
  },
  webServer: [
    {
      command: 'node index.js',
      cwd: '../backend',
      url: `${API_URL}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        NODE_ENV: 'development',
        PORT: String(API_PORT),
        MONGO_URL: 'mongodb://127.0.0.1:27017/inkora_e2e',
        JWT_SECRET: E2E_JWT_SECRET,
        CLIENT_URL: BASE_URL,
        COOKIE_SECURE: 'false',
        COOKIE_SAME_SITE: 'lax',
        TRUST_PROXY: 'false',
        SERVE_FRONTEND: 'false',
        AUTH_RATE_LIMIT: '10000',
        AUTH_RATE_WINDOW_MINUTES: '15',
        GLOBAL_RATE_LIMIT: '100000',
        GLOBAL_RATE_WINDOW_MINUTES: '15',
      },
    },
    {
      command: `npx vite preview --host 127.0.0.1 --port ${WEB_PORT} --strictPort`,
      cwd: '.',
      url: BASE_URL,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        VITE_API_PROXY_TARGET: API_URL,
      },
    },
  ],
});
