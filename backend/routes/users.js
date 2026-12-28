'use strict';

const express = require('express');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { DEFAULT_AVATAR } = require('../utils/constants');
const { imageExists, removeUploadedImage } = require('../utils/files');
const {
  isValidObjectId,
  validateProfileUpdate,
} = require('../utils/validation');
const {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
} = require('../utils/tokens');
const { verifyToken, attachUser } = require('../middleware/verifyToken');

const router = express.Router();

function requireValidId(id) {
  if (!isValidObjectId(id)) throw new AppError('Invalid user id.', 400);
}

// GET /api/users/:id — public profile. Email is only returned to the owner.
router.get(
  '/:id',
  attachUser,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    requireValidId(id);

    const user = await User.findById(id);
    if (!user) throw new AppError('User not found.', 404);

    const postCount = await Post.countDocuments({ userId: user._id });
    const isOwner = Boolean(req.user && req.user._id.equals(user._id));

    const payload = user.toJSON();
    if (!isOwner) delete payload.email;

    res.json({ user: { ...payload, postCount, isOwner } });
  }),
);

// PUT /api/users/:id — owner-only profile update, password change (optional).
router.put(
  '/:id',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    requireValidId(id);

    if (req.user._id.toString() !== id) {
      throw new AppError('You can only edit your own profile.', 403);
    }

    const result = validateProfileUpdate(req.body || {});
    if (result.errors.length > 0) {
      throw new AppError('Please fix the highlighted fields and try again.', 422, result.errors);
    }

    const user = await User.findById(id).select('+password +tokenVersion');
    if (!user) throw new AppError('User not found.', 404);

    const previousProfilePicture = user.profilePicture;

    if (result.value.username !== undefined && result.value.username !== user.username) {
      const taken = await User.findOne({ username: result.value.username, _id: { $ne: user._id } })
        .select('_id')
        .lean();
      if (taken) {
        throw new AppError('That username is already taken.', 409, [
          { field: 'username', message: 'That username is already taken.' },
        ]);
      }
      user.username = result.value.username;
    }

    if (result.value.bio !== undefined) {
      user.bio = result.value.bio;
    }

    if (result.value.profilePicture !== undefined) {
      const nextPicture = result.value.profilePicture;
      if (nextPicture !== DEFAULT_AVATAR && !imageExists(nextPicture)) {
        throw new AppError('The selected profile picture could not be found. Upload it again.', 422, [
          { field: 'profilePicture', message: 'Profile picture file was not found.' },
        ]);
      }
      user.profilePicture = nextPicture;
    }

    let passwordChanged = false;
    if (result.wantsPasswordChange) {
      const matches = await user.verifyPassword(result.currentPassword);
      if (!matches) {
        throw new AppError('Your current password is incorrect.', 401, [
          { field: 'currentPassword', message: 'Your current password is incorrect.' },
        ]);
      }
      user.password = result.newPassword;
      user.tokenVersion += 1;
      passwordChanged = true;
    }

    await user.save();

    if (
      previousProfilePicture !== user.profilePicture
      && previousProfilePicture.startsWith('/images/uploads/')
    ) {
      await removeUploadedImage(previousProfilePicture);
    }

    if (passwordChanged) {
      // Old tokens are now invalid because tokenVersion changed; re-issue one for this device.
      setAuthCookie(res, signAuthToken(user));
    }

    res.json({
      message: passwordChanged
        ? 'Password updated successfully.'
        : 'Profile updated successfully.',
      user: user.toJSON(),
    });
  }),
);

// DELETE /api/users/:id — owner-only account deletion with password verification.
router.delete(
  '/:id',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    requireValidId(id);

    if (req.user._id.toString() !== id) {
      throw new AppError('You can only delete your own account.', 403);
    }

    const body = req.body || {};
    if (typeof body.password !== 'string' || body.password.length === 0) {
      throw new AppError('Enter your password to confirm account deletion.', 422, [
        { field: 'password', message: 'Password is required.' },
      ]);
    }

    const user = await User.findById(id).select('+password');
    if (!user) throw new AppError('User not found.', 404);

    const matches = await user.verifyPassword(body.password);
    if (!matches) {
      throw new AppError('Password is incorrect. Your account was not deleted.', 401, [
        { field: 'password', message: 'Password is incorrect.' },
      ]);
    }

    // Clean up everything owned by this account in a deliberate order:
    // 1) comments on the user's posts + the user's comments elsewhere
    // 2) the user's posts
    // 3) uploaded images (post covers + profile picture)
    // 4) the user document itself
    const posts = await Post.find({ userId: user._id }).select('_id photo').lean();
    const postIds = posts.map((post) => post._id);

    await Comment.deleteMany({
      $or: [{ postId: { $in: postIds } }, { userId: user._id }],
    });
    await Post.deleteMany({ userId: user._id });
    await Promise.all(posts.map((post) => removeUploadedImage(post.photo)));
    await removeUploadedImage(user.profilePicture);
    await User.deleteOne({ _id: user._id });

    clearAuthCookie(res);
    res.json({
      message: 'Your account and its content have been permanently deleted.',
      deletedPosts: posts.length,
    });
  }),
);

module.exports = router;
