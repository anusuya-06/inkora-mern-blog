'use strict';

const mongoose = require('mongoose');

/**
 * Connects Mongoose to the given MongoDB connection string.
 * The caller is responsible for supplying the right URL (development, test
 * or production); tests additionally assert that their database name ends
 * with "_test" before any data is touched.
 */
async function connectDatabase(uri, options = {}) {
  if (!uri || typeof uri !== 'string') {
    throw new Error('connectDatabase requires a MongoDB connection string.');
  }
  if (mongoose.connection.readyState !== 0) {
    return mongoose.connection;
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    ...options,
  });
  return mongoose.connection;
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/** Human-readable database name for startup logs (never includes credentials). */
function databaseName(uri) {
  try {
    const parsed = new URL(uri);
    return parsed.pathname.replace(/^\//, '') || '(default)';
  } catch {
    return '(unknown)';
  }
}

module.exports = { connectDatabase, disconnectDatabase, databaseName };
