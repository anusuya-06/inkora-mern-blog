'use strict';

const express = require('express');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { CATEGORIES, DEFAULT_COVER, LIMITS } = require('../utils/constants');
const { imageExists, removeUploadedImage } = require('../utils/files');
const { isValidObjectId, validatePostInput } = require('../utils/validation');
const { verifyToken } = require('../middleware/verifyToken');

const router = express.Router();
const AUTHOR_FIELDS = 'username profilePicture';

function requireValidId(id) {
  if (!isValidObjectId(id)) throw new AppError('Invalid post id.', 400);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseQueryInteger(value, fallback, min, max) {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

function parsePagination(query) {
  const page = parseQueryInteger(query.page, 1, 1, 100000);
  if (page === null) {
    throw new AppError('Query parameter "page" must be a positive integer.', 400);
  }
  const limit = parseQueryInteger(query.limit, LIMITS.pageSizeDefault, 1, LIMITS.pageSizeMax);
  if (limit === null) {
    throw new AppError(`Query parameter "limit" must be an integer between 1 and ${LIMITS.pageSizeMax}.`, 400);
  }
  return { page, limit, skip: (page - 1) * limit };
}

function parseListFilters(query) {
  const filters = { search: '', category: '', sort: 'latest' };

  if (query.search !== undefined) {
    if (typeof query.search !== 'string') {
      throw new AppError('Query parameter "search" must be a single text value.', 400);
    }
    const search = query.search.trim();
    if (search.length > LIMITS.searchMax) {
      throw new AppError(`Search text must not exceed ${LIMITS.searchMax} characters.`, 400);
    }
    filters.search = search;
  }

  if (query.category !== undefined && query.category !== '') {
    if (typeof query.category !== 'string' || !CATEGORIES.includes(query.category)) {
      throw new AppError('Query parameter "category" is not a supported category.', 400);
    }
    filters.category = query.category;
  }

  if (query.sort !== undefined && query.sort !== '') {
    if (query.sort !== 'latest' && query.sort !== 'oldest') {
      throw new AppError('Query parameter "sort" must be either "latest" or "oldest".', 400);
    }
    filters.sort = query.sort;
  }

  return filters;
}

function buildPostFilter({ search, category }) {
  const filter = {};
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { desc: pattern }, { categories: pattern }];
  }
  if (category) filter.categories = category;
  return filter;
}

/** Adds a commentCount field to each post without storing it in MongoDB. */
async function withCommentCounts(posts) {
  const ids = posts.map((post) => post._id);
  let rows = [];
  if (ids.length > 0) {
    rows = await Comment.aggregate([
      { $match: { postId: { $in: ids } } },
      { $group: { _id: '$postId', count: { $sum: 1 } } },
    ]);
  }
  const counts = new Map(rows.map((row) => [String(row._id), row.count]));
  return posts.map((post) => ({
    ...post.toJSON(),
    commentCount: counts.get(String(post._id)) || 0,
  }));
}

async function listPosts(req, res, baseFilter) {
  const { page, limit, skip } = parsePagination(req.query);
  const filters = parseListFilters(req.query);
  const filter = { ...baseFilter, ...buildPostFilter(filters) };
  const sort = filters.sort === 'oldest' ? { createdAt: 1, _id: 1 } : { createdAt: -1, _id: -1 };

  const [docs, total] = await Promise.all([
    Post.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('userId', AUTHOR_FIELDS),
    Post.countDocuments(filter),
  ]);

  res.json({
    posts: await withCommentCounts(docs),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

// GET /api/posts — latest posts with optional ?search=, ?category=, ?page=, ?limit=, ?sort=
router.get(
  '/',
  asyncHandler(async (req, res) => {
    await listPosts(req, res, {});
  }),
);

// GET /api/posts/user/:userId — every post written by one author
router.get(
  '/user/:userId',
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (!isValidObjectId(userId)) throw new AppError('Invalid user id.', 400);

    const authorExists = await User.exists({ _id: userId });
    if (!authorExists) throw new AppError('Author not found.', 404);

    await listPosts(req, res, { userId });
  }),
);

// GET /api/posts/:id — one post with its author and comment count
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    requireValidId(id);

    const post = await Post.findById(id).populate('userId', AUTHOR_FIELDS);
    if (!post) throw new AppError('Post not found.', 404);

    const [decorated] = await withCommentCounts([post]);
    res.json({ post: decorated });
  }),
);

// POST /api/posts/create — authenticated users publish a story
router.post(
  '/create',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { errors, value } = validatePostInput(req.body || {});
    if (errors.length > 0) {
      throw new AppError('Please fix the highlighted fields and try again.', 422, errors);
    }
    if (value.photo !== DEFAULT_COVER && !imageExists(value.photo)) {
      throw new AppError('The selected cover image could not be found. Please upload it again.', 422, [
        { field: 'photo', message: 'Cover image not found.' },
      ]);
    }

    const post = await Post.create({
      title: value.title,
      desc: value.desc,
      categories: value.categories,
      photo: value.photo,
      userId: req.user._id,
    });
    await post.populate('userId', AUTHOR_FIELDS);

    res.status(201).json({
      message: 'Story published successfully.',
      post: { ...post.toJSON(), commentCount: 0 },
    });
  }),
);

// PUT /api/posts/:id — only the author can edit, and only through verified fields
router.put(
  '/:id',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    requireValidId(id);

    const post = await Post.findById(id);
    if (!post) throw new AppError('Post not found.', 404);

    if (post.userId.toString() !== req.user._id.toString()) {
      throw new AppError('You can only edit your own posts.', 403);
    }

    const { errors, value } = validatePostInput(req.body || {});
    if (errors.length > 0) {
      throw new AppError('Please fix the highlighted fields and try again.', 422, errors);
    }
    if (value.photo !== DEFAULT_COVER && !imageExists(value.photo)) {
      throw new AppError('The selected cover image could not be found. Please upload it again.', 422, [
        { field: 'photo', message: 'Cover image not found.' },
      ]);
    }

    const previousPhoto = post.photo;
    post.title = value.title;
    post.desc = value.desc;
    post.categories = value.categories;
    post.photo = value.photo;
    await post.save();

    if (previousPhoto !== post.photo && previousPhoto.startsWith('/images/uploads/')) {
      await removeUploadedImage(previousPhoto);
    }

    await post.populate('userId', AUTHOR_FIELDS);
    const [decorated] = await withCommentCounts([post]);

    res.json({ message: 'Story updated successfully.', post: decorated });
  }),
);

// DELETE /api/posts/:id — author-only; removes comments and the uploaded cover too
router.delete(
  '/:id',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    requireValidId(id);

    const post = await Post.findById(id).select('_id userId photo');
    if (!post) throw new AppError('Post not found.', 404);

    if (post.userId.toString() !== req.user._id.toString()) {
      throw new AppError('You can only delete your own posts.', 403);
    }

    await Comment.deleteMany({ postId: post._id });
    await Post.deleteOne({ _id: post._id });
    if (post.photo.startsWith('/images/uploads/')) {
      await removeUploadedImage(post.photo);
    }

    res.json({ message: 'Story deleted successfully.', id: post._id.toString() });
  }),
);

module.exports = router;
