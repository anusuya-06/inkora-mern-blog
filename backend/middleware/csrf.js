'use strict';

const crypto = require('crypto');
const config = require('../config/env');
const AppError = require('../utils/AppError');
const { CSRF_COOKIE, CSRF_HEADER } = require('../utils/constants');
const { generateCsrfToken, setCsrfCookie } = require('../utils/tokens');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
// Login and register are pre-authentication endpoints. They stay protected by
// the Origin allowlist below and by strict authentication rate limiting.
const CSRF_EXEMPT_PATHS = new Set(['/api/auth/login', '/api/auth/register']);

function isAllowedClientOrigin(origin) {
  return typeof origin === 'string' && config.clientUrls.includes(origin);
}

function isSameOrigin(req, origin) {
  const host = req.get('host');
  if (!host) return false;
  return origin === `${req.protocol}://${host}`;
}

/**
 * Blocks state-changing requests sent by an untrusted browser origin.
 * Requests without an Origin header (curl, server-to-server, same-origin
 * navigations) are allowed through; browsers always attach Origin to
 * cross-origin POST/PUT/DELETE requests.
 */
function originGuard(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.get('origin');
  if (origin && !isAllowedClientOrigin(origin) && !isSameOrigin(req, origin)) {
    return next(new AppError('This request was blocked because its origin is not allowed.', 403));
  }
  return next();
}

/**
 * Issues a readable CSRF cookie on any request that does not already carry one.
 * The SPA fetches GET /api/auth/csrf, keeps the token in memory and echoes it
 * in the X-CSRF-Token header on every state-changing request.
 */
function ensureCsrfCookie(req, res, next) {
  const existing = req.cookies ? req.cookies[CSRF_COOKIE] : undefined;
  let token;
  if (typeof existing === 'string' && /^[a-f0-9]{64}$/.test(existing)) {
    token = existing;
  } else {
    token = generateCsrfToken();
    setCsrfCookie(res, token);
  }
  req.csrfToken = token;
  return next();
}

function safeEqual(a, b) {
  const bufferA = Buffer.from(a, 'utf8');
  const bufferB = Buffer.from(b, 'utf8');
  if (bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
}

/** Double-submit cookie check: header token must equal the CSRF cookie. */
function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const requestPath = (req.originalUrl || req.url || '').split('?')[0];
  if (CSRF_EXEMPT_PATHS.has(requestPath)) return next();

  const cookieToken = req.cookies ? req.cookies[CSRF_COOKIE] : undefined;
  const headerToken = req.get(CSRF_HEADER);
  if (
    typeof cookieToken !== 'string'
    || typeof headerToken !== 'string'
    || cookieToken.length === 0
    || !safeEqual(cookieToken, headerToken)
  ) {
    return next(new AppError('Your security token is missing or invalid. Refresh the page and try again.', 403));
  }
  return next();
}

module.exports = {
  originGuard,
  ensureCsrfCookie,
  csrfProtection,
  isAllowedClientOrigin,
};
