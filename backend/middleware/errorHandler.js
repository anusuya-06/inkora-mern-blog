'use strict';

const multer = require('multer');
const AppError = require('../utils/AppError');

const DUPLICATE_MESSAGES = {
  email: 'An account with this email already exists.',
  username: 'That username is already taken.',
};

/** Catches any request that did not match a route. */
function notFoundHandler(req, _res, next) {
  if (req.originalUrl.startsWith('/api')) {
    return next(new AppError(`Route not found: ${req.method} ${req.originalUrl.split('?')[0]}`, 404));
  }
  return next(new AppError('The page you requested could not be found.', 404));
}

/**
 * Centralised error handler. Every error leaves the API in the same JSON shape:
 *   { "message": "...", "errors": [{ "field": "...", "message": "..." }] }
 * Unexpected errors never expose stack traces or internal details.
 */
function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let statusCode = 500;
  let message = 'Something went wrong on the server. Please try again later.';
  let errors;

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
    errors = error.errors;
  } else if (error instanceof multer.MulterError) {
    statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    if (error.code === 'LIMIT_FILE_SIZE') {
      message = 'Image is too large. The maximum allowed size is 5 MB.';
    } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file field. Upload a single image using the "image" field.';
    } else {
      message = 'The upload could not be processed. Please try again.';
    }
  } else if (error.name === 'ValidationError' && error.errors) {
    statusCode = 422;
    message = 'Validation failed. Please check the submitted fields.';
    errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier format.';
  } else if (error.code === 11000) {
    statusCode = 409;
    const field = Object.keys(error.keyPattern || error.keyValue || {})[0] || 'field';
    message = DUPLICATE_MESSAGES[field] || `That ${field} is already in use.`;
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body contains invalid JSON.';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large.';
  } else if (error.status === 415 || error.status === 400) {
    statusCode = 400;
    message = 'The request could not be processed.';
  }

  if (statusCode >= 500) {
    console.error('[inkora-api] Unexpected error:', error);
    statusCode = 500;
    message = 'Something went wrong on the server. Please try again later.';
    errors = undefined;
  }

  const payload = { message };
  if (Array.isArray(errors) && errors.length > 0) payload.errors = errors;
  return res.status(statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };
