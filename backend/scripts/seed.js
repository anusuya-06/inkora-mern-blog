'use strict';

/**
 * Idempotent, development-only seed script for Inkora.
 *
 * - Creates four fictional demo authors, sixteen original stories and their
 *   comments in the database referenced by MONGO_URL.
 * - Matches existing records by natural keys (author email, post title +
 *   author, exact comment) and NEVER updates or overwrites records that
 *   already exist. Running the script twice reports zero new inserts.
 * - Refuses to run when NODE_ENV=production.
 *
 * Usage: npm run seed
 */

const mongoose = require('mongoose');
const config = require('../config/env');
const { connectDatabase, disconnectDatabase, databaseName } = require('../config/database');
const { imageExists } = require('../utils/files');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { DEMO_PASSWORD, authors, posts } = require('./seed-data');

async function runSeed({ mongoUrl, nodeEnv = config.nodeEnv, quiet = false, password = DEMO_PASSWORD } = {}) {
  if (nodeEnv === 'production') {
    throw new Error('Seeding is disabled in production. Demo accounts are for local development only.');
  }
  const targetUrl = mongoUrl || config.mongoUrl;
  if (!targetUrl) throw new Error('No MongoDB connection string supplied for seeding.');

  const log = quiet ? () => {} : (...args) => console.log(...args);

  for (const author of authors) {
    if (!imageExists(author.profilePicture)) {
      throw new Error(`Missing avatar artwork ${author.profilePicture}. Run "node scripts/generate-artwork.js" first.`);
    }
  }
  for (const item of posts) {
    if (!imageExists(item.photo)) {
      throw new Error(`Missing cover artwork ${item.photo}. Run "node scripts/generate-artwork.js" first.`);
    }
  }

  const stats = {
    usersCreated: 0,
    usersSkipped: 0,
    postsCreated: 0,
    postsSkipped: 0,
    commentsCreated: 0,
    commentsSkipped: 0,
  };

  const openedHere = mongoose.connection.readyState === 0;
  if (openedHere) await connectDatabase(targetUrl);

  try {
    const userByKey = new Map();

    for (const author of authors) {
      let user = await User.findOne({ email: author.email });
      if (user) {
        stats.usersSkipped += 1;
        log(`  = author ${author.username} already exists — left untouched`);
      } else {
        user = await User.create({
          username: author.username,
          email: author.email,
          password,
          profilePicture: author.profilePicture,
          bio: author.bio,
        });
        stats.usersCreated += 1;
        log(`  + author ${author.username}`);
      }
      userByKey.set(author.key, user);
    }

    for (const item of posts) {
      const author = userByKey.get(item.author);
      let post = await Post.findOne({ title: item.title, userId: author._id });

      if (post) {
        stats.postsSkipped += 1;
        log(`  = story "${item.title}" already exists — left untouched`);
      } else {
        const publishedAt = new Date(item.publishedAt);
        post = new Post({
          title: item.title,
          desc: item.desc,
          photo: item.photo,
          userId: author._id,
          categories: item.categories,
        });
        post.createdAt = publishedAt;
        post.updatedAt = publishedAt;
        await post.save({ timestamps: false });
        stats.postsCreated += 1;
        log(`  + story "${item.title}"`);
      }

      for (const seedComment of item.comments || []) {
        const commentAuthor = userByKey.get(seedComment.author);
        const existingComment = await Comment.findOne({
          postId: post._id,
          userId: commentAuthor._id,
          comment: seedComment.text,
        });
        if (existingComment) {
          stats.commentsSkipped += 1;
          continue;
        }
        const createdAt = new Date(new Date(item.publishedAt).getTime() + seedComment.hoursAfter * 60 * 60 * 1000);
        const comment = new Comment({
          comment: seedComment.text,
          userId: commentAuthor._id,
          postId: post._id,
        });
        comment.createdAt = createdAt;
        comment.updatedAt = createdAt;
        await comment.save({ timestamps: false });
        stats.commentsCreated += 1;
      }
    }

    const totals = {
      users: await User.countDocuments({ email: { $regex: '@inkora\\.demo$' } }),
      posts: await Post.countDocuments({ userId: { $in: [...userByKey.values()].map((user) => user._id) } }),
      comments: await Comment.countDocuments({ userId: { $in: [...userByKey.values()].map((user) => user._id) } }),
    };

    return { ...stats, totals };
  } finally {
    if (openedHere) await disconnectDatabase();
  }
}

async function main() {
  console.log(`[seed] Database: ${databaseName(config.mongoUrl)} (environment: ${config.nodeEnv})`);
  const result = await runSeed();
  console.log('[seed] Summary');
  console.log(`  Authors : ${result.usersCreated} created, ${result.usersSkipped} already existed`);
  console.log(`  Stories : ${result.postsCreated} created, ${result.postsSkipped} already existed`);
  console.log(`  Comments: ${result.commentsCreated} created, ${result.commentsSkipped} already existed`);
  console.log(`  Totals in seed dataset → authors: ${result.totals.users}, stories: ${result.totals.posts}, comments: ${result.totals.comments}`);
  console.log('[seed] Demo author accounts (development only):');
  for (const author of authors) {
    console.log(`  - ${author.email} / ${DEMO_PASSWORD}`);
  }
  console.log('[seed] Done. Existing records were not modified.');
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('[seed] Failed:', error.message);
      process.exit(1);
    });
}

module.exports = { runSeed };
