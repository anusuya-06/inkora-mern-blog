'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const config = require('./config/env');
const { IMAGES_DIR, FRONTEND_DIST, ensureImageDirectories } = require('./utils/files');
const { createRateLimiter, createAuthLimiter } = require('./middleware/rateLimiters');
const { originGuard, ensureCsrfCookie, csrfProtection, isAllowedClientOrigin } = require('./middleware/csrf');
const { sanitizeRequest } = require('./middleware/sanitize');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const createAuthRouter = require('./routes/auth');
const usersRouter = require('./routes/users');
const postsRouter = require('./routes/posts');
const commentsRouter = require('./routes/comments');
const uploadRouter = require('./routes/upload');

function createApp(options = {}) {
  const app = express();
  ensureImageDirectories();

  const authRateLimit = options.authRateLimit ?? config.authRateLimit;
  const globalRateLimit = options.globalRateLimit ?? config.globalRateLimit;

  if (config.trustProxy) app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers. CSP is defined explicitly so the production build of the
  // SPA (bundled fonts/scripts, inline style attributes from React) keeps working.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          scriptSrcAttr: ["'none'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );

  // Only origins listed in CLIENT_URL receive CORS headers. Same-origin requests
  // (the Vite proxy in development, Express-served build in production) need none.
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        return callback(null, isAllowedClientOrigin(origin));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
      maxAge: 600,
    }),
  );

  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());
  app.use(ensureCsrfCookie);

  // Uploaded and seeded images are served as static files from backend/images.
  app.use(
    '/images',
    express.static(IMAGES_DIR, {
      index: false,
      redirect: false,
      dotfiles: 'ignore',
      fallthrough: true,
      maxAge: config.isProduction ? '7d' : 0,
      setHeaders(res) {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  // API-wide rate limit, then origin + CSRF checks for state-changing requests.
  app.use(
    '/api',
    createRateLimiter({
      windowMs: config.globalRateWindowMinutes * 60 * 1000,
      limit: globalRateLimit,
      message: 'Too many requests. Please slow down and try again shortly.',
    }),
  );
  app.use('/api', originGuard, sanitizeRequest, csrfProtection);

  app.get('/api/health', (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
      status: connected ? 'ok' : 'degraded',
      database: connected ? 'connected' : 'disconnected',
      environment: config.nodeEnv,
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  const authLimiter = createAuthLimiter({
    windowMs: config.authRateWindowMinutes * 60 * 1000,
    limit: authRateLimit,
  });

  app.use('/api/auth', createAuthRouter({ authLimiter }));
  app.use('/api/users', usersRouter);
  app.use('/api/posts', postsRouter);
  app.use('/api/comments', commentsRouter);
  app.use('/api/upload', uploadRouter);

  // In production the React build can be served from Express (single origin).
  const distIndex = path.join(FRONTEND_DIST, 'index.html');
  if (config.serveFrontend && fs.existsSync(distIndex)) {
    app.use(express.static(FRONTEND_DIST, { index: false, maxAge: '1h' }));
    app.use((req, res, next) => {
      const isRead = req.method === 'GET' || req.method === 'HEAD';
      if (!isRead) return next();
      if (req.path.startsWith('/api') || req.path.startsWith('/images')) return next();
      // Requests for missing asset files should 404 instead of returning HTML.
      if (path.extname(req.path)) return next();
      return res.sendFile(distIndex);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
