'use strict';

const {
  CATEGORIES,
  DEFAULT_COVER,
  DEFAULT_AVATAR,
  LIMITS,
} = require('./constants');
const { isSafeImagePath } = require('./files');

const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;
// Pragmatic email check: one @, no whitespace, a dot in the domain.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_REGEX.test(value);
}

function validatePasswordField(password, field, errors, label = 'Password') {
  if (typeof password !== 'string' || password.length === 0) {
    errors.push({ field, message: `${label} is required.` });
    return;
  }
  if (password.length < LIMITS.passwordMin) {
    errors.push({ field, message: `${label} must be at least ${LIMITS.passwordMin} characters long.` });
  } else if (Buffer.byteLength(password, 'utf8') > LIMITS.passwordMaxBytes) {
    errors.push({ field, message: `${label} is too long (maximum 72 bytes).` });
  }
}

function validateRegister(input) {
  const errors = [];
  const { username, email, password } = input || {};

  if (!isNonEmptyString(username)) {
    errors.push({ field: 'username', message: 'Username is required.' });
  } else {
    const trimmed = username.trim();
    if (trimmed.length < LIMITS.usernameMin || trimmed.length > LIMITS.usernameMax) {
      errors.push({ field: 'username', message: `Username must be between ${LIMITS.usernameMin} and ${LIMITS.usernameMax} characters.` });
    } else if (!USERNAME_REGEX.test(trimmed)) {
      errors.push({ field: 'username', message: 'Username may only contain letters, numbers and underscores.' });
    }
  }

  if (!isNonEmptyString(email)) {
    errors.push({ field: 'email', message: 'Email is required.' });
  } else {
    const trimmed = email.trim();
    if (trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
      errors.push({ field: 'email', message: 'Enter a valid email address.' });
    }
  }

  validatePasswordField(password, 'password', errors, 'Password');
  return errors;
}

function validateLogin(input) {
  const errors = [];
  const { email, password } = input || {};
  if (!isNonEmptyString(email)) errors.push({ field: 'email', message: 'Email is required.' });
  if (typeof password !== 'string' || password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }
  return errors;
}

/**
 * Validates profile updates. Only the fields explicitly present in the payload
 * are returned in `value`, so unrelated keys are ignored.
 */
function validateProfileUpdate(input) {
  const errors = [];
  const value = {};
  const raw = input || {};

  if (raw.username !== undefined) {
    if (!isNonEmptyString(raw.username)) {
      errors.push({ field: 'username', message: 'Username cannot be empty.' });
    } else {
      const trimmed = raw.username.trim();
      if (trimmed.length < LIMITS.usernameMin || trimmed.length > LIMITS.usernameMax) {
        errors.push({ field: 'username', message: `Username must be between ${LIMITS.usernameMin} and ${LIMITS.usernameMax} characters.` });
      } else if (!USERNAME_REGEX.test(trimmed)) {
        errors.push({ field: 'username', message: 'Username may only contain letters, numbers and underscores.' });
      } else {
        value.username = trimmed;
      }
    }
  }

  if (raw.bio !== undefined) {
    if (typeof raw.bio !== 'string') {
      errors.push({ field: 'bio', message: 'Bio must be text.' });
    } else {
      const trimmed = raw.bio.trim();
      if (trimmed.length > LIMITS.bioMax) {
        errors.push({ field: 'bio', message: `Bio must not exceed ${LIMITS.bioMax} characters.` });
      } else {
        value.bio = trimmed;
      }
    }
  }

  if (raw.profilePicture !== undefined) {
    if (typeof raw.profilePicture !== 'string') {
      errors.push({ field: 'profilePicture', message: 'Profile picture must be a path.' });
    } else {
      const trimmed = raw.profilePicture.trim();
      if (trimmed === '') {
        value.profilePicture = DEFAULT_AVATAR;
      } else if (!isSafeImagePath(trimmed, { allowSvg: true }) || !/^\/images\/(avatars|uploads)\//.test(trimmed)) {
        errors.push({ field: 'profilePicture', message: 'Profile picture path is invalid.' });
      } else {
        value.profilePicture = trimmed;
      }
    }
  }

  const wantsPasswordChange = raw.newPassword !== undefined || raw.currentPassword !== undefined;
  if (wantsPasswordChange) {
    if (typeof raw.currentPassword !== 'string' || raw.currentPassword.length === 0) {
      errors.push({ field: 'currentPassword', message: 'Current password is required to set a new password.' });
    }
    validatePasswordField(raw.newPassword, 'newPassword', errors, 'New password');
    if (
      typeof raw.currentPassword === 'string'
      && typeof raw.newPassword === 'string'
      && raw.newPassword.length > 0
      && raw.currentPassword === raw.newPassword
    ) {
      errors.push({ field: 'newPassword', message: 'New password must be different from the current password.' });
    }
  }

  if (Object.keys(value).length === 0 && !wantsPasswordChange && errors.length === 0) {
    errors.push({ field: 'form', message: 'Provide at least one field to update.' });
  }

  return {
    errors,
    value,
    wantsPasswordChange,
    currentPassword: raw.currentPassword,
    newPassword: raw.newPassword,
  };
}

/**
 * Validates a post payload. Returns normalized values for the fields the
 * routes are allowed to write (title, desc, categories, photo).
 */
function validatePostInput(input) {
  const errors = [];
  const raw = input || {};
  let title = '';
  let desc = '';
  let categories = [];
  let photo = DEFAULT_COVER;

  if (!isNonEmptyString(raw.title)) {
    errors.push({ field: 'title', message: 'Title is required.' });
  } else {
    title = raw.title.trim().replace(/\s+/g, ' ');
    if (title.length < LIMITS.titleMin || title.length > LIMITS.titleMax) {
      errors.push({ field: 'title', message: `Title must be between ${LIMITS.titleMin} and ${LIMITS.titleMax} characters.` });
    }
  }

  if (!isNonEmptyString(raw.desc)) {
    errors.push({ field: 'desc', message: 'Story content is required.' });
  } else {
    desc = String(raw.desc).replace(/\r\n/g, '\n').trim();
    if (desc.length < LIMITS.descMin) {
      errors.push({ field: 'desc', message: `Story content must be at least ${LIMITS.descMin} characters long.` });
    } else if (desc.length > LIMITS.descMax) {
      errors.push({ field: 'desc', message: `Story content must not exceed ${LIMITS.descMax.toLocaleString('en-US')} characters.` });
    }
  }

  if (!Array.isArray(raw.categories)) {
    errors.push({ field: 'categories', message: 'Select at least one category.' });
  } else {
    const normalized = [];
    let categoryError = false;
    for (const item of raw.categories) {
      if (typeof item !== 'string') {
        errors.push({ field: 'categories', message: 'Categories must be text values.' });
        categoryError = true;
        break;
      }
      const match = CATEGORIES.find((category) => category.toLowerCase() === item.trim().toLowerCase());
      if (!match) {
        errors.push({ field: 'categories', message: `"${item.slice(0, 40)}" is not a supported category.` });
        categoryError = true;
        break;
      }
      if (!normalized.includes(match)) normalized.push(match);
    }
    if (!categoryError && normalized.length === 0) {
      errors.push({ field: 'categories', message: 'Select at least one category.' });
    } else if (!categoryError && normalized.length > LIMITS.categoriesMax) {
      errors.push({ field: 'categories', message: `Choose up to ${LIMITS.categoriesMax} categories.` });
    }
    categories = normalized.slice(0, LIMITS.categoriesMax);
  }

  if (raw.photo !== undefined && raw.photo !== null && raw.photo !== '') {
    if (
      typeof raw.photo !== 'string'
      || !isSafeImagePath(raw.photo, { allowSvg: true })
      || !/^\/images\/(covers|uploads)\//.test(raw.photo)
    ) {
      errors.push({ field: 'photo', message: 'Cover image path is invalid.' });
    } else {
      photo = raw.photo;
    }
  }

  return { errors, value: { title, desc, categories, photo } };
}

function validateCommentInput(input, field = 'comment') {
  const errors = [];
  let value = '';
  if (!input || typeof input[field] !== 'string' || input[field].trim().length === 0) {
    errors.push({ field, message: 'Comment cannot be empty.' });
  } else {
    value = input[field].replace(/\r\n/g, '\n').trim();
    if (value.length > LIMITS.commentMax) {
      errors.push({ field, message: `Comment must not exceed ${LIMITS.commentMax} characters.` });
    }
  }
  return { errors, value };
}

module.exports = {
  USERNAME_REGEX,
  EMAIL_REGEX,
  isNonEmptyString,
  isValidObjectId,
  validatePasswordField,
  validateRegister,
  validateLogin,
  validateProfileUpdate,
  validatePostInput,
  validateCommentInput,
};
