'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const { resetDatabase } = require('./test-utils');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { runSeed } = require('../scripts/seed');
const { authors, posts } = require('../scripts/seed-data');
const { imageExists } = require('../utils/files');
const { CATEGORIES } = require('../utils/constants');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');

const TEST_URL = process.env.MONGO_URL;

describe('Seed script (idempotency and data integrity)', () => {
  before(async () => {
    await resetDatabase(TEST_URL);
    await connectDatabase(TEST_URL);
  });

  after(async () => {
    await disconnectDatabase();
    await resetDatabase(TEST_URL);
  });

  it('creates the full demo dataset on the first run', async () => {
    const result = await runSeed({ mongoUrl: TEST_URL, quiet: true });
    assert.equal(result.usersCreated, 4);
    assert.equal(result.usersSkipped, 0);
    assert.equal(result.postsCreated, 16);
    assert.equal(result.postsSkipped, 0);
    assert.equal(result.commentsCreated, 48);
    assert.equal(result.commentsSkipped, 0);
    assert.deepEqual(result.totals, { users: 4, posts: 16, comments: 48 });

    assert.equal(await User.countDocuments(), 4);
    assert.equal(await Post.countDocuments(), 16);
    assert.equal(await Comment.countDocuments(), 48);
  });

  it('is idempotent: a second run creates nothing and changes nothing', async () => {
    const beforeCounts = {
      users: await User.countDocuments(),
      posts: await Post.countDocuments(),
      comments: await Comment.countDocuments(),
    };
    const result = await runSeed({ mongoUrl: TEST_URL, quiet: true });
    assert.equal(result.usersCreated, 0);
    assert.equal(result.usersSkipped, 4);
    assert.equal(result.postsCreated, 0);
    assert.equal(result.postsSkipped, 16);
    assert.equal(result.commentsCreated, 0);
    assert.equal(result.commentsSkipped, 48);
    assert.deepEqual(result.totals, { users: 4, posts: 16, comments: 48 });
    assert.deepEqual(
      {
        users: await User.countDocuments(),
        posts: await Post.countDocuments(),
        comments: await Comment.countDocuments(),
      },
      beforeCounts,
    );
  });

  it('produces valid, original content with artwork, authors and cross-author comments', async () => {
    assert.equal(authors.length, 4);
    assert.equal(posts.length, 16);
    assert.equal(new Set(posts.map((post) => post.title)).size, 16, 'titles must be unique');

    const users = await User.find().select('+password');
    const usersById = new Map(users.map((user) => [user._id.toString(), user]));

    for (const user of users) {
      assert.match(user.email, /@inkora\.demo$/);
      assert.match(user.password, /^\$2[aby]\$/, 'demo passwords must be bcrypt hashes');
      assert.ok(user.bio.length > 20);
      assert.equal(imageExists(user.profilePicture), true, `avatar file missing for ${user.username}`);
      const json = user.toJSON();
      assert.equal(json.password, undefined);
    }

    const dbPosts = await Post.find();
    for (const post of dbPosts) {
      const author = usersById.get(post.userId.toString());
      assert.ok(author, 'every post belongs to a seed author');
      assert.ok(post.title.length >= 3 && post.title.length <= 120);
      assert.ok(post.desc.length > 250, 'articles should have meaningful body content');
      assert.ok(post.categories.length >= 1 && post.categories.length <= 5);
      assert.ok(post.categories.every((category) => CATEGORIES.includes(category)));
      assert.equal(imageExists(post.photo), true, `cover file missing for "${post.title}"`);
      assert.ok(new Date(post.createdAt) < new Date(), 'published dates must be in the past');
    }

    const dbComments = await Comment.find();
    assert.equal(dbComments.length, 48);
    for (const post of dbPosts) {
      const forPost = dbComments.filter((comment) => comment.postId.equals(post._id));
      assert.equal(forPost.length, 3, `expected three comments on "${post.title}"`);
      for (const comment of forPost) {
        assert.equal(comment.userId.equals(post.userId), false, 'authors should not comment on their own seeded story');
        assert.ok(comment.comment.length >= 20);
        assert.ok(new Date(comment.createdAt) >= new Date(post.createdAt), 'comments must follow the post date');
      }
    }
  });

  it('never overwrites existing users, posts or comments and recreates only missing seed records', async () => {
    const maya = await User.findOne({ email: 'maya@inkora.demo' });
    maya.bio = 'Custom bio written by a real user — must survive re-seeding.';
    await maya.save();

    const firstPost = await Post.findOne({ title: posts[0].title, userId: maya._id });
    firstPost.desc = 'Custom description edited after seeding — the seed script must not overwrite it.';
    await firstPost.save();

    const removedComment = await Comment.findOne({ comment: posts[0].comments[0].text });
    await Comment.deleteOne({ _id: removedComment._id });

    // Real user data that has nothing to do with the seed dataset.
    const realUser = await User.create({
      username: 'real_reader',
      email: 'real.reader@example.com',
      password: 'RealReaderPass!2026',
    });
    const realPost = await Post.create({
      title: 'A Real User Story That Must Survive Seeding',
      desc: 'This article was written by a real registered user and is not part of the demo content in any way. '.repeat(2),
      categories: ['Technology'],
      userId: realUser._id,
    });

    const result = await runSeed({ mongoUrl: TEST_URL, quiet: true });
    assert.equal(result.usersCreated, 0);
    assert.equal(result.postsCreated, 0);
    assert.equal(result.commentsCreated, 1, 'only the removed seed comment should be recreated');
    assert.equal(result.commentsSkipped, 47);
    assert.deepEqual(result.totals, { users: 4, posts: 16, comments: 48 });

    const mayaAfter = await User.findById(maya._id);
    assert.equal(mayaAfter.bio, 'Custom bio written by a real user — must survive re-seeding.');
    const postAfter = await Post.findById(firstPost._id);
    assert.equal(postAfter.desc.startsWith('Custom description'), true, 'edited description must be preserved');

    assert.ok(await User.findById(realUser._id), 'real user must still exist');
    assert.ok(await Post.findById(realPost._id), 'real post must still exist');
    assert.equal(await Comment.countDocuments(), 48);
    assert.equal(await User.countDocuments(), 5);
    assert.equal(await Post.countDocuments(), 17);

    // Cleanup the real user's data so totals remain predictable.
    await Post.deleteOne({ _id: realPost._id });
    await User.deleteOne({ _id: realUser._id });
  });

  it('refuses to run in production and resetDatabase refuses non-test databases', async () => {
    await assert.rejects(
      () => runSeed({ mongoUrl: TEST_URL, nodeEnv: 'production', quiet: true }),
      /disabled in production/,
    );
    await assert.rejects(
      () => resetDatabase('mongodb://127.0.0.1:27017/inkora'),
      /Refusing to drop database/,
    );
    await assert.rejects(
      () => resetDatabase('mongodb://127.0.0.1:27017/inkora_dev'),
      /Refusing to drop database/,
    );
    await assert.rejects(
      () => resetDatabase('mongodb://127.0.0.1:27017/inkora_e2e_backup'),
      /Refusing to drop database/,
    );
    await assert.rejects(() => resetDatabase(), /connection string is required/);
  });
});
