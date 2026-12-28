'use strict';

const { rateLimit } = require('express-rate-limit');

/**
 * Creates a rate limiter that responds with the same JSON error shape as the
 * rest of the API. Limits and windows come from environment configuration so
 * authentication endpoints can be throttled far more tightly than the API.
 */
function createRateLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ message });
    },
  });
}

function createAuthLimiter({ windowMs, limit }) {
  return createRateLimiter({
    windowMs,
    limit,
    message: 'Too many authentication attempts. Please wait a few minutes before trying again.',
  });
}

module.exports = { createRateLimiter, createAuthLimiter };
