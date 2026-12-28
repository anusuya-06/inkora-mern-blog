'use strict';

const mongoose = require('mongoose');
const { CATEGORIES, DEFAULT_COVER, LIMITS } = require('../utils/constants');

function cleanJson(_doc, ret) {
  delete ret.__v;
  return ret;
}

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required.'],
      trim: true,
      minlength: [LIMITS.titleMin, `Title must be at least ${LIMITS.titleMin} characters.`],
      maxlength: [LIMITS.titleMax, `Title must not exceed ${LIMITS.titleMax} characters.`],
    },
    desc: {
      type: String,
      required: [true, 'Story content is required.'],
      trim: true,
      minlength: [LIMITS.descMin, `Story content must be at least ${LIMITS.descMin} characters.`],
      maxlength: [LIMITS.descMax, `Story content must not exceed ${LIMITS.descMax.toLocaleString('en-US')} characters.`],
    },
    photo: {
      type: String,
      default: DEFAULT_COVER,
      maxlength: [200, 'Cover image path is too long.'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'An author is required.'],
      index: true,
    },
    categories: {
      type: [
        {
          type: String,
          enum: {
            values: CATEGORIES,
            message: '"{VALUE}" is not a supported category.',
          },
        },
      ],
      required: [true, 'At least one category is required.'],
      validate: [
        {
          validator: (value) => Array.isArray(value) && value.length >= 1,
          message: 'At least one category is required.',
        },
        {
          validator: (value) => Array.isArray(value) && value.length <= LIMITS.categoriesMax,
          message: `Choose up to ${LIMITS.categoriesMax} categories.`,
        },
        {
          validator: (value) => Array.isArray(value) && new Set(value).size === value.length,
          message: 'Categories must be unique.',
        },
      ],
    },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJson },
    toObject: { transform: cleanJson },
  },
);

// Supports the default "latest first" listing and author pages.
postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
