'use strict';

const express = require('express');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { validateRegister, validateLogin } = require('../utils/validation');
const {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
} = require('../utils/tokens');
const { verifyToken } = require('../middleware/verifyToken');

function createAuthRouter({ authLimiter }) {
  const router = express.Router();

  // Returns (and sets, if needed) the double-submit CSRF token for the SPA.
  router.get('/csrf', (req, res) => {
    res.json({ csrfToken: req.csrfToken });
  });

  // POST /api/auth/register — create an account and start a session.
  router.post(
    '/register',
    authLimiter,
    asyncHandler(async (req, res) => {
      const body = req.body || {};
      const errors = validateRegister(body);
      if (errors.length > 0) {
        throw new AppError('Please fix the highlighted fields and try again.', 422, errors);
      }

      const username = body.username.trim();
      const email = body.email.trim().toLowerCase();

      const existing = await User.findOne({ $or: [{ email }, { username }] })
        .select('email username')
        .lean();
      if (existing) {
        if (existing.email === email) {
          throw new AppError('An account with this email already exists.', 409, [
            { field: 'email', message: 'An account with this email already exists.' },
          ]);
        }
        throw new AppError('That username is already taken.', 409, [
          { field: 'username', message: 'That username is already taken.' },
        ]);
      }

      // The pre-save hook in models/User.js hashes the password with bcrypt.
      const user = await User.create({ username, email, password: body.password });
      setAuthCookie(res, signAuthToken(user));

      res.status(201).json({
        message: 'Welcome to Inkora! Your account is ready.',
        user: user.toJSON(),
      });
    }),
  );

  // POST /api/auth/login — verify credentials and set an httpOnly JWT cookie.
  router.post(
    '/login',
    authLimiter,
    asyncHandler(async (req, res) => {
      const body = req.body || {};
      const errors = validateLogin(body);
      if (errors.length > 0) {
        throw new AppError('Please enter your email and password.', 422, errors);
      }

      const email = body.email.trim().toLowerCase();
      const user = await User.findOne({ email }).select('+password +tokenVersion');
      const passwordMatches = user ? await user.verifyPassword(body.password) : false;

      // Same generic message whether the email or the password was wrong.
      if (!user || !passwordMatches) {
        throw new AppError('Invalid email or password.', 401);
      }

      setAuthCookie(res, signAuthToken(user));
      res.json({ message: 'Welcome back!', user: user.toJSON() });
    }),
  );

  // POST /api/auth/logout — clear the auth cookie.
  router.post('/logout', (_req, res) => {
    clearAuthCookie(res);
    res.json({ message: 'You have been logged out.' });
  });

  // GET /api/auth/refetch — return the currently authenticated user.
  router.get(
    '/refetch',
    verifyToken,
    asyncHandler(async (req, res) => {
      res.json({ user: req.user.toJSON() });
    }),
  );

  return router;
}

module.exports = createAuthRouter;
