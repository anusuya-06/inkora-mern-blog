'use strict';

const User = require('../models/User');
const AppError = require('../utils/AppError');
const { AUTH_COOKIE } = require('../utils/constants');
const { verifyAuthToken } = require('../utils/tokens');

function readAuthToken(req) {
  const token = req.cookies ? req.cookies[AUTH_COOKIE] : undefined;
  return typeof token === 'string' && token.length > 0 ? token : null;
}

async function resolveUserFromRequest(req) {
  const token = readAuthToken(req);
  if (!token) return null;

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    return null;
  }

  if (!payload || typeof payload.sub !== 'string') return null;

  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user) return null;
  // Token version mismatch means the password was changed after this token was issued.
  if ((payload.tv ?? 0) !== user.tokenVersion) return null;
  return user;
}

/** Blocks the request with 401 unless a valid auth cookie is present. */
async function verifyToken(req, _res, next) {
  try {
    const token = readAuthToken(req);
    if (!token) {
      return next(new AppError('You are not logged in. Please log in to continue.', 401));
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch (error) {
      const expired = error && error.name === 'TokenExpiredError';
      return next(new AppError(
        expired ? 'Your session has expired. Please log in again.' : 'Your session is invalid. Please log in again.',
        401,
      ));
    }

    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user) return next(new AppError('The account for this session no longer exists. Please log in again.', 401));
    if ((payload.tv ?? 0) !== user.tokenVersion) {
      return next(new AppError('Your session is no longer valid. Please log in again.', 401));
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

/** Attaches req.user when a valid cookie exists, but never rejects the request. */
async function attachUser(req, _res, next) {
  try {
    req.user = await resolveUserFromRequest(req);
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { verifyToken, attachUser, readAuthToken };
