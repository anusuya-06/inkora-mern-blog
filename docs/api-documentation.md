# Inkora REST API Documentation

Base URL (development): `http://127.0.0.1:5000/api`
Through the Vite dev server the same API is available at `/api` (proxied to Express).
All request and response bodies are JSON unless noted. A ready-to-import Postman collection
lives at [`postman-collection.json`](./postman-collection.json).

## 1. Conventions

| Topic | Rule |
|---|---|
| Authentication | JWT (HS256) in an **httpOnly** cookie named `inkora_token`. No `Authorization` header is used by the browser client. |
| CSRF | Every state-changing request (`POST`, `PUT`, `DELETE`) except `POST /api/auth/login` and `POST /api/auth/register` must send header `X-CSRF-Token` equal to the `inkora_csrf` cookie. Get both via `GET /api/auth/csrf`. |
| Origin | State-changing requests that carry an `Origin` header must come from an origin listed in `CLIENT_URL` or from the API's own origin. |
| Cookies | Set with `Path=/`, `SameSite=Lax` (configurable with `COOKIE_SAME_SITE`; `None` forces `Secure`), and `Secure` when `COOKIE_SECURE=true` (default in production). |
| Errors | Always JSON: `{ "message": "…" }` and, for validation errors, `"errors": [{ "field": "…", "message": "…" }]`. |
| IDs | 24-character hexadecimal MongoDB ObjectIds. Malformed IDs return `400`; well-formed but missing IDs return `404`. |
| Pagination | `?page=` (default `1`, ≥ 1) and `?limit=` (default `9`, `1–50`). Responses include `pagination: { page, limit, total, pages }`. `pages` is `0` when `total` is `0`. |
| Sorting | `?sort=latest` (default, newest first) or `?sort=oldest`. |
| Size limits | JSON bodies ≤ 200 KB; uploads ≤ 5 MB; `title` ≤ 120; `desc` ≤ 50,000; comments ≤ 1,000; search ≤ 100 characters. |
| Rate limits | Global API: **500 requests / 15 min / IP** (`GLOBAL_RATE_LIMIT`, `GLOBAL_RATE_WINDOW_MINUTES`). Login + register: **10 requests / 15 min / IP** (`AUTH_RATE_LIMIT`, `AUTH_RATE_WINDOW_MINUTES`). Exceeding a limit returns `429` with the standard JSON error. |

### Quick start with cURL

```bash
# 1. Start a CSRF session and keep the cookies in a jar
curl -c cookies.txt http://127.0.0.1:5000/api/auth/csrf
# → { "csrfToken": "…64 hex chars…" }

# 2. Log in (CSRF-exempt; origin guard + auth rate limit still apply)
curl -b cookies.txt -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"maya@inkora.demo","password":"InkoraDemo#2026"}' \
  http://127.0.0.1:5000/api/auth/login

# 3. Call an authenticated, CSRF-protected endpoint
CSRF=$(grep inkora_csrf cookies.txt | awk '{print $7}')
curl -b cookies.txt -H "X-CSRF-Token: $CSRF" http://127.0.0.1:5000/api/auth/refetch
```

## 2. Endpoint summary

| Method | Path | Auth | CSRF | Purpose |
|---|---|---|---|---|
| GET | `/api/health` | — | — | Liveness + database status |
| GET | `/api/auth/csrf` | — | — | Return (and set, if needed) the double-submit CSRF token |
| POST | `/api/auth/register` | — | exempt | Create an account and sign in |
| POST | `/api/auth/login` | — | exempt | Verify credentials and set the auth cookie |
| POST | `/api/auth/logout` | — | required | Clear the auth cookie |
| GET | `/api/auth/refetch` | required | — | Current authenticated user |
| GET | `/api/users/:id` | optional | — | Public profile (`isOwner`, email only for the owner) |
| PUT | `/api/users/:id` | owner | required | Update profile, picture, bio and/or password |
| DELETE | `/api/users/:id` | owner | required | Delete account after password verification |
| GET | `/api/posts` | — | — | List/filter/search posts with pagination |
| GET | `/api/posts/:id` | — | — | One post with author and comment count |
| GET | `/api/posts/user/:userId` | — | — | Posts by one author |
| POST | `/api/posts/create` | required | required | Publish a story |
| PUT | `/api/posts/:id` | author | required | Edit a story |
| DELETE | `/api/posts/:id` | author | required | Delete a story, its comments and uploaded cover |
| GET | `/api/comments/post/:postId` | — | — | Comments for a story, newest first |
| POST | `/api/comments/create` | required | required | Add a comment |
| PUT | `/api/comments/:id` | comment author | required | Edit a comment |
| DELETE | `/api/comments/:id` | comment author or post author | required | Delete a comment |
| POST | `/api/upload` | required | required | Upload a cover or avatar image (Multer) |

`Auth` = valid `inkora_token` cookie **and** `tokenVersion` match. Ownership is always derived
from the verified token (`req.user._id`); client-supplied `userId` fields are ignored.

## 3. Platform

### `GET /api/health`

Returns `200` when MongoDB is connected (`503` otherwise). No auth.

```json
{
  "status": "ok",
  "database": "connected",
  "environment": "development",
  "uptime": 4669,
  "timestamp": "2026-12-28T18:04:32.250Z"
}
```

## 4. Authentication — `/api/auth`

### `GET /api/auth/csrf`

Returns the CSRF token and sets the non-httpOnly `inkora_csrf` cookie when the request does not
already carry a valid 64-hex-character token. The SPA stores the token **in memory only**.

```json
{ "csrfToken": "6f5c…" }
```

### `POST /api/auth/register`

Auth: none · CSRF: exempt (origin allow-list + auth rate limit) · Limit: auth limiter.

Request body:

| Field | Type | Rules |
|---|---|---|
| `username` | string | required; trimmed; 3–30 chars; letters, numbers, underscore only; unique (case-sensitive) |
| `email` | string | required; trimmed, lowercased; valid address; ≤ 254 chars; unique (case-insensitive) |
| `password` | string | required; ≥ 8 chars; ≤ 72 UTF-8 bytes |

```json
{ "username": "maya_iyer", "email": "maya@inkora.demo", "password": "InkoraDemo#2026" }
```

Responses:

- `201` — cookie `inkora_token` set; password hash never returned.
  ```json
  {
    "message": "Welcome to Inkora! Your account is ready.",
    "user": {
      "_id": "675f0c2a9b1e4d0012a3b4c5",
      "username": "maya_iyer",
      "email": "maya@inkora.demo",
      "profilePicture": "/images/avatars/default.svg",
      "bio": "",
      "createdAt": "2026-12-28T09:00:00.000Z",
      "updatedAt": "2026-12-28T09:00:00.000Z"
    }
  }
  ```
- `409` — email already registered or username taken (with `errors[0].field`).
- `422` — validation errors, e.g. `{ "message": "Please fix the highlighted fields and try again.", "errors": [{ "field": "password", "message": "Password must be at least 8 characters long." }] }`.
- `429` — too many authentication attempts.

### `POST /api/auth/login`

Auth: none · CSRF: exempt · Limit: auth limiter.

Request: `{ "email": "maya@inkora.demo", "password": "InkoraDemo#2026" }`

- `200` — `{ "message": "Welcome back!", "user": { … } }` and `inkora_token` cookie.
- `401` — `{ "message": "Invalid email or password." }` for either a wrong email or wrong password.
- `422` — missing email/password.

### `POST /api/auth/logout`

Auth: none required · CSRF: **required** (send `X-CSRF-Token`).
Clears `inkora_token` and returns `{ "message": "You have been logged out." }`.

### `GET /api/auth/refetch`

Auth: required. Returns `{ "user": { … } }` for the cookie's owner. If the token is missing,
expired, malformed, the account is gone or `tokenVersion` no longer matches, returns `401`.
When the password changes, the server re-issues a fresh cookie for the current browser and all
other sessions become invalid.

## 5. Users — `/api/users`

### `GET /api/users/:id`

Auth: optional (`attachUser`). Anyone can view a public profile.

```json
{
  "user": {
    "_id": "675f0c2a9b1e4d0012a3b4c5",
    "username": "maya_iyer",
    "profilePicture": "/images/avatars/maya-iyer.svg",
    "bio": "Maya Iyer writes about …",
    "createdAt": "…",
    "updatedAt": "…",
    "postCount": 4,
    "isOwner": false
  }
}
```

- For the authenticated owner only, `email` is also included and `isOwner` is `true`.
- `400` invalid id · `404` user not found.

### `PUT /api/users/:id`

Auth: required and `req.user._id === :id` (`403` otherwise). CSRF required.
Only the fields present in the body are changed; unknown fields are ignored.

| Field | Rules |
|---|---|
| `username` | optional; 3–30 chars, `[A-Za-z0-9_]`, not taken by another user |
| `bio` | optional; string, trimmed, ≤ 300 chars |
| `profilePicture` | optional; `""` resets to `/images/avatars/default.svg`; otherwise must be an existing `/images/avatars/…` or `/images/uploads/…` file |
| `currentPassword` + `newPassword` | optional pair (both required if either is sent). Current password must match; new password 8+ chars, ≤ 72 bytes, different from current. Increments `tokenVersion`, invalidates older tokens and sets a fresh cookie for this session. |

Responses: `200 { "message": "Profile updated successfully." | "Password updated successfully.", "user": { … } }`;
`401` wrong current password (field `currentPassword`); `409` username taken; `422` validation errors.
When an uploaded profile picture is replaced or removed, the old upload is deleted from disk.

### `DELETE /api/users/:id`

Auth: required and owner only. CSRF required.
Request: `{ "password": "current-password" }`.

- `200` — deletes every comment on the user's posts, every comment the user wrote elsewhere,
  every post they authored, all their uploaded cover images and uploaded avatar, then the user.
  Clears the cookie. Returns `{ "message": "Your account and its content have been permanently deleted.", "deletedPosts": 2 }`.
- `401` wrong password · `422` missing password · `403` not the owner.

## 6. Posts — `/api/posts`

Post JSON shape (as returned in `post`):

```json
{
  "_id": "675f0d119b1e4d0012a3b4d1",
  "title": "The Quiet Revolution Inside Small Language Models",
  "desc": "Most conversations about artificial intelligence begin with size…\n\n## Why smaller can be smarter\n…",
  "photo": "/images/covers/small-language-models.svg",
  "categories": ["Artificial Intelligence", "Technology"],
  "userId": {
    "_id": "675f0c2a9b1e4d0012a3b4c5",
    "username": "maya_iyer",
    "profilePicture": "/images/avatars/maya-iyer.svg"
  },
  "commentCount": 3,
  "createdAt": "2026-12-26T09:15:00.000Z",
  "updatedAt": "2026-12-26T09:15:00.000Z"
}
```

### `GET /api/posts`

Auth: none. Query parameters (all optional):

| Param | Values | Default | Notes |
|---|---|---|---|
| `search` | string ≤ 100 chars | — | Case-insensitive substring match against `title`, `desc` and `categories`; regex metacharacters are escaped |
| `category` | one of the 8 categories | — | Exact match; unknown category → `400` |
| `sort` | `latest` \| `oldest` | `latest` | |
| `page` | integer ≥ 1 | `1` | |
| `limit` | integer 1–50 | `9` | |

Repeated query parameters (for example `?search=a&search=b`) return `400`.

Response:

```json
{
  "posts": [ { "…": "post JSON with author and commentCount" } ],
  "pagination": { "page": 1, "limit": 9, "total": 16, "pages": 2 }
}
```

Seed examples: `?search=calm` → 2 posts, `?search=addiction` → 1, `?search=attention` → 2,
`?search=languages` → 0 (the seed story says "Small Language Models", singular).

### `GET /api/posts/:id`

Auth: none. Returns `{ "post": { …with populated author and commentCount } }`.
`400` invalid id · `404` not found.

### `GET /api/posts/user/:userId`

Auth: none. Same query parameters and response shape as `GET /api/posts`, restricted to posts
where `userId` equals `:userId`. `400` invalid user id · `404` author not found.

### `POST /api/posts/create`

Auth: required. CSRF required. Only `title`, `desc`, `categories` and `photo` are read from the
body; any `userId` sent by the client is ignored and the post is assigned to `req.user._id`.

| Field | Rules |
|---|---|
| `title` | required, trimmed, 3–120 chars |
| `desc` | required, trimmed, 20–50,000 chars |
| `categories` | required array of 1–5 unique values from the 8 supported topics (case-insensitive, normalized to canonical spelling) |
| `photo` | optional. Omitted/`null`/`""` → `/images/default-cover.svg`. Otherwise an existing file under `/images/covers/` or `/images/uploads/` |

```json
{
  "title": "A Quiet Walk Through the City",
  "desc": "The best way to understand a neighbourhood is to walk it slowly, without a destination in mind and with your phone in your pocket.",
  "categories": ["Lifestyle", "Design"],
  "photo": "/images/uploads/img-1766…-a1b2c3d4e5f6.jpg"
}
```

- `201` — `{ "message": "Story published successfully.", "post": { … } }`.
- `422` — field errors; if `photo` does not exist on disk: `{ "message": "The selected cover image could not be found. Please upload it again.", "errors": [{ "field": "photo", "message": "Cover image not found." }] }`.

Upload the image with `POST /api/upload` first, then pass the returned `image.url` as `photo`.

### `PUT /api/posts/:id`

Auth: required and post owner (`403` "You can only edit your own posts." otherwise). CSRF required.
Body uses the same fields as create. Omitting `photo` or sending `""` resets the cover to the
default cover. If the old cover was an uploaded file and the new cover differs, the old upload
is deleted. `200 { "message": "Story updated successfully.", "post": { … } }`.

### `DELETE /api/posts/:id`

Auth: required and post owner. CSRF required.
Deletes all comments with `postId = :id`, deletes the post, and removes the cover file if it is
an uploaded file. Returns `{ "message": "Story deleted successfully.", "id": "…" }`.

## 7. Comments — `/api/comments`

Comment JSON shape:

```json
{
  "_id": "675f0d129b1e4d0012a3b4e7",
  "comment": "The privacy point resonates with me. …",
  "userId": {
    "_id": "675f0c2a9b1e4d0012a3b4c6",
    "username": "arjun_mehta",
    "profilePicture": "/images/avatars/arjun-mehta.svg"
  },
  "postId": "675f0d119b1e4d0012a3b4d1",
  "createdAt": "2026-12-26T13:15:00.000Z",
  "updatedAt": "2026-12-26T13:15:00.000Z"
}
```

### `GET /api/comments/post/:postId`

Auth: none. Returns all comments for the post, newest first:
`{ "comments": [ … ], "total": 3 }`. `400` invalid post id · `404` post not found.

### `POST /api/comments/create`

Auth: required. CSRF required. Request: `{ "postId": "<post id>", "comment": "Thoughtful response" }`.

- `comment`: required, trimmed, 1–1000 chars.
- `postId`: required valid ObjectId of an existing post (`422` invalid, `404` missing).

Returns `201`:

```json
{
  "message": "Comment added successfully.",
  "comment": {
    "_id": "…",
    "comment": "Thoughtful response",
    "userId": { "_id": "…", "username": "…", "profilePicture": "…" },
    "postId": "…",
    "createdAt": "…",
    "updatedAt": "…"
  }
}
```

### `PUT /api/comments/:id`

Auth: required, **comment author only** (`403` "You can only edit your own comments."). CSRF
required. Request: `{ "comment": "Edited text" }` (1–1000 chars). Returns
`{ "message": "Comment updated successfully.", "comment": { … } }`. The story author cannot edit
someone else's words — only delete them.

### `DELETE /api/comments/:id`

Auth: required. Allowed for the **comment author** or the **author of the post** the comment
belongs to (`403` otherwise). CSRF required. Returns
`{ "message": "Comment deleted successfully.", "id": "…" }`.

## 8. Uploads — `/api/upload`

### `POST /api/upload`

Auth: required **before** Multer parses the file. CSRF required (send the header; cookies and
CSRF token apply to the multipart request as well). `Content-Type: multipart/form-data`.

| Part | Value |
|---|---|
| `image` | Single file, field name exactly `image` (any other field name → `400` `Unexpected file field…`) |

Validation pipeline:

1. `verifyToken` runs before Multer, so unauthenticated callers cannot write to disk.
2. Multer `fileFilter` accepts MIME `image/jpeg`, `image/png`, `image/webp` **and** a matching
   original extension (`.jpg`/`.jpeg`, `.png`, `.webp`).
3. Size limit **5 MB** (`LIMIT_FILE_SIZE` → `413`).
4. The file is stored directly in `backend/images/uploads/` under a server-generated name
   `img-<timestamp>-<24 random hex chars>.<ext>`; the client filename is never used.
5. `verifyUploadedImage` reads the first bytes and confirms the JPEG (`FF D8 FF`), PNG or WebP
   (`RIFF….WEBP`) signature. On failure the temporary file is deleted and `400` is returned.
6. On success the file is served as a static asset at `/images/uploads/<filename>`
   (`X-Content-Type-Options: nosniff`, no directory listings, dotfiles ignored).

```json
{
  "message": "Image uploaded successfully.",
  "image": {
    "url": "/images/uploads/img-1766941234567-3f9a1c2b7d4e5f60718293a4.jpg",
    "filename": "img-1766941234567-3f9a1c2b7d4e5f60718293a4.jpg",
    "size": 84213,
    "mimetype": "image/jpeg"
  }
}
```

Error summary: `400` missing file / unsupported type / extension mismatch / fake image content ·
`401` not logged in · `403` missing or wrong CSRF token · `413` file over 5 MB · `429` rate limited.

## 9. HTTP status codes used

| Code | Meaning in Inkora |
|---|---|
| `200` | Success |
| `201` | Resource created (register, upload, post, comment) |
| `400` | Malformed id/query/JSON, unsupported keys, missing multipart field, invalid file type |
| `401` | Not logged in, expired/invalid session, wrong login or current password |
| `403` | Authenticated but not allowed (ownership/moderation), untrusted `Origin`, or missing/invalid CSRF token |
| `404` | Resource or API route not found |
| `409` | Duplicate username or email |
| `413` | JSON body too large or image over 5 MB |
| `422` | Field-level validation errors (`errors[]` array) |
| `429` | Rate limit exceeded |
| `500` | Unexpected server error (generic message; details only in server logs) |
