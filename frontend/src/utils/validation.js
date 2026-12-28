/**
 * Client-side mirror of the backend validation rules (backend/utils/validation.js)
 * so people get instant feedback. The server always validates again.
 */

export const CATEGORIES = [
  'Technology',
  'Artificial Intelligence',
  'Web Development',
  'Cybersecurity',
  'IoT',
  'Design',
  'Science',
  'Lifestyle',
];

export const LIMITS = {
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
  commentMax: 1000,
  searchMax: 100,
  imageMaxBytes: 5 * 1024 * 1024,
};

export const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ACCEPTED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

export function utf8ByteLength(value) {
  if (typeof value !== 'string') return 0;
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(value).length;
  return unescape(encodeURIComponent(value)).length;
}

function validateUsername(username, errors) {
  const value = typeof username === 'string' ? username.trim() : '';
  if (!value) {
    errors.username = 'Username is required.';
  } else if (value.length < LIMITS.usernameMin || value.length > LIMITS.usernameMax) {
    errors.username = `Username must be between ${LIMITS.usernameMin} and ${LIMITS.usernameMax} characters.`;
  } else if (!USERNAME_REGEX.test(value)) {
    errors.username = 'Username may only contain letters, numbers and underscores.';
  }
}

function validateEmail(email, errors) {
  const value = typeof email === 'string' ? email.trim() : '';
  if (!value) {
    errors.email = 'Email is required.';
  } else if (value.length > 254 || !EMAIL_REGEX.test(value)) {
    errors.email = 'Enter a valid email address.';
  }
}

function validatePasswordValue(password, label, errors, field = 'password') {
  if (typeof password !== 'string' || password.length === 0) {
    errors[field] = `${label} is required.`;
  } else if (password.length < LIMITS.passwordMin) {
    errors[field] = `${label} must be at least ${LIMITS.passwordMin} characters long.`;
  } else if (utf8ByteLength(password) > LIMITS.passwordMaxBytes) {
    errors[field] = `${label} is too long (maximum 72 bytes).`;
  }
}

export function validateRegister({ username, email, password, confirmPassword }) {
  const errors = {};
  validateUsername(username, errors);
  validateEmail(email, errors);
  validatePasswordValue(password, 'Password', errors, 'password');
  if (!errors.password && confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email || !email.trim()) errors.email = 'Email is required.';
  if (!password) errors.password = 'Password is required.';
  return errors;
}

export function validateProfileUpdate({ username, bio }) {
  const errors = {};
  validateUsername(username, errors);
  const bioValue = typeof bio === 'string' ? bio.trim() : '';
  if (bioValue.length > LIMITS.bioMax) {
    errors.bio = `Bio must not exceed ${LIMITS.bioMax} characters.`;
  }
  return errors;
}

export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};
  if (!currentPassword) errors.currentPassword = 'Current password is required.';
  validatePasswordValue(newPassword, 'New password', errors, 'newPassword');
  if (!errors.newPassword) {
    if (currentPassword && newPassword === currentPassword) {
      errors.newPassword = 'New password must be different from the current password.';
    } else if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
  }
  return errors;
}

export function validatePost({ title, desc, categories }) {
  const errors = {};
  const cleanTitle = typeof title === 'string' ? title.trim().replace(/\s+/g, ' ') : '';
  if (!cleanTitle) {
    errors.title = 'Title is required.';
  } else if (cleanTitle.length < LIMITS.titleMin) {
    errors.title = `Title must be at least ${LIMITS.titleMin} characters.`;
  } else if (cleanTitle.length > LIMITS.titleMax) {
    errors.title = `Title must be ${LIMITS.titleMax} characters or fewer.`;
  }

  if (!Array.isArray(categories) || categories.length === 0) {
    errors.categories = 'Select at least one category.';
  } else if (categories.length > LIMITS.categoriesMax) {
    errors.categories = `Choose up to ${LIMITS.categoriesMax} categories.`;
  }

  const descValue = typeof desc === 'string' ? desc.replace(/\r\n/g, '\n').trim() : '';
  if (!descValue) {
    errors.desc = 'Story content is required.';
  } else if (descValue.length < LIMITS.descMin) {
    errors.desc = `Story content must be at least ${LIMITS.descMin} characters long.`;
  } else if (descValue.length > LIMITS.descMax) {
    errors.desc = `Story content must not exceed ${LIMITS.descMax.toLocaleString('en-US')} characters.`;
  }
  return errors;
}

export function validateComment(comment) {
  const value = typeof comment === 'string' ? comment.replace(/\r\n/g, '\n').trim() : '';
  if (!value) return 'Comment cannot be empty.';
  if (value.length > LIMITS.commentMax) return `Comment must be ${LIMITS.commentMax} characters or fewer.`;
  return '';
}

export function validateImageFile(file) {
  if (!file) return 'Choose an image to upload.';
  const type = (file.type || '').toLowerCase();
  const extension = (file.name || '').split('.').pop()?.toLowerCase() || '';
  if (!ACCEPTED_IMAGE_TYPES.includes(type) || !ACCEPTED_IMAGE_EXTENSIONS.includes(extension)) {
    return 'Only JPEG, PNG and WebP images are allowed.';
  }
  if (file.size > LIMITS.imageMaxBytes) {
    return 'Image is too large. The maximum size is 5 MB.';
  }
  return '';
}
