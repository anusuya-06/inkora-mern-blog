'use strict';

const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { DEFAULT_AVATAR, LIMITS } = require('../utils/constants');
const { EMAIL_REGEX, USERNAME_REGEX } = require('../utils/validation');

const BCRYPT_ROUNDS = 12;

function removeSensitiveFields(_doc, ret) {
  delete ret.password;
  delete ret.tokenVersion;
  delete ret.__v;
  return ret;
}

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required.'],
      trim: true,
      unique: true,
      minlength: [LIMITS.usernameMin, `Username must be at least ${LIMITS.usernameMin} characters.`],
      maxlength: [LIMITS.usernameMax, `Username must not exceed ${LIMITS.usernameMax} characters.`],
      match: [USERNAME_REGEX, 'Username may only contain letters, numbers and underscores.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: [254, 'Email must not exceed 254 characters.'],
      match: [EMAIL_REGEX, 'Enter a valid email address.'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      select: false,
    },
    profilePicture: {
      type: String,
      default: DEFAULT_AVATAR,
      maxlength: [200, 'Profile picture path is too long.'],
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: [LIMITS.bioMax, `Bio must not exceed ${LIMITS.bioMax} characters.`],
    },
    // Incremented whenever the password changes so previously issued JWTs stop working.
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: removeSensitiveFields },
    toObject: { transform: removeSensitiveFields },
  },
);

// Mongoose 9 runs async middleware as promise-based hooks (no `next` callback).
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
});

userSchema.methods.verifyPassword = function verifyPassword(candidate) {
  if (typeof candidate !== 'string' || typeof this.password !== 'string') {
    return Promise.resolve(false);
  }
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
