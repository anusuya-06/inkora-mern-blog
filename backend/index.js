'use strict';

const config = require('./config/env');
const { connectDatabase, disconnectDatabase, databaseName } = require('./config/database');
const { createApp } = require('./app');

async function start() {
  await connectDatabase(config.mongoUrl);
  console.log(`[inkora-api] MongoDB connected (database: ${databaseName(config.mongoUrl)})`);

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`[inkora-api] Inkora API listening on http://localhost:${config.port} (${config.nodeEnv})`);
    if (config.serveFrontend) {
      console.log('[inkora-api] Serving the production frontend build when available (frontend/dist).');
    }
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[inkora-api] ${signal} received — closing server.`);
    server.close(async () => {
      await disconnectDatabase().catch(() => {});
      process.exit(0);
    });
    // Do not hang forever if a connection keeps the server open.
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`[inkora-api] Port ${config.port} is already in use. Stop the other process or change PORT in backend/.env.`);
    } else {
      console.error('[inkora-api] Server error:', error.message);
    }
    process.exit(1);
  });
}

start().catch((error) => {
  console.error('[inkora-api] Failed to start:', error.message);
  process.exit(1);
});
