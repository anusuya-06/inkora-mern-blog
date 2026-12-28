'use strict';

const mongoose = require('mongoose');
const { LIMITS } = require('../utils/constants');

function cleanJson(_doc, ret) {
  delete ret.__v;
  return ret;
}

const commentSchema = new mongoose.Schema(
  {
    comment: {
      type: String,
      required: [true, 'Comment cannot be empty.'],
      trim: true,
      minlength: [LIMITS.commentMin, 'Comment cannot be empty.'],
      maxlength: [LIMITS.commentMax, `Comment must not exceed ${LIMITS.commentMax} characters.`],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'A comment author is required.'],
      index: true,
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: [true, 'A post is required for every comment.'],
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJson },
    toObject: { transform: cleanJson },
  },
);

// Primary read pattern: every comment for one post, newest first.
commentSchema.index({ postId: 1, createdAt: -1 });
commentSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Comment', commentSchema);
