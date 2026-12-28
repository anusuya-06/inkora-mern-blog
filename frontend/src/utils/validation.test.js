import { describe, expect, it } from 'vitest';
import {
  CATEGORIES,
  LIMITS,
  utf8ByteLength,
  validateComment,
  validateImageFile,
  validateLogin,
  validatePasswordChange,
  validatePost,
  validateProfileUpdate,
  validateRegister,
} from './validation';

describe('constants mirror the backend', () => {
  it('lists the eight supported categories', () => {
    expect(CATEGORIES).toEqual([
      'Technology',
      'Artificial Intelligence',
      'Web Development',
      'Cybersecurity',
      'IoT',
      'Design',
      'Science',
      'Lifestyle',
    ]);
  });

  it('measures UTF-8 bytes', () => {
    expect(utf8ByteLength('abc')).toBe(3);
    expect(utf8ByteLength('é')).toBe(2);
    expect(utf8ByteLength(null)).toBe(0);
  });
});

describe('validateRegister', () => {
  it('accepts a valid registration', () => {
    expect(
      validateRegister({
        username: 'maya_iyer',
        email: 'maya@example.com',
        password: 'correct horse',
        confirmPassword: 'correct horse',
      }),
    ).toEqual({});
  });

  it('reports missing and malformed fields', () => {
    const errors = validateRegister({ username: '', email: 'nope', password: '', confirmPassword: '' });
    expect(errors.username).toBe('Username is required.');
    expect(errors.email).toBe('Enter a valid email address.');
    expect(errors.password).toBe('Password is required.');
  });

  it('rejects short usernames, bad characters and short passwords', () => {
    const errors = validateRegister({
      username: 'ab',
      email: 'a@b.co',
      password: 'short',
      confirmPassword: 'short',
    });
    expect(errors.username).toMatch(/between 3 and 30/);
    expect(errors.password).toMatch(/at least 8/);

    const badChars = validateRegister({
      username: 'bad name',
      email: 'a@b.co',
      password: 'longenough',
      confirmPassword: 'longenough',
    });
    expect(badChars.username).toBe('Username may only contain letters, numbers and underscores.');
  });

  it('requires matching passwords', () => {
    const errors = validateRegister({
      username: 'reader_1',
      email: 'reader@example.com',
      password: 'password123',
      confirmPassword: 'password124',
    });
    expect(errors).toEqual({ confirmPassword: 'Passwords do not match.' });
  });

  it('enforces the bcrypt 72-byte password limit', () => {
    const longPassword = 'a'.repeat(73);
    const errors = validateRegister({
      username: 'reader_1',
      email: 'reader@example.com',
      password: longPassword,
      confirmPassword: longPassword,
    });
    expect(errors.password).toMatch(/72 bytes/);
  });
});

describe('validateLogin', () => {
  it('requires both fields', () => {
    expect(validateLogin({ email: ' ', password: '' })).toEqual({
      email: 'Email is required.',
      password: 'Password is required.',
    });
    expect(validateLogin({ email: 'a@b.co', password: 'x' })).toEqual({});
  });
});

describe('validateProfileUpdate', () => {
  it('accepts valid profile data', () => {
    expect(validateProfileUpdate({ username: 'maya_iyer', bio: 'Writes about systems.' })).toEqual({});
  });

  it('rejects invalid usernames and overlong bios', () => {
    const errors = validateProfileUpdate({
      username: 'x',
      bio: 'a'.repeat(LIMITS.bioMax + 1),
    });
    expect(errors.username).toMatch(/between 3 and 30/);
    expect(errors.bio).toMatch(/300/);
  });
});

describe('validatePasswordChange', () => {
  it('accepts a valid change', () => {
    expect(
      validatePasswordChange({
        currentPassword: 'old-password',
        newPassword: 'new-password',
        confirmPassword: 'new-password',
      }),
    ).toEqual({});
  });

  it('requires the current password and a different new password', () => {
    const errors = validatePasswordChange({
      currentPassword: '',
      newPassword: 'same-password',
      confirmPassword: 'different',
    });
    expect(errors.currentPassword).toBe('Current password is required.');
    expect(errors.confirmPassword).toBe('Passwords do not match.');

    const same = validatePasswordChange({
      currentPassword: 'same-password',
      newPassword: 'same-password',
      confirmPassword: 'same-password',
    });
    expect(same.newPassword).toBe('New password must be different from the current password.');
  });

  it('rejects short new passwords', () => {
    const errors = validatePasswordChange({
      currentPassword: 'old-password',
      newPassword: 'short',
      confirmPassword: 'short',
    });
    expect(errors.newPassword).toMatch(/at least 8/);
  });
});

describe('validatePost', () => {
  const valid = {
    title: 'A quiet guide to caching',
    desc: 'A'.repeat(LIMITS.descMin),
    categories: ['Technology'],
  };

  it('accepts a valid story', () => {
    expect(validatePost(valid)).toEqual({});
  });

  it('requires title, category and content', () => {
    const errors = validatePost({ title: ' ', desc: '', categories: [] });
    expect(errors.title).toBe('Title is required.');
    expect(errors.categories).toBe('Select at least one category.');
    expect(errors.desc).toBe('Story content is required.');
  });

  it('enforces length limits', () => {
    const errors = validatePost({
      title: 'ab',
      desc: 'too short',
      categories: CATEGORIES.slice(0, LIMITS.categoriesMax + 1),
    });
    expect(errors.title).toMatch(/at least 3/);
    expect(errors.categories).toMatch(/up to 5/);
    expect(errors.desc).toMatch(/at least 20/);

    const tooLong = validatePost({
      ...valid,
      title: 'T'.repeat(LIMITS.titleMax + 1),
      desc: 'd'.repeat(LIMITS.descMax + 1),
    });
    expect(tooLong.title).toMatch(/120/);
    expect(tooLong.desc).toMatch(/50,000/);
  });
});

describe('validateComment', () => {
  it('requires non-empty comments within the limit', () => {
    expect(validateComment('')).toBe('Comment cannot be empty.');
    expect(validateComment('   \n ')).toBe('Comment cannot be empty.');
    expect(validateComment('Great piece!')).toBe('');
    expect(validateComment('x'.repeat(LIMITS.commentMax + 1))).toMatch(/1000/);
    expect(validateComment(undefined)).toBe('Comment cannot be empty.');
  });
});

describe('validateImageFile', () => {
  it('accepts supported image types under 5 MB', () => {
    expect(validateImageFile({ name: 'cover.PNG', type: 'image/png', size: 1024 })).toBe('');
    expect(validateImageFile({ name: 'photo.jpeg', type: 'image/jpeg', size: 1024 })).toBe('');
    expect(validateImageFile({ name: 'art.webp', type: 'image/webp', size: 5 * 1024 * 1024 })).toBe('');
  });

  it('rejects missing, wrong-type and oversized files', () => {
    expect(validateImageFile(null)).toBe('Choose an image to upload.');
    expect(validateImageFile({ name: 'evil.svg', type: 'image/svg+xml', size: 100 })).toMatch(/JPEG, PNG and WebP/);
    expect(validateImageFile({ name: 'script.png', type: 'text/html', size: 10 })).toMatch(/JPEG, PNG and WebP/);
    expect(validateImageFile({ name: 'huge.jpg', type: 'image/jpeg', size: 5 * 1024 * 1024 + 1 })).toMatch(/5 MB/);
  });
});
