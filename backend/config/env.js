'use strict';

const path = require('path');
const dotenv = require('dotenv');

// Load backend/.env once. Values already present in process.env (for example
// when the test runner or a hosting provider injects them) take precedence.
dotenv.config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const ALLOWED_NODE_ENVS = new Set(['development', 'test', 'production']);
const ALLOWED_SAME_SITE = new Set(['lax', 'strict', 'none']);

function parseInteger(value, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (value === undefined || value === null || String(value).trim() === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`Expected an integer between ${min} and ${max}, received "${value}".`);
  }
  return parsed;
}

function parseBoolean(value, fallback) {
  if (value === undefined || value === null || String(value).trim() === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  throw new Error(`Expected a boolean value, received "${value}".`);
}

function loadConfig(env = process.env) {
  const nodeEnv = String(env.NODE_ENV || 'development').trim().toLowerCase();
  if (!ALLOWED_NODE_ENVS.has(nodeEnv)) {
    throw new Error('NODE_ENV must be one of: development, test, production.');
  }
  const isProduction = nodeEnv === 'production';
  const errors = [];

  const mongoUrl = String(env.MONGO_URL || '').trim();
  if (!mongoUrl) errors.push('MONGO_URL is required (for example mongodb://127.0.0.1:27017/inkora).');
  else if (!/^mongodb(\+srv)?:\/\//.test(mongoUrl)) errors.push('MONGO_URL must start with mongodb:// or mongodb+srv://.');

  const jwtSecret = String(env.JWT_SECRET || '').trim();
  if (jwtSecret.length < 32) errors.push('JWT_SECRET is required and must be at least 32 characters long.');
  if (/replace_with/i.test(jwtSecret)) errors.push('JWT_SECRET still contains the example placeholder — generate a real random secret.');

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n  - ${errors.join('\n  - ')}`);
  }

  const port = parseInteger(env.PORT, 5000, { min: 1, max: 65535 });

  const clientUrls = String(env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (clientUrls.length === 0) {
    throw new Error('CLIENT_URL must list at least one allowed browser origin.');
  }

  const cookieSameSite = String(env.COOKIE_SAME_SITE || 'lax').trim().toLowerCase();
  if (!ALLOWED_SAME_SITE.has(cookieSameSite)) {
    throw new Error('COOKIE_SAME_SITE must be one of: lax, strict, none.');
  }
  // Browsers reject SameSite=None cookies that are not also Secure.
  const cookieSecure = cookieSameSite === 'none' ? true : parseBoolean(env.COOKIE_SECURE, isProduction);

  return Object.freeze({
    nodeEnv,
    isProduction,
    isTest: nodeEnv === 'test',
    port,
    mongoUrl,
    testMongoUrl: String(env.TEST_MONGO_URL || '').trim(),
    jwtSecret,
    jwtExpiresDays: parseInteger(env.JWT_EXPIRES_DAYS, 7, { min: 1, max: 90 }),
    cookieSecure,
    cookieSameSite,
    clientUrls: Object.freeze(clientUrls),
    trustProxy: parseBoolean(env.TRUST_PROXY, false),
    serveFrontend: parseBoolean(env.SERVE_FRONTEND, isProduction),
    authRateLimit: parseInteger(env.AUTH_RATE_LIMIT, 10, { min: 1, max: 10000 }),
    authRateWindowMinutes: parseInteger(env.AUTH_RATE_WINDOW_MINUTES, 15, { min: 1, max: 1440 }),
    globalRateLimit: parseInteger(env.GLOBAL_RATE_LIMIT, 500, { min: 1, max: 1000000 }),
    globalRateWindowMinutes: parseInteger(env.GLOBAL_RATE_WINDOW_MINUTES, 15, { min: 1, max: 1440 }),
    maxUploadBytes: 5 * 1024 * 1024,
  });
}

module.exports = loadConfig();
