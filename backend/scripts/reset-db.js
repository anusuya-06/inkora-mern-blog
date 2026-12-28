'use strict';

/**
 * Drops an isolated test / e2e database. Refuses any database whose name does
 * not end in "_test" or "_e2e" so production/development data can never be
 * wiped by an accidental argument.
 *
 * Usage: node scripts/reset-db.js mongodb://127.0.0.1:27017/inkora_e2e
 */

const mongoose = require('mongoose');

function databaseNameFromUri(uri) {
  try {
    return decodeURIComponent(new URL(uri).pathname.replace(/^\//, ''));
  } catch {
    return '';
  }
}

async function resetDatabase(mongoUrl) {
  const uri = mongoUrl || process.argv[2];
  if (!uri) throw new Error('A MongoDB connection string is required.');
  const name = databaseNameFromUri(uri);
  if (!/_(test|e2e)$/.test(name)) {
    throw new Error(`Refusing to drop database "${name || '(unknown)'}": name must end with _test or _e2e.`);
  }
  const connection = await mongoose.createConnection(uri).asPromise();
  try {
    await connection.dropDatabase();
  } finally {
    await connection.close();
  }
  return name;
}

if (require.main === module) {
  resetDatabase()
    .then((name) => {
      console.log(`[reset-db] Dropped database "${name}".`);
      process.exit(0);
    })
    .catch((error) => {
      console.error('[reset-db] Failed:', error.message);
      process.exit(1);
    });
}

module.exports = { resetDatabase, databaseNameFromUri };
