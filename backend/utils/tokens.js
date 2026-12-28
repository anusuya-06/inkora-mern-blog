'use strict';

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { AUTH_COOKIE, CSRF_COOKIE } = require('./constants');

const JWT_ALGORITHM = 'HS256';

/** Signs a short-lived identity token bound to the user's current tokenVersion. */
function signAuthToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), tv: user.tokenVersion ?? 0 },
    config.jwtSecret,
    { algorithm: JWT_ALGORITHM, expiresIn: `${config.jwtExpiresDays}d` },
  );
}

function verifyAuthToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: [JWT_ALGORITHM] });
}

function authCookieOptions() {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE, token, {
    ...authCookieOptions(),
    maxAge: config.jwtExpiresDays * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, authCookieOptions());
}

function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

function csrfCookieOptions() {
  return {
    httpOnly: false, // readable by the SPA so it can echo the value in a header
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/',
    maxAge: config.jwtExpiresDays * 24 * 60 * 60 * 1000,
  };
}

function setCsrfCookie(res, token) {
  res.cookie(CSRF_COOKIE, token, csrfCookieOptions());
}

module.exports = {
  signAuthToken,
  verifyAuthToken,
  setAuthCookie,
  clearAuthCookie,
  generateCsrfToken,
  setCsrfCookie,
};
