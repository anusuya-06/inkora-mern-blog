import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, request } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const BACKEND_DIR = path.resolve(__dirname, '..', '..', 'backend');
export const UPLOADS_DIR = path.join(BACKEND_DIR, 'images', 'uploads');
export const E2E_MONGO_URL = 'mongodb://127.0.0.1:27017/inkora_e2e';
export const API_URL = 'http://127.0.0.1:5055';
export const WEB_URL = 'http://127.0.0.1:4174';
export const E2E_JWT_SECRET = 'inkora-e2e-only-jwt-secret-please-never-use-in-production-9f2c';
export const DEMO_PASSWORD = 'InkoraDemo#2026';
export const DEMO_ACCOUNTS = {
  maya: { email: 'maya@inkora.demo', username: 'maya_iyer' },
  arjun: { email: 'arjun@inkora.demo', username: 'arjun_mehta' },
  lena: { email: 'lena@inkora.demo', username: 'lena_fischer' },
  kofi: { email: 'kofi@inkora.demo', username: 'kofi_mensah' },
};

// Valid 1x1 transparent PNG, a real decodable 1x1 JPEG and a minimal RIFF/WEBP
// container. The backend verifies real file signatures and the browser decodes
// the PNG/JPEG previews, so these must be genuine image files.
export const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
  'base64',
);
export const JPEG_SAMPLE = Buffer.from(
  '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
  'base64',
);
export const WEBP_SAMPLE = Buffer.concat([
  Buffer.from('RIFF', 'ascii'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP', 'ascii'),
  Buffer.from('VP8 ', 'ascii'),
  Buffer.alloc(32, 0),
]);

export const imageFiles = {
  png: { name: 'cover.png', mimeType: 'image/png', buffer: PNG_1X1 },
  jpg: { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: JPEG_SAMPLE },
  webp: { name: 'art.webp', mimeType: 'image/webp', buffer: WEBP_SAMPLE },
};

// ---------------------------------------------------------------------------
// Database / uploads maintenance (runs backend scripts in a child process)
// ---------------------------------------------------------------------------
function runBackendScript(args, env = {}) {
  return execFileSync(process.execPath, args, {
    cwd: BACKEND_DIR,
    env: {
      ...process.env,
      NODE_ENV: 'development',
      JWT_SECRET: E2E_JWT_SECRET,
      MONGO_URL: E2E_MONGO_URL,
      ...env,
    },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

export function resetE2eDatabase() {
  runBackendScript(['scripts/reset-db.js', E2E_MONGO_URL]);
}

export function seedE2eDatabase() {
  runBackendScript(['scripts/seed.js']);
}

export function resetAndSeedE2e() {
  resetE2eDatabase();
  seedE2eDatabase();
}

export function clearUploads() {
  if (!fs.existsSync(UPLOADS_DIR)) return;
  for (const name of fs.readdirSync(UPLOADS_DIR)) {
    if (name === '.gitkeep') continue;
    fs.rmSync(path.join(UPLOADS_DIR, name), { force: true, recursive: true });
  }
}

export function listUploads() {
  if (!fs.existsSync(UPLOADS_DIR)) return [];
  return fs.readdirSync(UPLOADS_DIR).filter((name) => name !== '.gitkeep').sort();
}

/** Waits until a predicate over the uploads folder becomes true (or times out). */
export async function waitForUploads(predicate, { timeout = 5000 } = {}) {
  const started = Date.now();
  for (;;) {
    const files = listUploads();
    if (predicate(files)) return files;
    if (Date.now() - started > timeout) return files;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

// ---------------------------------------------------------------------------
// API session helper: cookie jar + CSRF token handling for test data setup
// ---------------------------------------------------------------------------
export async function apiSession() {
  const context = await request.newContext({ baseURL: API_URL });
  let csrfToken = null;

  async function csrf(force = false) {
    if (csrfToken && !force) return csrfToken;
    const response = await context.get('/api/auth/csrf');
    if (!response.ok()) throw new Error(`Could not fetch a CSRF token (${response.status()}).`);
    csrfToken = (await response.json()).csrfToken;
    return csrfToken;
  }

  async function call(method, url, data) {
    const send = async () => {
      const headers = {};
      if (method !== 'GET') headers['X-CSRF-Token'] = await csrf();
      return context.fetch(url, {
        method,
        headers,
        ...(data !== undefined ? { data } : {}),
      });
    };

    let response = await send();
    if (method !== 'GET' && response.status() === 403) {
      const body = await response.json().catch(() => ({}));
      if (/security token/i.test(body.message || '')) {
        await csrf(true);
        response = await send();
      }
    }
    const json = await response.json().catch(() => null);
    return { status: response.status(), ok: response.ok(), data: json };
  }

  /** Uploads an image (field name "image") and returns the API response. */
  async function uploadImage(file) {
    const send = async () => {
      const token = await csrf();
      return context.post('/api/upload', {
        headers: { 'X-CSRF-Token': token },
        multipart: {
          image: { name: file.name, mimeType: file.mimeType, buffer: file.buffer },
        },
      });
    };
    let response = await send();
    if (response.status() === 403) {
      const body = await response.json().catch(() => ({}));
      if (/security token/i.test(body.message || '')) {
        await csrf(true);
        response = await send();
      }
    }
    const json = await response.json().catch(() => null);
    return { status: response.status(), ok: response.ok(), data: json };
  }

  return {
    context,
    csrf,
    uploadImage,
    get: (url) => call('GET', url),
    post: (url, data) => call('POST', url, data),
    put: (url, data) => call('PUT', url, data),
    delete: (url, data) => call('DELETE', url, data),
    dispose: () => context.dispose(),
  };
}

export function uniqueUser(prefix = 'reader') {
  const tag = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return {
    username: `${prefix}_${tag}`.slice(0, 30),
    email: `${prefix}_${tag}@example.test`,
    password: `Inkora#${tag}Aa`,
  };
}

/** Registers a fresh account through the API and returns its authenticated session. */
export async function createAccountApi(prefix = 'reader') {
  const creds = uniqueUser(prefix);
  const session = await apiSession();
  const response = await session.post('/api/auth/register', creds);
  if (response.status !== 201) {
    throw new Error(`Could not register test account: ${response.status} ${JSON.stringify(response.data)}`);
  }
  return { creds, profile: response.data.user, session };
}

export function sampleStory(overrides = {}) {
  return {
    title: 'Notes on building calmer software',
    desc: [
      'Calm software does not ask for attention it has not earned.',
      '',
      '## Start with the default',
      'A good default does the right thing before anyone opens a settings page.',
      '',
      '> Every notification is a promise to interrupt someone.',
      '',
      '- Make the quiet option the easy one',
      '- Explain what will happen before it happens',
    ].join('\n'),
    categories: ['Design', 'Technology'],
    ...overrides,
  };
}

/** Creates a story for an authenticated API session. */
export async function createPostApi(session, overrides = {}) {
  const payload = sampleStory(overrides);
  const response = await session.post('/api/posts/create', payload);
  if (response.status !== 201) {
    throw new Error(`Could not create test story: ${response.status} ${JSON.stringify(response.data)}`);
  }
  return response.data.post;
}

/** Uploads an image for an authenticated API session and returns the public path. */
export async function uploadImageApi(session, file = imageFiles.png) {
  const response = await session.uploadImage(file);
  if (response.status !== 201) {
    throw new Error(`Could not upload image: ${response.status} ${JSON.stringify(response.data)}`);
  }
  return response.data.image.url;
}

// ---------------------------------------------------------------------------
// Browser helpers
// ---------------------------------------------------------------------------
export function accountMenuButton(page) {
  return page.getByRole('button', { name: /^Account menu for/ });
}

export async function expectLoggedIn(page, username) {
  const button = username
    ? page.getByRole('button', { name: `Account menu for ${username}` })
    : accountMenuButton(page);
  await expect(button).toBeVisible();
}

export async function loginViaUi(page, { email, password }) {
  await page.goto('/login');
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(accountMenuButton(page)).toBeVisible();
}

export async function registerViaUi(page, user) {
  await page.goto('/register');
  await page.locator('#register-username').fill(user.username);
  await page.locator('#register-email').fill(user.email);
  await page.locator('#register-password').fill(user.password);
  await page.locator('#register-confirm').fill(user.password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(accountMenuButton(page)).toBeVisible();
}

/** Logs out through the desktop avatar dropdown menu. */
export async function logoutViaMenu(page) {
  await accountMenuButton(page).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  // Scoped to the navbar because article pages also show a "Log in" prompt in the comments section.
  await expect(page.locator('header').getByRole('link', { name: 'Log in', exact: true })).toBeVisible();
}

export async function openAccountMenu(page) {
  await accountMenuButton(page).click();
  await expect(page.getByRole('menu', { name: 'Account' })).toBeVisible();
}

export async function gotoFirstArticle(page) {
  await page.goto('/');
  const featured = page.getByTestId('featured-story');
  await expect(featured).toBeVisible();
  await featured.getByRole('link', { name: /Read the story/ }).click();
  await expect(page).toHaveURL(/\/posts\/[a-f0-9]{24}$/);
  await expect(page.locator('h1')).toBeVisible();
}
