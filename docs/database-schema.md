# Inkora — Database Schema

Inkora uses **MongoDB** with **Mongoose 9**. All application data lives in three collections:
`users`, `posts` and `comments`. Image files are stored on disk (not in MongoDB); the database
stores only root-relative web paths such as `/images/uploads/img-….png`.

## 1. Database names

| Environment | Connection string (example) | Database | Notes |
|---|---|---|---|
| Development | `mongodb://127.0.0.1:27017/inkora` | `inkora` | Seeded with 4 demo authors, 16 stories and 48 comments |
| Backend tests | `mongodb://127.0.0.1:27017/inkora_test` | `inkora_test` | Dropped/rewritten by the automated suite; must end in `_test` |
| Playwright e2e | `mongodb://127.0.0.1:27017/inkora_e2e` | `inkora_e2e` | Reset + seeded in global setup, dropped in global teardown |
| Production | Atlas SRV string ending in `/inkora` | `inkora` (or any name) | Seeding is disabled when `NODE_ENV=production` |

`backend/scripts/reset-db.js` refuses to drop a database whose name does not end in `_test` or
`_e2e`, so it can never erase the development database or a production cluster.

## 2. Relationship diagram

```mermaid
erDiagram
    USERS ||--o{ POSTS : "writes (userId)"
    USERS ||--o{ COMMENTS : "writes (userId)"
    POSTS ||--o{ COMMENTS : "receives (postId)"

    USERS {
        ObjectId _id PK
        string username UK "3-30, [A-Za-z0-9_]"
        string email UK "lowercase, max 254"
        string password "bcrypt hash, select:false"
        string profilePicture "default /images/avatars/default.svg"
        string bio "max 300, default ''"
        number tokenVersion "hidden, default 0"
        date createdAt
        date updatedAt
    }

    POSTS {
        ObjectId _id PK
        string title "3-120"
        string desc "20-50000, plain text + light markdown"
        string photo "default /images/default-cover.svg"
        ObjectId userId FK "-> users._id, indexed"
        string[] categories "1-5 unique values from 8 topics"
        date createdAt
        date updatedAt
    }

    COMMENTS {
        ObjectId _id PK
        string comment "1-1000"
        ObjectId userId FK "-> users._id, indexed"
        ObjectId postId FK "-> posts._id, indexed"
        date createdAt
        date updatedAt
    }
```

MongoDB does not enforce foreign keys or cascading deletes. Inkora stores **ObjectId references**
(not embedded documents) for authors and comments, uses Mongoose `populate()` on reads, and
performs the cleanup of related documents explicitly in the route handlers (see §6).

## 3. Collection: `users` (`backend/models/User.js`)

| Field | Type | Required | Constraints / defaults | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | Primary key | |
| `username` | String | yes | trim, 3–30 chars, `/^[a-zA-Z0-9_]+$/`, **unique** | Displayed as the author name |
| `email` | String | yes | trim, lowercase, max 254, email pattern, **unique** | Login identifier; hidden from other users by the API |
| `password` | String | yes | `select: false`; hashed with **bcrypt, 12 rounds**, in a `pre('save')` hook | Plain-text password is never stored or returned |
| `profilePicture` | String | no | default `/images/avatars/default.svg`, max 200 | Must match the safe `/images/avatars|uploads/…` path pattern |
| `bio` | String | no | trim, default `''`, max 300 | Public profile text |
| `tokenVersion` | Number | auto | default `0`, `select: false` | Incremented when the password changes; old JWTs stop validating |
| `createdAt` / `updatedAt` | Date | auto | `timestamps: true` | `createdAt` drives "Joined …" on profiles |

**Schema options**

- `toJSON` / `toObject` transforms delete `password`, `tokenVersion` and `__v` from every
  serialized user, so secrets never reach a response by accident.
- Unique indexes on `username` and `email` are created by Mongoose (`autoIndex` in normal
  operation). Duplicate-key errors (`11000`) are mapped to HTTP `409` with a friendly message.
- Instance method `verifyPassword(candidate)` compares a candidate string with the bcrypt hash
  using `bcrypt.compare`.

## 4. Collection: `posts` (`backend/models/Post.js`)

| Field | Type | Required | Constraints / defaults | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | Primary key | |
| `title` | String | yes | trim, 3–120 chars | |
| `desc` | String | yes | trim, 20–50,000 chars | Stored as plain text; the client renders a tiny safe subset of markdown (see note below) |
| `photo` | String | no | default `/images/default-cover.svg`, max 200 | Seeded cover (`/images/covers/*.svg`) or user upload (`/images/uploads/img-*.ext`) |
| `userId` | ObjectId → `users` | yes | `ref: 'User'`, indexed | Author; always taken from the verified JWT, never from the request body |
| `categories` | `[String]` | yes | 1–5 items, enum of the 8 supported topics, unique within the array | Multikey index created by MongoDB |
| `createdAt` / `updatedAt` | Date | auto | `timestamps: true` | Default sort is `createdAt` descending, `_id` descending |

> The story renderer (`frontend/src/components/StoryContent.jsx` + `frontend/src/utils/story.js`)
> supports a small dependency-free markdown subset: paragraphs separated by blank lines,
> `# `/`## `/`### ` headings, `> ` quotes, `-`/`*` lists, plus inline `**bold**`, `*italic*`,
> `` `code` `` and `http(s)` links. Every token is rendered as React text or a safe anchor with
> `rel="noopener noreferrer nofollow"`; raw HTML is never interpreted or injected.

**Indexes**

| Index | Purpose |
|---|---|
| `{ createdAt: -1, _id: -1 }` | Default "latest first" feed and stable pagination |
| `{ userId: 1, createdAt: -1 }` | Author profile and **My Blogs** listings, newest first |
| `{ userId: 1 }` (from field `index: true`) | Ownership lookups and account-deletion queries |

**Categories (fixed list, `backend/utils/constants.js`)**

`Technology`, `Artificial Intelligence`, `Web Development`, `Cybersecurity`, `IoT`, `Design`,
`Science`, `Lifestyle`.

**Computed fields (not stored):**

- `commentCount` — added to API post payloads by a `Comment.aggregate([$match, $group])` step in
  `withCommentCounts()` (`backend/routes/posts.js`). It is never persisted, so it cannot drift.
- `userId` is populated to `{ _id, username, profilePicture }` on post responses.

## 5. Collection: `comments` (`backend/models/Comment.js`)

| Field | Type | Required | Constraints / defaults | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | Primary key | |
| `comment` | String | yes | trim, 1–1000 chars | Rendered as plain text only |
| `userId` | ObjectId → `users` | yes | `ref: 'User'`, indexed | Comment author, always from the verified JWT |
| `postId` | ObjectId → `posts` | yes | `ref: 'Post'`, indexed | Story being discussed |
| `createdAt` / `updatedAt` | Date | auto | `timestamps: true` | Comments are listed newest first |

**Indexes**

| Index | Purpose |
|---|---|
| `{ postId: 1, createdAt: -1, _id: -1 }` | Fetch all comments for one story, newest first (primary read pattern) |
| `{ userId: 1 }` | Comments written by a user (account deletion, moderation checks) |

Comment API responses populate `userId` to `{ _id, username, profilePicture }`. A comment's
`createdAt` vs `updatedAt` lets the UI show "edited".

## 6. Referential integrity and cascades

There are no database-level triggers; every write path keeps the three collections consistent.

| Action | Effect on other documents | Effect on uploaded files |
|---|---|---|
| Register user | Inserts one `users` document | — |
| Create post | Inserts one `posts` document with `userId = req.user._id` | Optional upload already stored in `images/uploads/` |
| Update post | Updates own post only (`403` for anyone else) | If `photo` changes from an old `/images/uploads/…` cover, the old file is deleted; seeded covers are never deleted |
| Delete post | Deletes the post **and** `Comment.deleteMany({ postId })` | If the cover is under `/images/uploads/`, it is deleted |
| Create comment | Requires the post to exist; inserts `comments` with `userId` and `postId` | — |
| Update comment | Comment author only | — |
| Delete comment | Allowed for the **comment author** or the **story author** (moderation) | — |
| Change password | `tokenVersion += 1`; new cookie re-issued for the current device | — |
| Update profile picture | Replaces path | Previous `/images/uploads/…` picture deleted; seeded avatars untouched |
| Delete account | Deletes (1) every comment on the user's posts **and** every comment the user wrote elsewhere, (2) every post by the user, (3) the user document | Deletes the user's uploaded post covers and uploaded profile picture; seeded assets are never deleted |

All file deletions go through `removeUploadedImage()`, which only accepts paths under
`/images/uploads/`, resolves the path inside `backend/images/` and refuses to touch anything
outside that directory. Deleting a missing file is treated as success.

## 7. Example documents

```jsonc
// users
{
  "_id": { "$oid": "675f0c2a9b1e4d0012a3b4c5" },
  "username": "maya_iyer",
  "email": "maya@inkora.demo",
  "password": "$2b$12$…",              // never returned by the API
  "profilePicture": "/images/avatars/maya-iyer.svg",
  "bio": "Maya Iyer writes about artificial intelligence, clean technology and the science that shapes everyday life.",
  "tokenVersion": 0,                   // never returned by the API
  "createdAt": "2026-12-28T09:00:00.000Z",
  "updatedAt": "2026-12-28T09:00:00.000Z"
}
```

```jsonc
// posts
{
  "_id": { "$oid": "675f0d119b1e4d0012a3b4d1" },
  "title": "The Quiet Revolution Inside Small Language Models",
  "desc": "Most conversations about artificial intelligence begin with size…\n\n## Why smaller can be smarter\n…",
  "photo": "/images/covers/small-language-models.svg",
  "userId": { "$oid": "675f0c2a9b1e4d0012a3b4c5" },
  "categories": ["Artificial Intelligence", "Technology"],
  "createdAt": "2026-12-26T09:15:00.000Z",
  "updatedAt": "2026-12-26T09:15:00.000Z"
}
```

```jsonc
// comments
{
  "_id": { "$oid": "675f0d129b1e4d0012a3b4e7" },
  "comment": "The privacy point resonates with me. …",
  "userId": { "$oid": "675f0c2a9b1e4d0012a3b4c6" },
  "postId": { "$oid": "675f0d119b1e4d0012a3b4d1" },
  "createdAt": "2026-12-26T13:15:00.000Z",
  "updatedAt": "2026-12-26T13:15:00.000Z"
}
```

## 8. Validation layers

1. **Route-level validation** (`backend/utils/validation.js`) produces `{ field, message }` pairs
   and returns `422` with a list of all field errors. It reads only explicitly allowed keys, so
   extra properties such as `userId`, `isAdmin` or `tokenVersion` are ignored.
2. **Mongoose schema validation** is a second line of defence (required, length, enum, regex,
   array size/uniqueness). Mongoose `ValidationError` is mapped to `422` by the central error
   handler.
3. **HTTP-level guards** (`middleware/sanitize.js`) reject request bodies containing keys that
   start with `$` or contain `.`, `[` or `]`, blocking operator injection such as
   `{ "email": { "$gt": "" } }`.
4. **Ownership** is always taken from the verified JWT (`req.user._id`), never from a body field.
5. **Uniqueness** is checked in the route for friendly errors and guaranteed by MongoDB unique
   indexes (`409` on duplicate key).

## 9. Seed data

`backend/scripts/seed.js` loads `backend/scripts/seed-data.js` and is **idempotent**:

- **Guard:** throws immediately when `NODE_ENV=production` (also refuses if `MONGO_URL` points
  at production).
- **Matching keys:** authors by `email`, posts by `{ title, userId }`, comments by
  `{ postId, userId, comment }`.
- **Never overwrites:** existing documents are skipped untouched, so edited demo content,
  profile changes and user passwords are preserved. A second run inserts 0 documents.
- **Dates:** staggered `createdAt` values from **7 November 2026** to **26 December 2026** (newest
  first is *The Quiet Revolution Inside Small Language Models*); comment timestamps are
  `publishedAt + hoursAfter`.
- **Demo password:** `InkoraDemo#2026` (override with `SEED_PASSWORD` before running); hashed by
  the normal bcrypt pre-save hook. Development-only accounts on the reserved `.demo` domain.

| Author | Email | Username | Stories | Avatar |
|---|---|---|---|---|
| Maya Iyer | `maya@inkora.demo` | `maya_iyer` | 4 | `/images/avatars/maya-iyer.svg` |
| Arjun Mehta | `arjun@inkora.demo` | `arjun_mehta` | 4 | `/images/avatars/arjun-mehta.svg` |
| Lena Fischer | `lena@inkora.demo` | `lena_fischer` | 4 | `/images/avatars/lena-fischer.svg` |
| Kofi Mensah | `kofi@inkora.demo` | `kofi_mensah` | 4 | `/images/avatars/kofi-mensah.svg` |

**16 stories × 3 comments = 48 comments**, written by the three other authors (no self-comments).
Categories covered: all 8, across Technology (6 stories), Design (5), Science (4), Artificial
Intelligence (2), IoT (4), Web Development (3), Lifestyle (3) and Cybersecurity (2) — a story can
appear in two topics.

| # | Title (newest → oldest) | Author | Topics |
|---|---|---|---|
| 1 | The Quiet Revolution Inside Small Language Models | Maya | Artificial Intelligence, Technology |
| 2 | Why the Web Still Runs on Boring Technology | Arjun | Web Development, Technology |
| 3 | The Return of the Well-Made Book | Lena | Design, Lifestyle |
| 4 | The Sensor Networks Watching Over Our Water | Kofi | IoT, Science |
| 5 | What a Field Biologist Taught Me About Data | Maya | Science, Technology |
| 6 | Passkeys Are Finally Ready for Real Life | Arjun | Cybersecurity, Technology |
| 7 | Slow Interfaces: Designing for Attention, Not Addiction | Lena | Design, Technology |
| 8 | The Hidden Physics of a City Street | Kofi | Science, IoT |
| 9 | Designing AI That Knows When to Say No | Maya | Artificial Intelligence, Design |
| 10 | A Field Guide to Debugging in Production | Arjun | Web Development |
| 11 | A Weekend Without Notifications | Lena | Lifestyle |
| 12 | Smart Cities Need Dumb Pipes | Kofi | IoT, Design |
| 13 | The Batteries Behind a Cleaner Grid | Maya | Science, Technology |
| 14 | The Case for Owning Your Own Website | Arjun | Web Development, Lifestyle |
| 15 | How to Read a Typeface | Lena | Design |
| 16 | When Your Coffee Machine Joins the Botnet | Kofi | Cybersecurity, IoT |

Cover artwork is 16 original SVGs generated by `backend/scripts/generate-artwork.js`
(`backend/images/covers/*.svg`), plus 4 author avatars and `default.svg` in
`backend/images/avatars/`, and `backend/images/default-cover.svg`. Re-running the artwork script
regenerates the same deterministic files.

## 10. Inspecting the data

With MongoDB running locally, either use **MongoDB Compass** (`mongodb://127.0.0.1:27017`) and
open databases `inkora` / `inkora_test` / `inkora_e2e`, or use a one-off Node query from
`backend/`:

```bash
cd backend
node -e "const m=require('mongoose'); const c=require('./config/env'); m.connect(c.mongoUrl).then(async()=>{console.log('users', await m.connection.collection('users').countDocuments()); console.log('posts', await m.connection.collection('posts').countDocuments()); console.log('comments', await m.connection.collection('comments').countDocuments()); await m.disconnect();})"
```

Expected counts after seeding: `users 4`, `posts 16`, `comments 48`.
