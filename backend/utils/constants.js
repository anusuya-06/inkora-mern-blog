'use strict';

const AUTH_COOKIE = 'inkora_token';
const CSRF_COOKIE = 'inkora_csrf';
const CSRF_HEADER = 'x-csrf-token';

const CATEGORIES = Object.freeze([
  'Technology',
  'Artificial Intelligence',
  'Web Development',
  'Cybersecurity',
  'IoT',
  'Design',
  'Science',
  'Lifestyle',
]);

const DEFAULT_COVER = '/images/default-cover.svg';
const DEFAULT_AVATAR = '/images/avatars/default.svg';

const LIMITS = Object.freeze({
  usernameMin: 3,
  usernameMax: 30,
  passwordMin: 8,
  passwordMaxBytes: 72,
  bioMax: 300,
  titleMin: 3,
  titleMax: 120,
  descMin: 20,
  descMax: 50000,
  categoriesMax: 5,
  commentMin: 1,
  commentMax: 1000,
  searchMax: 100,
  pageSizeDefault: 9,
  pageSizeMax: 50,
});

// Only paths produced by the application are accepted for stored images.
// The character class forbids slashes, dots-only names and traversal sequences.
const SAFE_IMAGE_PATH = /^\/images\/(covers|uploads|avatars)\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(jpg|jpeg|png|webp|svg)$/;

module.exports = {
  AUTH_COOKIE,
  CSRF_COOKIE,
  CSRF_HEADER,
  CATEGORIES,
  DEFAULT_COVER,
  DEFAULT_AVATAR,
  LIMITS,
  SAFE_IMAGE_PATH,
};
