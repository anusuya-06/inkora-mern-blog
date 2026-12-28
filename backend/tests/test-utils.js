'use strict';

/**
 * Shared helpers for the backend test suite.
 * Must be required BEFORE any app module so the environment points at the
 * isolated *_test database and never at the development database.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const testMongoUrl = process.env.TEST_MONGO_URL || '';
if (!testMongoUrl) {
  throw new Error('TEST_MONGO_URL is missing. Add it to backend/.env (for example mongodb://127.0.0.1:27017/inkora_test).');
}
let testDbName;
try {
  testDbName = new URL(testMongoUrl).pathname.replace(/^\//, '');
} catch {
  throw new Error('TEST_MONGO_URL is not a valid MongoDB connection string.');
}
if (!testDbName.endsWith('_test')) {
  throw new Error(`Refusing to run tests: TEST_MONGO_URL database "${testDbName}" must end with "_test".`);
}

// Override anything loaded from backend/.env before config/env.js is required.
process.env.NODE_ENV = 'test';
process.env.MONGO_URL = testMongoUrl;
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';
process.env.JWT_SECRET = process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
  ? process.env.JWT_SECRET
  : 'test-only-jwt-secret-that-is-long-enough-0123456789';
process.env.GLOBAL_RATE_LIMIT = '100000';
process.env.AUTH_RATE_LIMIT = '5000';

const { createApp } = require('../app');
const { connectDatabase } = require('../config/database');
const { resetDatabase } = require('../scripts/reset-db');
const { CSRF_COOKIE } = require('../utils/constants');

class TestClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
    this.csrfToken = null;
  }

  cookieHeader() {
    return [...this.cookies.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
  }

  storeCookies(response) {
    const list = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
    for (const raw of list) {
      const [pair, ...attributes] = raw.split(';');
      const separator = pair.indexOf('=');
      if (separator === -1) continue;
      const name = pair.slice(0, separator).trim();
      const value = pair.slice(separator + 1).trim();
      const removed = value === '' || attributes.some((attribute) => /^\s*max-age\s*=\s*0\s*$/i.test(attribute));
      if (removed) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  async refreshCsrf() {
    const response = await fetch(`${this.baseUrl}/api/auth/csrf`, {
      headers: this.cookies.size > 0 ? { Cookie: this.cookieHeader() } : {},
    });
    this.storeCookies(response);
    const data = await response.json();
    this.csrfToken = data.csrfToken;
    return this.csrfToken;
  }

  async request(method, requestPath, { body, headers = {}, rawBody, includeCsrf = true } = {}) {
    const upperMethod = method.toUpperCase();
    const finalHeaders = { ...headers };
    if (this.cookies.size > 0) finalHeaders.Cookie = this.cookieHeader();

    let payload;
    if (body !== undefined) {
      finalHeaders['Content-Type'] = finalHeaders['Content-Type'] || 'application/json';
      payload = JSON.stringify(body);
    } else if (rawBody !== undefined) {
      payload = rawBody;
    }

    const safe = ['GET', 'HEAD', 'OPTIONS'].includes(upperMethod);
    if (!safe && includeCsrf) {
      if (!this.csrfToken) await this.refreshCsrf();
      finalHeaders['X-CSRF-Token'] = this.csrfToken;
      // refreshCsrf() may have added a CSRF cookie, refresh the header snapshot.
      if (this.cookies.size > 0) finalHeaders.Cookie = this.cookieHeader();
    }

    const response = await fetch(`${this.baseUrl}${requestPath}`, {
      method: upperMethod,
      headers: finalHeaders,
      body: payload,
      redirect: 'manual',
    });
    this.storeCookies(response);

    const contentType = response.headers.get('content-type') || '';
    let data;
    if (contentType.includes('application/json')) data = await response.json();
    else data = await response.text();

    return { status: response.status, headers: response.headers, data };
  }

  get(requestPath, options = {}) {
    return this.request('GET', requestPath, options);
  }

  post(requestPath, body, options = {}) {
    return this.request('POST', requestPath, { ...options, body });
  }

  put(requestPath, body, options = {}) {
    return this.request('PUT', requestPath, { ...options, body });
  }

  delete(requestPath, body, options = {}) {
    return this.request('DELETE', requestPath, { ...options, body });
  }

  async upload(requestPath, { buffer, filename = 'cover.png', contentType = 'image/png', field = 'image' }) {
    if (!this.csrfToken) await this.refreshCsrf();
    const form = new FormData();
    form.append(field, new Blob([buffer], { type: contentType }), filename);
    const headers = { 'X-CSRF-Token': this.csrfToken };
    if (this.cookies.size > 0) headers.Cookie = this.cookieHeader();
    const response = await fetch(`${this.baseUrl}${requestPath}`, { method: 'POST', headers, body: form });
    this.storeCookies(response);
    const data = await response.json();
    return { status: response.status, headers: response.headers, data };
  }

  hasCookie(name) {
    return this.cookies.has(name);
  }

  getCookie(name) {
    return this.cookies.get(name);
  }
}

async function startTestServer(options = {}) {
  await connectDatabase(process.env.MONGO_URL);
  const app = createApp({ authRateLimit: 5000, globalRateLimit: 100000, ...options });
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const { port } = server.address();
  return { app, server, baseUrl: `http://127.0.0.1:${port}` };
}

function stopServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

// --- Upload fixtures -------------------------------------------------------
// Valid 1x1 transparent PNG.
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
  'base64',
);
// Minimal JPEG container: SOI + APP0 marker + padding is enough to carry the JPEG signature.
const JPEG_SAMPLE = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
  Buffer.from('JFIF\0', 'ascii'),
  Buffer.alloc(64, 0),
  Buffer.from([0xff, 0xd9]),
]);
// Minimal RIFF/WEBP container header.
const WEBP_SAMPLE = Buffer.concat([
  Buffer.from('RIFF', 'ascii'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP', 'ascii'),
  Buffer.from('VP8 ', 'ascii'),
  Buffer.alloc(32, 0),
]);

const UPLOADS_DIR = path.resolve(__dirname, '..', 'images', 'uploads');

function listUploads() {
  const fs = require('fs');
  if (!fs.existsSync(UPLOADS_DIR)) return [];
  return fs.readdirSync(UPLOADS_DIR).filter((name) => name !== '.gitkeep').sort();
}

function uploadExists(webPath) {
  const fs = require('fs');
  if (typeof webPath !== 'string' || !webPath.startsWith('/images/uploads/')) return false;
  return fs.existsSync(path.join(UPLOADS_DIR, path.basename(webPath)));
}

module.exports = {
  TestClient,
  startTestServer,
  stopServer,
  resetDatabase,
  testMongoUrl,
  CSRF_COOKIE,
  uploadFixtures: { PNG_1X1, JPEG_SAMPLE, WEBP_SAMPLE },
  listUploads,
  uploadExists,
};
