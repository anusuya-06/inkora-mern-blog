'use strict';

const AppError = require('../utils/AppError');

const MAX_DEPTH = 10;

/**
 * Rejects payloads that try to smuggle MongoDB operators ($gt, $ne, $where...)
 * or dotted/bracketed keys into the API. Routes also read explicit fields only,
 * so this is an additional layer of NoSQL-injection defence.
 */
function hasUnsafeKeys(value, depth = 0) {
  if (depth > MAX_DEPTH) return true;
  if (value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((item) => hasUnsafeKeys(item, depth + 1));
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.') || key.includes('[') || key.includes(']')) {
      return true;
    }
    if (hasUnsafeKeys(value[key], depth + 1)) return true;
  }
  return false;
}

function sanitizeRequest(req, _res, next) {
  const unsafeBody = req.body && typeof req.body === 'object' && hasUnsafeKeys(req.body);
  const unsafeParams = req.params && typeof req.params === 'object' && hasUnsafeKeys(req.params);
  if (unsafeBody || unsafeParams) {
    return next(new AppError('Request contains unsupported keys or operators.', 400));
  }
  return next();
}

module.exports = { sanitizeRequest, hasUnsafeKeys };
