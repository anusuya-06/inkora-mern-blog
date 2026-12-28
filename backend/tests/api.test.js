'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const {
  TestClient,
  startTestServer,
  stopServer,
  resetDatabase,
  uploadFixtures,
  listUploads,
  uploadExists,
} = require('./test-utils');

const { disconnectDatabase } = require('../config/database');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');

const UPLOADS_DIR = path.resolve(__dirname, '..', 'images', 'uploads');
const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';
const LONG_TEXT = 'This is a sufficiently long story body used by the automated test suite to exercise validation. '.repeat(2);

function fieldNames(result) {
  return (result.data.errors || []).map((item) => item.field);
}

describe('Inkora REST API', () => {
  let server;
  let baseUrl;
  let uploadsBeforeSuite = [];

  const state = {};

  function newClient() {
    return new TestClient(baseUrl);
  }

  before(async () => {
    uploadsBeforeSuite = listUploads();
    await resetDatabase(process.env.MONGO_URL);
    const started = await startTestServer();
    server = started.server;
    baseUrl = started.baseUrl;

    state.alice = newClient();
    state.bob = newClient();
    state.guest = newClient();
    state.alicePassword = 'Passw0rd!2026';
    state.bobPassword = 'Passw0rd!2026';
  });

  after(async () => {
    if (server) await stopServer(server);
    await disconnectDatabase();
    await resetDatabase(process.env.MONGO_URL);
    // Remove any files uploaded during the test run so images/uploads stays clean.
    for (const name of listUploads()) {
      if (!uploadsBeforeSuite.includes(name)) {
        fs.rmSync(path.join(UPLOADS_DIR, name), { force: true });
      }
    }
  });

  // -------------------------------------------------------------------------
  describe('Platform, security headers, CORS and CSRF', () => {
    it('GET /api/health reports the API and database as healthy', async () => {
      const res = await state.guest.get('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.data.status, 'ok');
      assert.equal(res.data.database, 'connected');
      assert.equal(res.data.environment, 'test');
      assert.ok(res.data.timestamp);
      assert.equal(typeof res.data.uptime, 'number');
    });

    it('returns a consistent JSON 404 for unknown API routes', async () => {
      const res = await state.guest.get('/api/does-not-exist');
      assert.equal(res.status, 404);
      assert.match(res.data.message, /Route not found/);
    });

    it('sets basic security headers including a Content-Security-Policy', async () => {
      const res = await state.guest.get('/api/health');
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.ok(res.headers.get('content-security-policy'));
      assert.equal(res.headers.get('x-powered-by'), null);
    });

    it('allows CORS only for configured client origins', async () => {
      const allowed = await state.guest.get('/api/health', { headers: { Origin: 'http://localhost:5173' } });
      assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
      assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');

      const blocked = await state.guest.get('/api/health', { headers: { Origin: 'https://evil.example' } });
      assert.equal(blocked.headers.get('access-control-allow-origin'), null);
    });

    it('rejects state-changing requests that do not carry a matching CSRF token', async () => {
      const res = await state.guest.post('/api/posts/create', { title: 'No token' }, { includeCsrf: false });
      assert.equal(res.status, 403);
      assert.match(res.data.message, /security token/i);

      const wrongToken = await state.guest.post('/api/auth/logout', {}, { includeCsrf: false, headers: { 'X-CSRF-Token': 'f'.repeat(64) } });
      assert.equal(wrongToken.status, 403);
    });

    it('issues a CSRF token endpoint and blocks untrusted browser origins', async () => {
      const csrf = await state.guest.get('/api/auth/csrf');
      assert.equal(csrf.status, 200);
      assert.match(csrf.data.csrfToken, /^[a-f0-9]{64}$/);

      const evil = await state.guest.post(
        '/api/auth/login',
        { email: 'nobody@example.com', password: 'whatever' },
        { includeCsrf: false, headers: { Origin: 'https://evil.example' } },
      );
      assert.equal(evil.status, 403);
      assert.match(evil.data.message, /origin is not allowed/i);
    });

    it('rejects NoSQL operator injection payloads', async () => {
      const client = newClient();
      await client.refreshCsrf();
      const res = await client.post('/api/auth/login', { email: { $ne: null }, password: { $ne: null } });
      assert.equal(res.status, 400);
      assert.match(res.data.message, /unsupported keys or operators/i);

      const nested = await client.post('/api/auth/login', { email: 'a@b.com', password: 'x', $where: '1 === 1' });
      assert.equal(nested.status, 400);
    });

    it('returns a JSON 400 for malformed JSON bodies', async () => {
      const res = await state.guest.post('/api/auth/login', undefined, {
        rawBody: '{"email": "broken"',
        headers: { 'Content-Type': 'application/json' },
      });
      assert.equal(res.status, 400);
      assert.match(res.data.message, /invalid JSON/i);
    });
  });

  // -------------------------------------------------------------------------
  describe('Authentication', () => {
    it('validates registration input and reports field-level errors', async () => {
      const res = await state.alice.post('/api/auth/register', {
        username: 'a',
        email: 'not-an-email',
        password: 'short',
      });
      assert.equal(res.status, 422);
      assert.deepEqual(fieldNames(res).sort(), ['email', 'password', 'username']);
      assert.equal(state.alice.getCookie('inkora_token'), undefined);
      assert.equal(await User.countDocuments(), 0);
    });

    it('registers a user, sets an httpOnly JWT cookie and never exposes sensitive fields', async () => {
      const res = await state.alice.post('/api/auth/register', {
        username: 'alice_writes',
        email: 'Alice@Example.com',
        password: state.alicePassword,
      });
      assert.equal(res.status, 201);
      assert.equal(res.data.user.username, 'alice_writes');
      assert.equal(res.data.user.email, 'alice@example.com');
      assert.equal(res.data.user.profilePicture, '/images/avatars/default.svg');
      assert.equal(res.data.user.password, undefined);
      assert.equal(res.data.user.tokenVersion, undefined);
      assert.equal(JSON.stringify(res.data).includes('$2b$'), false);
      assert.equal(JSON.stringify(res.data).includes('password'), false);

      state.aliceId = res.data.user._id;
      const token = state.alice.getCookie('inkora_token');
      assert.ok(token);
      assert.equal(JSON.stringify(res.data).includes(token), false, 'JWT must never appear in the response body');

      const setCookies = res.headers.getSetCookie();
      const authCookie = setCookies.find((entry) => entry.startsWith('inkora_token='));
      assert.ok(authCookie);
      assert.match(authCookie, /HttpOnly/i);
      assert.match(authCookie, /SameSite=Lax/i);
      assert.match(authCookie, /Path=\//i);

      const stored = await User.findOne({ email: 'alice@example.com' }).select('+password +tokenVersion');
      assert.ok(stored);
      assert.notEqual(stored.password, state.alicePassword);
      assert.match(stored.password, /^\$2[aby]\$/);
      assert.equal(await bcrypt.compare(state.alicePassword, stored.password), true);
      assert.equal(stored.tokenVersion, 0);
    });

    it('prevents duplicate emails (case-insensitive) and duplicate usernames', async () => {
      const dupEmail = await newClient().post('/api/auth/register', {
        username: 'alice_other',
        email: 'ALICE@example.com',
        password: 'AnotherPass!2026',
      });
      assert.equal(dupEmail.status, 409);
      assert.match(dupEmail.data.message, /email already exists/i);

      const dupUsername = await newClient().post('/api/auth/register', {
        username: 'alice_writes',
        email: 'other@example.com',
        password: 'AnotherPass!2026',
      });
      assert.equal(dupUsername.status, 409);
      assert.match(dupUsername.data.message, /username is already taken/i);
      assert.equal(await User.countDocuments(), 1);
    });

    it('GET /api/auth/refetch returns the current user only with a valid cookie', async () => {
      const withCookie = await state.alice.get('/api/auth/refetch');
      assert.equal(withCookie.status, 200);
      assert.equal(withCookie.data.user.username, 'alice_writes');
      assert.equal(withCookie.data.user.password, undefined);

      const withoutCookie = await newClient().get('/api/auth/refetch');
      assert.equal(withoutCookie.status, 401);

      const tampered = newClient();
      const token = state.alice.getCookie('inkora_token');
      tampered.cookies.set('inkora_token', `${token.slice(0, -4)}abcd`);
      const bad = await tampered.get('/api/auth/refetch');
      assert.equal(bad.status, 401);
    });

    it('logs in with correct credentials and rejects wrong ones with a generic message', async () => {
      const client = newClient();
      const missing = await client.post('/api/auth/login', {});
      assert.equal(missing.status, 422);

      const wrongPassword = await client.post('/api/auth/login', { email: 'alice@example.com', password: 'WrongPass!2026' });
      assert.equal(wrongPassword.status, 401);
      assert.equal(wrongPassword.data.message, 'Invalid email or password.');

      const unknownEmail = await client.post('/api/auth/login', { email: 'nobody@example.com', password: 'WrongPass!2026' });
      assert.equal(unknownEmail.status, 401);
      assert.equal(unknownEmail.data.message, 'Invalid email or password.');
      assert.equal(client.getCookie('inkora_token'), undefined);

      const success = await client.post('/api/auth/login', { email: 'ALICE@example.com', password: state.alicePassword });
      assert.equal(success.status, 200);
      assert.equal(success.data.user.email, 'alice@example.com');
      assert.ok(client.getCookie('inkora_token'));
    });

    it('logs out by clearing the auth cookie', async () => {
      const client = newClient();
      await client.post('/api/auth/login', { email: 'alice@example.com', password: state.alicePassword });
      assert.ok(client.getCookie('inkora_token'));

      const logout = await client.post('/api/auth/logout');
      assert.equal(logout.status, 200);
      assert.equal(client.getCookie('inkora_token'), undefined);

      const after = await client.get('/api/auth/refetch');
      assert.equal(after.status, 401);
    });
  });

  // -------------------------------------------------------------------------
  describe('Uploads (Multer)', () => {
    it('requires authentication before accepting any file', async () => {
      const before = listUploads().length;
      const file = uploadFixtures.PNG_1X1;
      const anonymous = newClient();
      const res = await anonymous.upload('/api/upload', { buffer: file, filename: 'anonymous.png', contentType: 'image/png' });
      assert.equal(res.status, 401);
      assert.equal(listUploads().length, before);
    });

    it('stores valid PNG, JPEG and WebP images with safe generated names and serves them', async () => {
      const png = await state.alice.upload('/api/upload', { buffer: uploadFixtures.PNG_1X1, filename: 'cover.png', contentType: 'image/png' });
      assert.equal(png.status, 201);
      assert.match(png.data.image.url, /^\/images\/uploads\/img-\d+-[a-f0-9]{24}\.png$/);
      assert.equal(png.data.image.size, uploadFixtures.PNG_1X1.length);
      assert.equal(uploadExists(png.data.image.url), true);
      state.pngUpload = png.data.image;

      const served = await fetch(`${baseUrl}${png.data.image.url}`);
      assert.equal(served.status, 200);
      assert.match(served.headers.get('content-type'), /image\/png/);
      const servedBytes = Buffer.from(await served.arrayBuffer());
      assert.deepEqual(servedBytes, uploadFixtures.PNG_1X1);

      const jpg = await state.alice.upload('/api/upload', { buffer: uploadFixtures.JPEG_SAMPLE, filename: 'photo.jpg', contentType: 'image/jpeg' });
      assert.equal(jpg.status, 201);
      assert.match(jpg.data.image.url, /\.jpg$/);
      state.jpegUpload = jpg.data.image;

      const webp = await state.alice.upload('/api/upload', { buffer: uploadFixtures.WEBP_SAMPLE, filename: 'graphic.webp', contentType: 'image/webp' });
      assert.equal(webp.status, 201);
      assert.match(webp.data.image.url, /\.webp$/);
      state.webpUpload = webp.data.image;
    });

    it('rejects files whose contents do not match a real image (fake MIME type)', async () => {
      const before = listUploads().length;
      const fakePng = await state.alice.upload('/api/upload', {
        buffer: Buffer.from('This is definitely not a PNG file, just plain text.'),
        filename: 'innocent.png',
        contentType: 'image/png',
      });
      assert.equal(fakePng.status, 400);
      assert.match(fakePng.data.message, /not a valid image/i);

      const htmlAsPng = await state.alice.upload('/api/upload', {
        buffer: Buffer.from('<html><script>alert(1)</script></html>'),
        filename: 'page.png',
        contentType: 'image/png',
      });
      assert.equal(htmlAsPng.status, 400);
      assert.equal(listUploads().length, before, 'invalid uploads must not stay on disk');
    });

    it('rejects unsupported MIME types and mismatched / dangerous extensions', async () => {
      const before = listUploads().length;

      const gifBytes = Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;', 'binary');
      const gif = await state.alice.upload('/api/upload', { buffer: gifBytes, filename: 'animation.gif', contentType: 'image/gif' });
      assert.equal(gif.status, 400);
      assert.match(gif.data.message, /Only JPEG, PNG and WebP/i);

      const text = await state.alice.upload('/api/upload', { buffer: Buffer.from('hello'), filename: 'notes.txt', contentType: 'text/plain' });
      assert.equal(text.status, 400);

      const exe = await state.alice.upload('/api/upload', { buffer: uploadFixtures.PNG_1X1, filename: 'cover.exe', contentType: 'image/png' });
      assert.equal(exe.status, 400);
      assert.match(exe.data.message, /extension/i);

      const doubleExtension = await state.alice.upload('/api/upload', { buffer: uploadFixtures.PNG_1X1, filename: 'cover.png.html', contentType: 'image/png' });
      assert.equal(doubleExtension.status, 400);

      assert.equal(listUploads().length, before);
    });

    it('rejects oversized uploads (over 5 MB) and wrong or missing file fields', async () => {
      const before = listUploads().length;

      const oversized = Buffer.alloc(5 * 1024 * 1024 + 128, 0);
      uploadFixtures.PNG_1X1.copy(oversized, 0, 0, 16);
      const big = await state.alice.upload('/api/upload', { buffer: oversized, filename: 'huge.png', contentType: 'image/png' });
      assert.equal(big.status, 413);
      assert.match(big.data.message, /5 MB/);

      const wrongField = await state.alice.upload('/api/upload', {
        buffer: uploadFixtures.PNG_1X1,
        filename: 'cover.png',
        contentType: 'image/png',
        field: 'file',
      });
      assert.equal(wrongField.status, 400);
      assert.match(wrongField.data.message, /"image"/);

      if (!state.alice.csrfToken) await state.alice.refreshCsrf();
      const emptyForm = new FormData();
      const headers = { Cookie: state.alice.cookieHeader(), 'X-CSRF-Token': state.alice.csrfToken };
      const noFileResponse = await fetch(`${baseUrl}/api/upload`, { method: 'POST', headers, body: emptyForm });
      assert.equal(noFileResponse.status, 400);
      const noFileBody = await noFileResponse.json();
      assert.match(noFileBody.message, /choose an image/i);

      assert.equal(listUploads().length, before);
    });

    it('ignores traversal attempts in the original filename and never serves files outside uploads', async () => {
      const traversal = await state.alice.upload('/api/upload', {
        buffer: uploadFixtures.PNG_1X1,
        filename: '../../evil.png',
        contentType: 'image/png',
      });
      assert.equal(traversal.status, 201);
      assert.match(traversal.data.image.url, /^\/images\/uploads\/img-[a-z0-9-]+\.png$/);
      assert.equal(traversal.data.image.url.includes('..'), false);
      assert.equal(uploadExists(traversal.data.image.url), true);
      state.traversalUpload = traversal.data.image;

      const escaped = await fetch(`${baseUrl}/images/..%2f..%2fbackend%2f.env`);
      assert.notEqual(escaped.status, 200);
      const escapedText = await escaped.text();
      assert.equal(escapedText.includes('JWT_SECRET'), false);
    });
  });

  // -------------------------------------------------------------------------
  describe('Profiles and account settings', () => {
    it('shows a public profile without email, and adds email + owner flag for the owner', async () => {
      const publicView = await state.guest.get(`/api/users/${state.aliceId}`);
      assert.equal(publicView.status, 200);
      assert.equal(publicView.data.user.username, 'alice_writes');
      assert.equal(publicView.data.user.email, undefined);
      assert.equal(publicView.data.user.isOwner, false);
      assert.equal(publicView.data.user.postCount, 0);
      assert.equal(publicView.data.user.password, undefined);

      const ownerView = await state.alice.get(`/api/users/${state.aliceId}`);
      assert.equal(ownerView.status, 200);
      assert.equal(ownerView.data.user.email, 'alice@example.com');
      assert.equal(ownerView.data.user.isOwner, true);

      assert.equal((await state.guest.get('/api/users/not-an-id')).status, 400);
      assert.equal((await state.guest.get(`/api/users/${UNKNOWN_ID}`)).status, 404);
    });

    it('registers a second user and blocks cross-user profile edits', async () => {
      const res = await state.bob.post('/api/auth/register', {
        username: 'bob_reads',
        email: 'bob@example.com',
        password: state.bobPassword,
      });
      assert.equal(res.status, 201);
      state.bobId = res.data.user._id;

      const forbidden = await state.bob.put(`/api/users/${state.aliceId}`, { bio: 'Hijacked bio' });
      assert.equal(forbidden.status, 403);
      const unauthenticated = await newClient().put(`/api/users/${state.aliceId}`, { bio: 'No auth' });
      assert.equal(unauthenticated.status, 401);

      const aliceOnBob = await state.alice.get(`/api/users/${state.bobId}`);
      assert.equal(aliceOnBob.data.user.email, undefined);
      assert.equal(aliceOnBob.data.user.isOwner, false);
    });

    it('lets the owner update username, bio and profile picture safely', async () => {
      const update = await state.alice.put(`/api/users/${state.aliceId}`, {
        bio: 'Writing about web APIs, databases and developer experience.',
      });
      assert.equal(update.status, 200);
      assert.equal(update.data.user.bio, 'Writing about web APIs, databases and developer experience.');

      const tooLong = await state.alice.put(`/api/users/${state.aliceId}`, { bio: 'x'.repeat(301) });
      assert.equal(tooLong.status, 422);
      assert.ok(fieldNames(tooLong).includes('bio'));

      const taken = await state.alice.put(`/api/users/${state.aliceId}`, { username: 'bob_reads' });
      assert.equal(taken.status, 409);

      const empty = await state.alice.put(`/api/users/${state.aliceId}`, {});
      assert.equal(empty.status, 422);

      // Upload a dedicated avatar image, use it, then reset to the default avatar.
      const avatar = await state.alice.upload('/api/upload', { buffer: uploadFixtures.PNG_1X1, filename: 'avatar.png', contentType: 'image/png' });
      assert.equal(avatar.status, 201);
      state.avatarUpload = avatar.data.image;
      assert.equal(uploadExists(state.avatarUpload.url), true);

      const withAvatar = await state.alice.put(`/api/users/${state.aliceId}`, { profilePicture: state.avatarUpload.url });
      assert.equal(withAvatar.status, 200);
      assert.equal(withAvatar.data.user.profilePicture, state.avatarUpload.url);

      const resetAvatar = await state.alice.put(`/api/users/${state.aliceId}`, { profilePicture: '' });
      assert.equal(resetAvatar.status, 200);
      assert.equal(resetAvatar.data.user.profilePicture, '/images/avatars/default.svg');
      assert.equal(uploadExists(state.avatarUpload.url), false, 'replaced uploaded avatar should be cleaned up');

      const badPath = await state.alice.put(`/api/users/${state.aliceId}`, { profilePicture: 'https://evil.example/avatar.png' });
      assert.equal(badPath.status, 422);
      const missingFile = await state.alice.put(`/api/users/${state.aliceId}`, { profilePicture: '/images/uploads/img-0-000000000000000000000000.png' });
      assert.equal(missingFile.status, 422);
    });

    it('changes the password only with the correct current password and invalidates older tokens', async () => {
      const oldTokenClient = newClient();
      oldTokenClient.cookies.set('inkora_token', state.alice.getCookie('inkora_token'));
      assert.equal((await oldTokenClient.get('/api/auth/refetch')).status, 200);

      const wrongCurrent = await state.alice.put(`/api/users/${state.aliceId}`, {
        currentPassword: 'NotThePassword!2026',
        newPassword: 'NewPassw0rd!2026',
      });
      assert.equal(wrongCurrent.status, 401);
      assert.ok(fieldNames(wrongCurrent).includes('currentPassword'));

      const missingNew = await state.alice.put(`/api/users/${state.aliceId}`, { currentPassword: state.alicePassword });
      assert.equal(missingNew.status, 422);
      assert.ok(fieldNames(missingNew).includes('newPassword'));

      const samePassword = await state.alice.put(`/api/users/${state.aliceId}`, {
        currentPassword: state.alicePassword,
        newPassword: state.alicePassword,
      });
      assert.equal(samePassword.status, 422);
      assert.ok(fieldNames(samePassword).includes('newPassword'));

      const weak = await state.alice.put(`/api/users/${state.aliceId}`, {
        currentPassword: state.alicePassword,
        newPassword: 'short',
      });
      assert.equal(weak.status, 422);

      const oldToken = state.alice.getCookie('inkora_token');
      const changed = await state.alice.put(`/api/users/${state.aliceId}`, {
        currentPassword: state.alicePassword,
        newPassword: 'NewPassw0rd!2026',
      });
      assert.equal(changed.status, 200);
      assert.match(changed.data.message, /Password updated/i);
      const newToken = state.alice.getCookie('inkora_token');
      assert.ok(newToken);
      assert.notEqual(newToken, oldToken, 'a fresh JWT should be issued after a password change');
      state.alicePassword = 'NewPassw0rd!2026';

      // The old token (pre-change) must no longer be accepted.
      assert.equal((await oldTokenClient.get('/api/auth/refetch')).status, 401);
      // The current client keeps working with its refreshed cookie.
      assert.equal((await state.alice.get('/api/auth/refetch')).status, 200);

      const loginOld = newClient();
      assert.equal((await loginOld.post('/api/auth/login', { email: 'alice@example.com', password: 'Passw0rd!2026' })).status, 401);
      const loginNew = await loginOld.post('/api/auth/login', { email: 'alice@example.com', password: state.alicePassword });
      assert.equal(loginNew.status, 200);
    });
  });

  // -------------------------------------------------------------------------
  describe('Posts: CRUD, validation, search, pagination and ownership', () => {
    it('requires authentication to create a post', async () => {
      const res = await state.guest.post('/api/posts/create', { title: 'Guest post', desc: LONG_TEXT, categories: ['Technology'] });
      assert.equal(res.status, 401);
    });

    it('validates post fields and image paths', async () => {
      const empty = await state.alice.post('/api/posts/create', { title: '', desc: 'short', categories: [] });
      assert.equal(empty.status, 422);
      assert.deepEqual(fieldNames(empty).sort(), ['categories', 'desc', 'title']);

      const badCategory = await state.alice.post('/api/posts/create', { title: 'Valid title', desc: LONG_TEXT, categories: ['Gardening'] });
      assert.equal(badCategory.status, 422);
      assert.ok(fieldNames(badCategory).includes('categories'));

      const tooMany = await state.alice.post('/api/posts/create', {
        title: 'Valid title',
        desc: LONG_TEXT,
        categories: ['Technology', 'Artificial Intelligence', 'Web Development', 'Cybersecurity', 'IoT', 'Design'],
      });
      assert.equal(tooMany.status, 422);

      const notArray = await state.alice.post('/api/posts/create', { title: 'Valid title', desc: LONG_TEXT, categories: 'Technology' });
      assert.equal(notArray.status, 422);

      const tooLongTitle = await state.alice.post('/api/posts/create', { title: 'T'.repeat(121), desc: LONG_TEXT, categories: ['Technology'] });
      assert.equal(tooLongTitle.status, 422);

      const externalPhoto = await state.alice.post('/api/posts/create', {
        title: 'Valid title',
        desc: LONG_TEXT,
        categories: ['Technology'],
        photo: 'https://evil.example/tracker.jpg',
      });
      assert.equal(externalPhoto.status, 422);
      assert.ok(fieldNames(externalPhoto).includes('photo'));

      const traversalPhoto = await state.alice.post('/api/posts/create', {
        title: 'Valid title',
        desc: LONG_TEXT,
        categories: ['Technology'],
        photo: '/images/../backend/.env',
      });
      assert.equal(traversalPhoto.status, 422);

      const missingPhoto = await state.alice.post('/api/posts/create', {
        title: 'Valid title',
        desc: LONG_TEXT,
        categories: ['Technology'],
        photo: '/images/uploads/img-0-000000000000000000000000.png',
      });
      assert.equal(missingPhoto.status, 422);
      assert.equal(await Post.countDocuments(), 0);
    });

    it('creates a post for the verified user and ignores spoofed ownership fields', async () => {
      const res = await state.alice.post('/api/posts/create', {
        title: 'Building Reliable APIs with Express and MongoDB',
        desc: LONG_TEXT,
        categories: ['Web Development', 'technology'],
        photo: state.pngUpload.url,
        userId: state.bobId, // must be ignored
      });
      assert.equal(res.status, 201);
      const { post } = res.data;
      assert.equal(post.title, 'Building Reliable APIs with Express and MongoDB');
      assert.equal(post.userId._id, state.aliceId);
      assert.equal(post.userId.username, 'alice_writes');
      assert.deepEqual(post.categories, ['Web Development', 'Technology']);
      assert.equal(post.photo, state.pngUpload.url);
      assert.equal(post.commentCount, 0);
      assert.ok(post.createdAt);
      assert.ok(post.updatedAt);
      state.alicePost1 = post;
    });

    it('uses the default cover when no photo is supplied', async () => {
      const res = await state.alice.post('/api/posts/create', {
        title: 'A Short Note on Writing Documentation',
        desc: 'Documentation is a product feature. When it is clear, people trust the software before they even open it. '.repeat(2),
        categories: ['Web Development'],
      });
      assert.equal(res.status, 201);
      assert.equal(res.data.post.photo, '/images/default-cover.svg');
      state.alicePost2 = res.data.post;
    });

    it('creates additional posts for search and pagination coverage', async () => {
      const quantum = await state.bob.post('/api/posts/create', {
        title: 'Quantum Computing in Plain Words',
        desc: 'Quantum computers use qubits and superposition to explore many possibilities at once. This gentle introduction explains what they can and cannot do.',
        categories: ['Science', 'Technology'],
        photo: state.jpegUpload.url,
      });
      assert.equal(quantum.status, 201);
      state.bobPost1 = quantum.data.post;

      const fillers = [
        [state.bob, 'Quantum Error Correction Explained', 'Error correction is the bridge between noisy qubits and useful machines. Here is how redundancy makes quantum states more reliable.', ['Science', 'Technology']],
        [state.alice, 'Designing Calm Notification Flows', 'Notifications should respect attention. A calm flow gives people control over what reaches them and when.', ['Design', 'Technology']],
        [state.alice, 'A Practical Guide to Secure File Uploads', 'Uploads are one of the easiest places to introduce vulnerabilities. Validate type, size and content before trusting any file.', ['Cybersecurity', 'Web Development']],
        [state.alice, 'Notes on Gardening in Small Spaces', 'A balcony can grow more than herbs. These notes cover sunlight, soil and choosing pots that last through the seasons.', ['Lifestyle']],
        [state.bob, 'What Makes a Good Error Message', 'A good error message says what happened, why it happened and what to do next. Anything else is just noise with a red border.', ['Design', 'Web Development']],
        [state.bob, 'Choosing a Database for Side Projects', 'Boring databases are a gift to side projects. Start with the simplest store that fits your data and learn its limits.', ['Web Development', 'Technology']],
        [state.bob, 'The Lost Art of the Handwritten Letter', 'Writing by hand slows thoughts down to the speed of honesty. A short letter can carry more care than a month of messages.', ['Lifestyle', 'Design']],
        [state.alice, 'How We Cut Our Page Load Time in Half', 'Performance work starts with measurement. We profiled images, fonts and scripts, then removed what users never needed.', ['Web Development']],
      ];
      let lastId = null;
      for (const [client, title, desc, categories] of fillers) {
        const res = await client.post('/api/posts/create', { title, desc, categories });
        assert.equal(res.status, 201, `filler "${title}" should be created`);
        lastId = res.data.post._id;
      }
      state.newestPostId = lastId;
      assert.equal(await Post.countDocuments(), 11);
    });

    it('returns paginated newest-first posts with authors and comment counts', async () => {
      const firstPage = await state.guest.get('/api/posts');
      assert.equal(firstPage.status, 200);
      assert.equal(firstPage.data.posts.length, 9);
      assert.deepEqual(firstPage.data.pagination, { page: 1, limit: 9, total: 11, pages: 2 });
      assert.equal(firstPage.data.posts[0]._id, state.newestPostId);
      assert.equal(typeof firstPage.data.posts[0].userId.username, 'string');
      assert.equal(typeof firstPage.data.posts[0].userId.profilePicture, 'string');
      assert.equal(firstPage.data.posts[0].userId.email, undefined);
      assert.equal(firstPage.data.posts[0].userId.password, undefined);
      assert.equal(typeof firstPage.data.posts[0].commentCount, 'number');

      const secondPage = await state.guest.get('/api/posts?page=2');
      assert.equal(secondPage.data.posts.length, 2);
      const all = await state.guest.get('/api/posts?limit=50');
      assert.equal(all.data.posts.length, 11);
      assert.deepEqual(
        secondPage.data.posts.map((post) => post._id),
        all.data.posts.slice(9).map((post) => post._id),
      );

      const custom = await state.guest.get('/api/posts?limit=5&page=2');
      assert.equal(custom.data.posts.length, 5);
      assert.deepEqual(custom.data.pagination, { page: 2, limit: 5, total: 11, pages: 3 });
      assert.deepEqual(custom.data.posts.map((post) => post._id), all.data.posts.slice(5, 10).map((post) => post._id));

      const beyond = await state.guest.get('/api/posts?page=999');
      assert.equal(beyond.status, 200);
      assert.deepEqual(beyond.data.posts, []);
      assert.equal(beyond.data.pagination.total, 11);

      for (const query of ['?limit=100', '?limit=0', '?page=0', '?page=abc', '?limit=2.5']) {
        const invalid = await state.guest.get(`/api/posts${query}`);
        assert.equal(invalid.status, 400, `${query} should be rejected`);
      }
    });

    it('filters posts by search text, category and sort order safely', async () => {
      const search = await state.guest.get('/api/posts?search=quantum');
      assert.equal(search.status, 200);
      assert.equal(search.data.pagination.total, 2);
      assert.ok(search.data.posts.every((post) => /quantum/i.test(`${post.title} ${post.desc}`)));

      const descSearch = await state.guest.get('/api/posts?search=qubits');
      assert.equal(descSearch.data.pagination.total, 2);
      assert.equal(descSearch.data.posts.some((post) => post._id === state.bobPost1._id), true);
      assert.ok(descSearch.data.posts.every((post) => /qubits/i.test(post.desc)));

      const categoryTextSearch = await state.guest.get('/api/posts?search=Cybersecurity');
      assert.ok(categoryTextSearch.data.posts.some((post) => post.title === 'A Practical Guide to Secure File Uploads'));

      const spaced = await state.guest.get('/api/posts?search=Mindful%20Reading');
      assert.equal(spaced.data.pagination.total, 0);

      const regexChars = await state.guest.get('/api/posts?search=(.*');
      assert.equal(regexChars.status, 200);
      assert.equal(regexChars.data.pagination.total, 0);
      const regexAll = await state.guest.get('/api/posts?search=.*');
      assert.equal(regexAll.status, 200);
      assert.equal(regexAll.data.pagination.total, 0);

      const tooLong = await state.guest.get(`/api/posts?search=${'a'.repeat(101)}`);
      assert.equal(tooLong.status, 400);
      const repeated = await state.guest.get('/api/posts?search=a&search=b');
      assert.equal(repeated.status, 400);

      const design = await state.guest.get('/api/posts?category=Design&limit=50');
      assert.equal(design.status, 200);
      assert.ok(design.data.posts.length > 0);
      assert.ok(design.data.posts.every((post) => post.categories.includes('Design')));

      const combined = await state.guest.get('/api/posts?search=quantum&category=Science');
      assert.equal(combined.data.pagination.total, 2);
      const none = await state.guest.get('/api/posts?search=quantum&category=Design');
      assert.equal(none.data.pagination.total, 0);

      const badCategory = await state.guest.get('/api/posts?category=Gardening');
      assert.equal(badCategory.status, 400);
      const badSort = await state.guest.get('/api/posts?sort=popular');
      assert.equal(badSort.status, 400);

      const oldest = await state.guest.get('/api/posts?sort=oldest&limit=50');
      assert.equal(oldest.data.posts[0]._id, state.alicePost1._id);
    });

    it('fetches a single post by id and handles invalid or missing ids', async () => {
      const res = await state.guest.get(`/api/posts/${state.alicePost1._id}`);
      assert.equal(res.status, 200);
      assert.equal(res.data.post.title, 'Building Reliable APIs with Express and MongoDB');
      assert.equal(res.data.post.userId.username, 'alice_writes');
      assert.equal(res.data.post.commentCount, 0);

      assert.equal((await state.guest.get('/api/posts/not-an-object-id')).status, 400);
      assert.equal((await state.guest.get(`/api/posts/${UNKNOWN_ID}`)).status, 404);
    });

    it('lists posts by author and validates the author id', async () => {
      const res = await state.guest.get(`/api/posts/user/${state.aliceId}?limit=50`);
      assert.equal(res.status, 200);
      assert.equal(res.data.posts.length, 6);
      assert.ok(res.data.posts.every((post) => post.userId._id === state.aliceId));
      assert.equal(res.data.pagination.total, 6);
      assert.ok(res.data.posts.some((post) => post._id === state.alicePost1._id));

      assert.equal((await state.guest.get('/api/posts/user/xyz')).status, 400);
      assert.equal((await state.guest.get(`/api/posts/user/${UNKNOWN_ID}`)).status, 404);
    });

    it('enforces ownership on edit and delete', async () => {
      const edit = await state.bob.put(`/api/posts/${state.alicePost1._id}`, {
        title: 'Hijacked title',
        desc: LONG_TEXT,
        categories: ['Technology'],
      });
      assert.equal(edit.status, 403);
      assert.match(edit.data.message, /only edit your own posts/i);

      const remove = await state.bob.delete(`/api/posts/${state.alicePost1._id}`);
      assert.equal(remove.status, 403);

      const unchanged = await state.guest.get(`/api/posts/${state.alicePost1._id}`);
      assert.equal(unchanged.data.post.title, 'Building Reliable APIs with Express and MongoDB');
    });

    it('updates a post, replaces the cover and cleans up the previous uploaded image', async () => {
      assert.equal(uploadExists(state.pngUpload.url), true);
      const res = await state.alice.put(`/api/posts/${state.alicePost1._id}`, {
        title: 'Building Reliable APIs with Express, MongoDB and Multer',
        desc: `${LONG_TEXT} Updated with a dedicated section on upload validation.`,
        categories: ['Web Development', 'Technology', 'Cybersecurity'],
        photo: state.webpUpload.url,
      });
      assert.equal(res.status, 200);
      assert.equal(res.data.post.title, 'Building Reliable APIs with Express, MongoDB and Multer');
      assert.deepEqual(res.data.post.categories, ['Web Development', 'Technology', 'Cybersecurity']);
      assert.equal(res.data.post.photo, state.webpUpload.url);
      assert.equal(res.data.post.userId.username, 'alice_writes');
      assert.equal(uploadExists(state.webpUpload.url), true);
      assert.equal(uploadExists(state.pngUpload.url), false, 'old uploaded cover must be removed after replacement');

      const invalid = await state.alice.put(`/api/posts/${state.alicePost1._id}`, {
        title: '',
        desc: 'too short',
        categories: [],
      });
      assert.equal(invalid.status, 422);
      const stillUpdated = await state.guest.get(`/api/posts/${state.alicePost1._id}`);
      assert.equal(stillUpdated.data.post.photo, state.webpUpload.url);

      const toDefault = await state.alice.put(`/api/posts/${state.alicePost1._id}`, {
        title: stillUpdated.data.post.title,
        desc: stillUpdated.data.post.desc,
        categories: stillUpdated.data.post.categories,
        photo: '',
      });
      assert.equal(toDefault.status, 200);
      assert.equal(toDefault.data.post.photo, '/images/default-cover.svg');
      assert.equal(uploadExists(state.webpUpload.url), false, 'uploaded cover replaced by default should be cleaned up');

      assert.equal((await state.alice.put(`/api/posts/${UNKNOWN_ID}`, { title: 'Valid title', desc: LONG_TEXT, categories: ['Technology'] })).status, 404);
      assert.equal((await state.alice.put('/api/posts/bad-id', { title: 'Valid title', desc: LONG_TEXT, categories: ['Technology'] })).status, 400);
      state.alicePost1 = toDefault.data.post;
    });
  });

  // -------------------------------------------------------------------------
  describe('Comments', () => {
    it('requires authentication and validates comment input', async () => {
      const anonymous = await state.guest.post('/api/comments/create', { comment: 'Hello there', postId: state.alicePost1._id });
      assert.equal(anonymous.status, 401);

      const missingPost = await state.bob.post('/api/comments/create', { comment: 'Hello there' });
      assert.equal(missingPost.status, 422);
      assert.ok(fieldNames(missingPost).includes('postId'));

      const badPost = await state.bob.post('/api/comments/create', { comment: 'Hello there', postId: 'not-an-id' });
      assert.equal(badPost.status, 422);

      const unknownPost = await state.bob.post('/api/comments/create', { comment: 'Hello there', postId: UNKNOWN_ID });
      assert.equal(unknownPost.status, 404);

      const empty = await state.bob.post('/api/comments/create', { comment: '   ', postId: state.alicePost1._id });
      assert.equal(empty.status, 422);

      const tooLong = await state.bob.post('/api/comments/create', { comment: 'c'.repeat(1001), postId: state.alicePost1._id });
      assert.equal(tooLong.status, 422);
      assert.equal(await Comment.countDocuments(), 0);
    });

    it('creates comments, lists them with populated authors and updates the post comment count', async () => {
      const bobComment = await state.bob.post('/api/comments/create', {
        comment: 'Really useful walkthrough — the upload validation section especially.',
        postId: state.alicePost1._id,
      });
      assert.equal(bobComment.status, 201);
      assert.equal(bobComment.data.comment.userId.username, 'bob_reads');
      assert.equal(bobComment.data.comment.userId.email, undefined);
      assert.equal(bobComment.data.comment.postId, state.alicePost1._id);
      state.bobComment1 = bobComment.data.comment;

      const aliceComment = await state.alice.post('/api/comments/create', {
        comment: 'Thanks Bob — glad the validation examples were helpful.',
        postId: state.alicePost1._id,
      });
      assert.equal(aliceComment.status, 201);
      state.aliceComment1 = aliceComment.data.comment;

      const post = await state.guest.get(`/api/posts/${state.alicePost1._id}`);
      assert.equal(post.data.post.commentCount, 2);

      const list = await state.guest.get(`/api/comments/post/${state.alicePost1._id}`);
      assert.equal(list.status, 200);
      assert.equal(list.data.total, 2);
      assert.equal(list.data.comments.length, 2);
      assert.equal(list.data.comments[0]._id, state.aliceComment1._id, 'newest comment first');
      assert.equal(list.data.comments[0].userId.username, 'alice_writes');
      assert.equal(list.data.comments[0].userId.email, undefined);

      assert.equal((await state.guest.get('/api/comments/post/bad-id')).status, 400);
      assert.equal((await state.guest.get(`/api/comments/post/${UNKNOWN_ID}`)).status, 404);
    });

    it('lets only the comment author edit a comment', async () => {
      const updated = await state.bob.put(`/api/comments/${state.bobComment1._id}`, {
        comment: 'Really useful walkthrough — the upload validation and cleanup sections especially.',
      });
      assert.equal(updated.status, 200);
      assert.match(updated.data.comment.comment, /cleanup sections/);
      assert.equal(updated.data.comment.userId.username, 'bob_reads');
      assert.ok(new Date(updated.data.comment.updatedAt) >= new Date(updated.data.comment.createdAt));

      const forbidden = await state.alice.put(`/api/comments/${state.bobComment1._id}`, { comment: 'Edited by post author' });
      assert.equal(forbidden.status, 403);

      const empty = await state.bob.put(`/api/comments/${state.bobComment1._id}`, { comment: '' });
      assert.equal(empty.status, 422);

      const missing = await state.bob.put(`/api/comments/${UNKNOWN_ID}`, { comment: 'Valid text' });
      assert.equal(missing.status, 404);
      assert.equal((await state.bob.put('/api/comments/bad-id', { comment: 'Valid text' })).status, 400);
    });

    it('lets the comment author or the post author delete a comment, and nobody else', async () => {
      const second = await state.bob.post('/api/comments/create', {
        comment: 'One more question: how do you handle replacing an old cover image?',
        postId: state.alicePost1._id,
      });
      assert.equal(second.status, 201);
      state.bobComment2 = second.data.comment;

      let post = await state.guest.get(`/api/posts/${state.alicePost1._id}`);
      assert.equal(post.data.post.commentCount, 3);

      const bobDeletesAlice = await state.bob.delete(`/api/comments/${state.aliceComment1._id}`);
      assert.equal(bobDeletesAlice.status, 403);

      // Post author can moderate comments on their own post.
      const aliceDeletesBob2 = await state.alice.delete(`/api/comments/${state.bobComment2._id}`);
      assert.equal(aliceDeletesBob2.status, 200);
      assert.equal((await state.bob.delete(`/api/comments/${state.bobComment2._id}`)).status, 404);

      // Comment author can delete their own comment.
      const bobDeletesOwn = await state.bob.delete(`/api/comments/${state.bobComment1._id}`);
      assert.equal(bobDeletesOwn.status, 200);
      assert.equal((await state.alice.delete(`/api/comments/${state.bobComment1._id}`)).status, 404);

      const aliceDeletesOwn = await state.alice.delete(`/api/comments/${state.aliceComment1._id}`);
      assert.equal(aliceDeletesOwn.status, 200);

      post = await state.guest.get(`/api/posts/${state.alicePost1._id}`);
      assert.equal(post.data.post.commentCount, 0);
      assert.equal((await state.bob.delete('/api/comments/bad-id')).status, 400);
      assert.equal((await state.bob.delete(`/api/comments/${UNKNOWN_ID}`)).status, 404);
    });
  });

  // -------------------------------------------------------------------------
  describe('Two-user end-to-end journey (User A writes, User B reads and comments)', () => {
    it('completes registration, login, upload, publish, edit, search, read, comment and ownership checks', async () => {
      const userA = newClient();
      const registerA = await userA.post('/api/auth/register', {
        username: 'priya_writes',
        email: 'priya@example.com',
        password: 'JourneyPass!2026',
      });
      assert.equal(registerA.status, 201);
      assert.equal((await userA.post('/api/auth/logout')).status, 200);
      const loginA = await userA.post('/api/auth/login', { email: 'priya@example.com', password: 'JourneyPass!2026' });
      assert.equal(loginA.status, 200);

      const upload = await userA.upload('/api/upload', { buffer: uploadFixtures.PNG_1X1, filename: 'reading-weekend.png', contentType: 'image/png' });
      assert.equal(upload.status, 201);
      const coverUrl = upload.data.image.url;

      const created = await userA.post('/api/posts/create', {
        title: 'A Weekend Guide to Mindful Reading',
        desc: 'Put your phone in another room, choose three essays worth lingering over, and read them slowly with a pencil in hand. '.repeat(2),
        categories: ['Lifestyle', 'Design'],
        photo: coverUrl,
      });
      assert.equal(created.status, 201);
      const postId = created.data.post._id;

      const edited = await userA.put(`/api/posts/${postId}`, {
        title: 'A Weekend Guide to Mindful Reading, Revised',
        desc: created.data.post.desc,
        categories: ['Lifestyle'],
        photo: coverUrl,
      });
      assert.equal(edited.status, 200);
      assert.equal(edited.data.post.title, 'A Weekend Guide to Mindful Reading, Revised');
      assert.deepEqual(edited.data.post.categories, ['Lifestyle']);

      const userB = newClient();
      const registerB = await userB.post('/api/auth/register', {
        username: 'quinn_reads',
        email: 'quinn@example.com',
        password: 'JourneyPass!2026',
      });
      assert.equal(registerB.status, 201);
      assert.equal((await userB.post('/api/auth/logout')).status, 200);
      assert.equal((await userB.post('/api/auth/login', { email: 'quinn@example.com', password: 'JourneyPass!2026' })).status, 200);

      // B searches for the story and reads it.
      const search = await userB.get('/api/posts?search=Mindful%20Reading');
      assert.equal(search.status, 200);
      assert.equal(search.data.pagination.total, 1);
      assert.equal(search.data.posts[0]._id, postId);
      assert.equal(search.data.posts[0].userId.username, 'priya_writes');

      const detail = await userB.get(`/api/posts/${postId}`);
      assert.equal(detail.status, 200);
      assert.equal(detail.data.post.commentCount, 0);

      // B comments, edits the comment, adds and removes a second comment.
      const comment1 = await userB.post('/api/comments/create', {
        comment: 'This is exactly the reading routine I needed before the holidays.',
        postId,
      });
      assert.equal(comment1.status, 201);
      const comment1Id = comment1.data.comment._id;
      assert.equal(comment1.data.comment.userId.username, 'quinn_reads');

      const editComment = await userB.put(`/api/comments/${comment1Id}`, {
        comment: 'This is exactly the reading routine I needed before the holidays. The three-essay rule is a keeper.',
      });
      assert.equal(editComment.status, 200);

      const comment2 = await userB.post('/api/comments/create', { comment: 'Second thoughts — posted by mistake.', postId });
      assert.equal(comment2.status, 201);
      assert.equal((await userB.delete(`/api/comments/${comment2.data.comment._id}`)).status, 200);

      // Ownership restrictions for B.
      assert.equal((await userB.put(`/api/posts/${postId}`, { title: 'B was here', desc: created.data.post.desc, categories: ['Lifestyle'] })).status, 403);
      assert.equal((await userB.delete(`/api/posts/${postId}`)).status, 403);
      assert.equal((await userB.put(`/api/users/${registerA.data.user._id}`, { bio: 'B was here' })).status, 403);

      // A returns, reads the comment and replies.
      const userA2 = newClient();
      assert.equal((await userA2.post('/api/auth/login', { email: 'priya@example.com', password: 'JourneyPass!2026' })).status, 200);

      const comments = await userA2.get(`/api/comments/post/${postId}`);
      assert.equal(comments.status, 200);
      assert.equal(comments.data.total, 1);
      assert.equal(comments.data.comments[0].userId.username, 'quinn_reads');
      assert.match(comments.data.comments[0].comment, /three-essay rule/);

      const reply = await userA2.post('/api/comments/create', { comment: 'Thank you Quinn — enjoy the slow weekend!', postId });
      assert.equal(reply.status, 201);
      assert.equal((await userA2.get(`/api/posts/${postId}`)).data.post.commentCount, 2);

      // A cannot edit B's comment, but can remove it as post author.
      assert.equal((await userA2.put(`/api/comments/${comment1Id}`, { comment: 'Not allowed' })).status, 403);
      assert.equal((await userA2.delete(`/api/comments/${comment1Id}`)).status, 200);
      assert.equal((await userA2.get(`/api/posts/${postId}`)).data.post.commentCount, 1);

      // A deletes the post: post, comments and uploaded cover are all cleaned up.
      const removed = await userA2.delete(`/api/posts/${postId}`);
      assert.equal(removed.status, 200);
      assert.equal((await userA2.get(`/api/posts/${postId}`)).status, 404);
      assert.equal((await userA2.get(`/api/comments/post/${postId}`)).status, 404);
      assert.equal(await Post.findById(postId), null);
      assert.equal(await Comment.countDocuments({ postId }), 0);
      assert.equal(uploadExists(coverUrl), false, 'uploaded cover must be removed with the post');

      const priyaProfile = await userA2.get(`/api/users/${registerA.data.user._id}`);
      assert.equal(priyaProfile.data.user.postCount, 0);
    });
  });

  // -------------------------------------------------------------------------
  describe('Account deletion', () => {
    it('verifies password and ownership, then removes the account, posts, comments and uploads', async () => {
      const cara = newClient();
      const registered = await cara.post('/api/auth/register', {
        username: 'cara_notes',
        email: 'cara@example.com',
        password: 'CaraPass!2026',
      });
      assert.equal(registered.status, 201);
      const caraId = registered.data.user._id;

      const avatar = await cara.upload('/api/upload', { buffer: uploadFixtures.PNG_1X1, filename: 'cara-avatar.png', contentType: 'image/png' });
      const cover = await cara.upload('/api/upload', { buffer: uploadFixtures.PNG_1X1, filename: 'cara-cover.png', contentType: 'image/png' });
      assert.equal(avatar.status, 201);
      assert.equal(cover.status, 201);
      const avatarUrl = avatar.data.image.url;
      const coverUrl = cover.data.image.url;

      const profile = await cara.put(`/api/users/${caraId}`, { bio: 'Temporary writer account.', profilePicture: avatarUrl });
      assert.equal(profile.status, 200);
      assert.equal(profile.data.user.profilePicture, avatarUrl);

      const postResponse = await cara.post('/api/posts/create', {
        title: 'Temporary Notes on Writing Every Day',
        desc: 'Writing every day is less about inspiration and more about showing up at the desk with a question worth chasing. '.repeat(2),
        categories: ['Lifestyle'],
        photo: coverUrl,
      });
      assert.equal(postResponse.status, 201);
      const caraPostId = postResponse.data.post._id;

      const caraCommentOnAlice = await cara.post('/api/comments/create', {
        comment: 'Cara left this comment on Alice’s story before deleting her account.',
        postId: state.alicePost2._id,
      });
      assert.equal(caraCommentOnAlice.status, 201);
      const aliceCommentOnCara = await state.alice.post('/api/comments/create', {
        comment: 'Alice welcomed Cara to the community.',
        postId: caraPostId,
      });
      assert.equal(aliceCommentOnCara.status, 201);

      assert.equal((await state.bob.delete(`/api/users/${caraId}`, { password: 'CaraPass!2026' })).status, 403);
      assert.equal((await cara.delete(`/api/users/${caraId}`, {})).status, 422);
      const wrongPassword = await cara.delete(`/api/users/${caraId}`, { password: 'NotCaraPass!2026' });
      assert.equal(wrongPassword.status, 401);
      assert.ok(await User.findById(caraId), 'account must survive a failed password check');
      assert.ok(await Post.findById(caraPostId));

      const deleted = await cara.delete(`/api/users/${caraId}`, { password: 'CaraPass!2026' });
      assert.equal(deleted.status, 200);
      assert.equal(deleted.data.deletedPosts, 1);
      assert.match(deleted.data.message, /permanently deleted/i);
      assert.equal(cara.getCookie('inkora_token'), undefined);

      assert.equal(await User.findById(caraId), null);
      assert.equal(await Post.findById(caraPostId), null);
      assert.equal(await Comment.findById(caraCommentOnAlice.data.comment._id), null);
      assert.equal(await Comment.findById(aliceCommentOnCara.data.comment._id), null);
      assert.ok(await Post.findById(state.alicePost2._id), 'other users’ posts must be untouched');
      assert.equal(uploadExists(coverUrl), false, 'uploaded post cover must be removed');
      assert.equal(uploadExists(avatarUrl), false, 'uploaded profile picture must be removed');

      assert.equal((await cara.get('/api/auth/refetch')).status, 401);
      const loginAfter = await newClient().post('/api/auth/login', { email: 'cara@example.com', password: 'CaraPass!2026' });
      assert.equal(loginAfter.status, 401);

      const alicePost = await state.guest.get(`/api/posts/${state.alicePost2._id}`);
      assert.equal(alicePost.data.post.commentCount, 0);
    });
  });

  // -------------------------------------------------------------------------
  describe('Rate limiting', () => {
    it('returns 429 after too many authentication attempts on a single IP', async () => {
      const limited = await startTestServer({ authRateLimit: 3 });
      try {
        const client = new TestClient(limited.baseUrl);
        for (let attempt = 1; attempt <= 3; attempt += 1) {
          const res = await client.post('/api/auth/login', { email: 'nobody@example.com', password: 'WrongPass!2026' });
          assert.equal(res.status, 401, `attempt ${attempt} should reach the login handler`);
        }
        const blocked = await client.post('/api/auth/login', { email: 'nobody@example.com', password: 'WrongPass!2026' });
        assert.equal(blocked.status, 429);
        assert.match(blocked.data.message, /Too many authentication attempts/i);
      } finally {
        await stopServer(limited.server);
      }
    });
  });
});
