'use strict';

/**
 * Operational error with an HTTP status code and optional field-level details.
 * Anything that is not an AppError is treated as an unexpected server error
 * and never leaks its message or stack trace to the client.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, errors = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
    if (errors && errors.length > 0) this.errors = errors;
    Error.captureStackTrace?.(this, AppError);
  }
}

module.exports = AppError;
