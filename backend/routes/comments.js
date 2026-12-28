'use strict';

const express = require('express');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { isValidObjectId, validateCommentInput } = require('../utils/validation');
const { verifyToken } = require('../middleware/verifyToken');

const router = express.Router();
const COMMENT_AUTHOR_FIELDS = 'username profilePicture';

function requireValidCommentId(id) {
  if (!isValidObjectId(id)) throw new AppError('Invalid comment id.', 400);
}

// POST /api/comments/create — authenticated users comment on an existing post
router.post(
  '/create',
  verifyToken,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const { errors, value } = validateCommentInput(body, 'comment');
    if (errors.length > 0) {
      throw new AppError('Please fix the highlighted fields and try again.', 422, errors);
    }

    if (!isValidObjectId(body.postId)) {
      throw new AppError('A valid post id is required to add a comment.', 422, [
        { field: 'postId', message: 'A valid post id is required.' },
      ]);
    }

    const postExists = await Post.exists({ _id: body.postId });
    if (!postExists) throw new AppError('Post not found.', 404);

    const comment = await Comment.create({
      comment: value,
      userId: req.user._id,
      postId: body.postId,
    });
    await comment.populate('userId', COMMENT_AUTHOR_FIELDS);

    res.status(201).json({
      message: 'Comment added successfully.',
      comment: comment.toJSON(),
    });
  }),
);

// GET /api/comments/post/:postId — comments for one post, newest first
router.get(
  '/post/:postId',
  asyncHandler(async (req, res) => {
    const { postId } = req.params;
    if (!isValidObjectId(postId)) throw new AppError('Invalid post id.', 400);

    const postExists = await Post.exists({ _id: postId });
    if (!postExists) throw new AppError('Post not found.', 404);

    const comments = await Comment.find({ postId })
      .sort({ createdAt: -1, _id: -1 })
      .populate('userId', COMMENT_AUTHOR_FIELDS);

    res.json({ comments: comments.map((comment) => comment.toJSON()), total: comments.length });
  }),
);

// PUT /api/comments/:id — only the comment author can edit the text
router.put(
  '/:id',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    requireValidCommentId(id);

    const comment = await Comment.findById(id);
    if (!comment) throw new AppError('Comment not found.', 404);

    if (comment.userId.toString() !== req.user._id.toString()) {
      throw new AppError('You can only edit your own comments.', 403);
    }

    const { errors, value } = validateCommentInput(req.body || {}, 'comment');
    if (errors.length > 0) {
      throw new AppError('Please fix the highlighted fields and try again.', 422, errors);
    }

    comment.comment = value;
    await comment.save();
    await comment.populate('userId', COMMENT_AUTHOR_FIELDS);

    res.json({ message: 'Comment updated successfully.', comment: comment.toJSON() });
  }),
);

// DELETE /api/comments/:id — allowed for the comment author or the post author
router.delete(
  '/:id',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    requireValidCommentId(id);

    const comment = await Comment.findById(id);
    if (!comment) throw new AppError('Comment not found.', 404);

    const isCommentAuthor = comment.userId.toString() === req.user._id.toString();
    let isPostAuthor = false;
    if (!isCommentAuthor) {
      const post = await Post.findById(comment.postId).select('userId').lean();
      isPostAuthor = Boolean(post && post.userId.toString() === req.user._id.toString());
    }

    if (!isCommentAuthor && !isPostAuthor) {
      throw new AppError('You can only delete your own comments or comments on your own posts.', 403);
    }

    await Comment.deleteOne({ _id: comment._id });
    res.json({ message: 'Comment deleted successfully.', id: comment._id.toString() });
  }),
);

module.exports = router;
