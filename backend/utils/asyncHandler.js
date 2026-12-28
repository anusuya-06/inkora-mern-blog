'use strict';

/**
 * Wraps an async route handler so rejected promises flow to Express's error
 * handling middleware. (Express 5 also forwards rejections automatically;
 * keeping the wrapper makes the intent explicit in every route file.)
 */
function asyncHandler(handler) {
  return function wrapped(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
