# Inkora — Project Report

**Project:** Inkora — "Ideas worth sharing."
**Programme:** Thiranex Full Stack Development Internship
**Task:** Task 4 — Blog Platform with Comments (MERN stack)
**Report date:** 28 December 2026 (revised 29 December 2026 after the plain-UI restyle)
**Deadline:** 30 December 2026
**Repository:** <https://github.com/anusuya-06/inkora-mern-blog>
**Live demo:** Not deployed yet — see §8 and [`deployment-guide.md`](./deployment-guide.md). No live URL is claimed.

---

## Abstract

Inkora is a complete blogging platform built strictly with the **MERN** stack — **MongoDB**,
**Express**, **React** and **Node.js**. Readers can browse, search and filter a clean story feed
without an account. Registered users can publish stories with uploaded cover images, edit and
delete their own work, maintain a public profile, and participate in threaded comments on any
story. Story authors can moderate (delete) comments left on their stories.

The application was built from an empty folder as a replacement for insecure tutorial patterns:
passwords are hashed with bcrypt (12 rounds), sessions use a single **httpOnly JWT cookie**
instead of `localStorage`, state-changing requests are protected by a **double-submit CSRF token**
and an Origin allow-list, and image uploads are validated by MIME type, extension and real file
signature before being stored under random names. The data layer consists of three MongoDB
collections (`users`, `posts`, `comments`) with ObjectId references, populated author fields and
computed comment counts.

The project includes a development seed (4 fictional authors, 16 original stories, 48 comments
and 8 topics), original generated SVG artwork, 73 real screenshots at seven viewports, a
Postman collection and a full documentation set. On 28 December 2026 (frontend checks re-run
29 December 2026 after the visual restyle) the automated suite passed **138 tests**: 42 backend
API integration tests, 5 seed/idempotency tests, 49 frontend unit tests and 42 Playwright browser
tests (34 functional + 8 screenshot-matrix tests). The Postman collection was executed with
Newman (32 requests, 34 assertions, 0 failures). ESLint passes in both packages and the Vite
production build succeeds.

The only outstanding item is the public deployment, which depends on the owner's personal
MongoDB Atlas and Render accounts; an exact step-by-step guide and a `render.yaml` Blueprint are
provided, and no live URL is claimed until it is actually deployed and verified.

---

## 1. Introduction

### 1.1 Background

A blog platform is a classic full-stack problem: it combines public content delivery, user
accounts, ownership rules, file uploads, relational data expressed in a document database, and a
responsive reading and writing interface. The Thiranex Task 4 brief asks for a blog platform
with comments built with MERN, following the build areas demonstrated by the FullStack Snehasish
tutorial while meeting stricter modern security, UX and documentation requirements.

**Inkora** approaches the problem as a straightforward independent blog rather than a clone of a
generic CRUD dashboard: a calm off-white palette, readable long-form typography, original cover
artwork, clear author identity and a deliberately plain, uncluttered interface that keeps the
writer's attention on the story. On 29 December 2026 the UI was toned down by choice to a
beginner-friendly look — single-column home grid, Inter headings, simple centered auth card, no
featured spread, decorative shapes, drop caps or micro-labels.

### 1.2 Problem statement

Many beginner blog tutorials put JWTs in `localStorage`, store passwords in plain text or with
weak hashing, trust user-supplied ids for ownership, accept any uploaded file without validating
its real content, expose full database errors, or render user text as HTML. Such implementations
satisfy a demo but fail basic security review. At the same time, a well-designed blog needs to
stay approachable: simple navigation, fast search, readable typography, working pagination, and
clear feedback on every form.

Inkora therefore solves two problems together:

1. **Functional:** provide a complete blog lifecycle — read, search, register, log in, write,
   upload a cover, publish, edit, delete, comment, edit/comment moderation, manage a profile,
   change password and delete an account.
2. **Quality:** implement those features with defensible security defaults, an accessible and
   responsive interface, a reproducible development environment, and evidence from real tests.

### 1.3 Objectives

- Build a complete MERN blog platform with user registration, login, authentication, post CRUD,
  image upload and comments.
- Use **only** MongoDB + Mongoose, Express + Node.js, and React (JavaScript/JSX, Vite, Tailwind
  CSS, React Router, Axios, React Icons, Context API, hooks); no forbidden substitutes.
- Implement secure auth: bcrypt hashing, JWT with expiry, httpOnly cookie, CSRF protection,
  ownership checks, rate limiting and security headers.
- Implement Multer uploads safely (authentication before parsing, file type/signature validation,
  size limit, non-guessable filenames, cleanup of replaced/deleted uploads).
- Deliver a clean, accessible, responsive interface from 360 px to 1920 px.
- Provide idempotent, dev-only seed data with original content and artwork.
- Verify everything with real automated tests, real screenshots and honest documentation.
- Prepare deployment assets (Atlas + Render) without asking for or storing account secrets.

### 1.4 Scope

**In scope**

- Public feed, search, category filters, sorting and pagination.
- Registration and login with cookie session persistence.
- Story creation with cover upload, multiple categories, reading time and word count.
- Story editing and deletion (author only), with comment/cover cleanup.
- Comments: create, list, edit own comment, delete own comment; story author can delete comments
  on their story.
- Public profiles, owner profile editing, avatar upload/removal, password change, account deletion.
- Responsive design, loading/empty/error states, toasts, confirmation dialogs, 404 page.
- Seed data, tests, documentation, Postman collection, Render Blueprint.

**Out of scope (deliberately excluded)**

- Social login, email verification, password-reset email delivery, two-factor authentication.
- Rich WYSIWYG editor, drafts/scheduling, likes/follows/bookmarks, notifications.
- Native mobile apps, real-time updates or multi-language content.
- External object storage (S3/Cloudinary) — uploads use local Multer disk storage as required.
- Live deployment performed by the developer — requires the owner's hosting accounts.

---

## 2. Requirement Analysis

### 2.1 Official requirements (Thiranex Task 4)

| Requirement | How Inkora meets it |
|---|---|
| Registration | `POST /api/auth/register`, `/register` page; validation, unique email/username, bcrypt hash, auto-login |
| Login / authentication | `POST /api/auth/login`, `/login`; httpOnly JWT cookie, `verifyToken` middleware, `GET /api/auth/refetch` |
| Create, edit, delete posts | `POST /api/posts/create`, `PUT /api/posts/:id`, `DELETE /api/posts/:id`; `/create-post`, `/edit-post/:id`, `/my-blogs`; server-side ownership |
| Comments | `POST /api/comments/create`, `GET /api/comments/post/:postId`, `PUT /api/comments/:id`, `DELETE /api/comments/:id`; full React UI |
| RESTful APIs + database integration | Express 5 resource routes, consistent JSON/status codes, Mongoose 9 models on MongoDB |
| Submission | Public GitHub repository, this documentation set, Postman collection, `render.yaml`; live URL once the owner deploys |
| Deadline 30 Dec 2026 | Completed locally on 28 Dec 2026; deployment guide ready |

### 2.2 Tutorial roadmap acknowledgement

The build areas follow **FullStack Snehasish's Blog-Market MERN tutorial**
(<https://youtu.be/zuye-dYSkS0>, repository
<https://github.com/snehasishdey333/Blog-Market-MERN>): backend setup, User/Post/Comment models,
register/login with JWT, auth middleware, profile update, post CRUD, Multer uploads, search,
categories, comments, password change, account deletion, React pages (Home, Login, Register,
LogOut, PostDetails, CreatePost, EditPost, MyBlogs, Profile), components (Navbar, Footer,
HomePosts, Comment, Loader) and `UserContext`.

The reference repository has no formal written chapter list or README; the 33-step tracking
sequence in [`requirement-checklist.md`](./requirement-checklist.md#3-tutorial-roadmap-coverage-fullstack-snehasish--33-build-steps)
maps its logical build areas to files in this project. Inkora is an independent implementation
rather than a copy: it deliberately replaces insecure or dated tutorial patterns as listed in
§2.4.

### 2.3 Non-functional requirements

| Area | Target |
|---|---|
| Security | OWASP-aligned controls: hashing, cookie session, CSRF, CSP/Helmet, sanitisation, upload validation, safe errors |
| Usability | Clear navigation, inline validation, loading/empty/error states, keyboard-accessible dialogs and controls |
| Accessibility | Semantic landmarks, skip link, focus-visible rings, ARIA labelling, reduced-motion support |
| Responsiveness | Clean layouts from 360 px phones to 1920 px desktops, no horizontal overflow |
| Maintainability | Modular backend (models/middleware/routes/utils), shared React components, utilities with unit tests, strict ESLint |
| Testability | Isolated test databases, automated API tests, deterministic seed, Playwright e2e environment |
| Dev experience | One-command install/dev/test scripts, `.env.example` templates, idempotent seed, generated artwork |
| Documentation | README, API, schema, architecture, testing, requirements, viva, demo, deployment guides |

### 2.4 Deliberate deviations from the tutorial pattern

| Tutorial pattern | Inkora approach | Reason |
|---|---|---|
| JWT stored in `localStorage` and sent as `Authorization` | JWT in an httpOnly cookie, CSRF token, Origin check | Stops XSS token theft; cookie auth needs CSRF defence, handled explicitly |
| Register/login flows with minimal validation | Server + client validation with field errors, duplicate checks, rate limit | Prevents bad data and brute force |
| `userId` trusted from request body | Ownership always derived from the verified JWT (`req.user._id`) | Prevents spoofing/IDOR |
| Plain Multer upload by MIME/name | Auth before Multer, MIME + extension + magic bytes, random name, path confinement, 5 MB cap | Blocks disguised or executable uploads and traversal |
| HTML/markdown injected into pages | Dependency-free parser renders React text nodes, safe anchors only | Prevents stored XSS |
| Separate `Category` collection | Validated fixed list of 8 topics in one shared constant | Simpler data model, matches the brief's 8 categories and multi-topic posts |
| Copying the tutorial's UI | Original, deliberately simple design system | Deliverable requires a distinct interface; the owner chose a plain look over a polished editorial style |

---

## 3. Technology Stack

### 3.1 Stack actually used (resolved versions from lockfiles)

| Layer | Technology | Version | Role |
|---|---|---|---|
| Database | MongoDB Community Server | 8.2.12 | Stores `users`, `posts`, `comments` |
| ODM | Mongoose | 9.13.7 | Schemas, validation, references, populate, aggregation |
| Runtime | Node.js (local) | 25.8.1 | Runs Express API, scripts and build tooling (`engines >= 20`) |
| Server | Express | 5.3.0 | REST routing, middleware pipeline |
| Security | Helmet 9.0.0, express-rate-limit 8.7.6, cors 2.8.6 | — | Headers/CSP, rate limits, allow-listed CORS |
| Auth | jsonwebtoken 9.0.3, bcrypt 6.0.0, cookie-parser 1.4.7 | — | HS256 tokens, password hashing, cookie parsing |
| Uploads | Multer 2.5.0 | — | Disk storage, limits, filter, magic-byte verification |
| Config | dotenv 18.0.10 | — | `.env` loading with startup validation |
| Developer | nodemon 3.1.14, ESLint 10.17.0, concurrently 9.2.1 | — | Reload, lint, parallel dev scripts |
| UI library | React / React DOM | 19.3.1 | Component SPA |
| Build | Vite 8.4.6, @vitejs/plugin-react 6.4.0 | — | Dev server, proxy, production build |
| Styling | Tailwind CSS 3.4.19, PostCSS 8.5.35, Autoprefixer 10.7.1 | — | Utility CSS and design tokens |
| Routing / HTTP | react-router-dom 7.18.8, axios 1.23.0 | — | Client routing, API client |
| Icons / fonts | react-icons 5.7.0; Fontsource variable Inter, Playfair Display, Source Serif 4 | — | Icons and bundled typography |
| Testing | node:test (built-in), Vitest 5.1.2, Playwright 1.66.1 | — | Backend, unit, browser e2e and screenshots |

### 3.2 Strict MERN compliance

- Used: JavaScript/JSX, MongoDB/Mongoose, Express on Node.js, React with Vite, Tailwind CSS 3,
  PostCSS, Autoprefixer, React Router DOM, Axios, React Icons, Context API and hooks.
- **Not used anywhere:** PostgreSQL, MySQL, Prisma, Supabase, Firebase, Next.js, TypeScript,
  Redux, Zustand, Django, Flask, Bootstrap, Lucide React, `express-session`, Docker or WSL.
- Authentication is a single stateless first-party JWT cookie system; no tokens or passwords are
  stored in `localStorage` or `sessionStorage`.

### 3.3 Why these choices

- **MongoDB** fits document-shaped blog content and native arrays of categories, and is required
  by the MERN brief.
- **httpOnly cookie + CSRF** removes token access from JavaScript while keeping stateless auth.
- **Vite + React 19 + Tailwind 3** give fast builds, a small dependency set and a custom design
  system without a heavy component library.
- **Context API** is sufficient for only two global concerns (auth user and toasts); server data
  is fetched locally per page.
- **Vitest** reuses the Vite configuration for utility tests; **Playwright** exercises the real
  production build in a browser; **node:test** covers the backend against a real MongoDB.

---

## 4. System Design

### 4.1 High-level architecture

Inkora is a three-tier MERN application. In development, the browser talks to the Vite dev
server, which proxies `/api` and `/images` to Express, so cookies are first-party. In
production, Express serves the built React app (`frontend/dist`), the REST API and the image
directory from a **single origin**, which again keeps cookies first-party and avoids CORS in
normal use. Detailed diagrams (MERN architecture, entity relationships, auth flow, blog creation
with Multer, comment workflow) are in [`architecture.md`](./architecture.md).

```
React SPA (pages + components + Context + Axios)
        │  /api (JSON, cookies, X-CSRF-Token), /images (static)
        ▼
Express 5 — Helmet/CSP → CORS → JSON → cookies → CSRF cookie → /images
          → rate limit → originGuard → sanitize → csrfProtection → routes
        │                                   │
        ▼                                   ▼
MongoDB (users, posts, comments)     backend/images/uploads (Multer)
```

### 4.2 Data model

Three collections with ObjectId references; image files live on disk and MongoDB stores
root-relative paths.

```
users (1) ────< posts (1) ────< comments >──── (1) users
```

| Collection | Key fields | Constraints |
|---|---|---|
| `users` | `username`, `email`, `password`, `profilePicture`, `bio`, `tokenVersion`, timestamps | unique username/email; bcrypt hash `select:false`; hidden `tokenVersion`; JSON transforms strip `password`, `tokenVersion`, `__v` |
| `posts` | `title`, `desc`, `photo`, `userId`, `categories`, timestamps | `userId` ref User; 1–5 unique categories from 8 topics; indexes on `createdAt`/`userId` |
| `comments` | `comment`, `userId`, `postId`, timestamps | refs to User and Post; compound index `{ postId, createdAt }`; sorted newest first |

**Relationships and cleanup:** `commentCount` is computed with a `$group` aggregation on every
post read rather than stored. Deleting a post deletes its comments and uploaded cover. Deleting
an account deletes its posts, all comments it wrote, all comments on its posts, and its uploaded
images. These cascades are sequential operations (documented limitation: no replica-set
transaction on a local single-node MongoDB). Full field tables, indexes, sample documents and
seed inventory are in [`database-schema.md`](./database-schema.md).

### 4.3 API design

The API is RESTful with JSON input/output and conventional status codes (`200`/`201` success,
`400` malformed, `401` unauthenticated, `403` forbidden/CSRF/origin, `404` missing, `409`
duplicate, `413` too large, `422` validation, `429` rate-limited, `500` generic server error).
Every error has `{ "message": "…" }`, and validation errors add
`errors: [{ "field", "message" }]`.

| Resource | Endpoints |
|---|---|
| Platform | `GET /api/health` |
| Auth | `GET /api/auth/csrf`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/refetch` |
| Users | `GET /api/users/:id`, `PUT /api/users/:id`, `DELETE /api/users/:id` |
| Posts | `GET /api/posts`, `GET /api/posts/:id`, `GET /api/posts/user/:userId`, `POST /api/posts/create`, `PUT /api/posts/:id`, `DELETE /api/posts/:id` |
| Comments | `GET /api/comments/post/:postId`, `POST /api/comments/create`, `PUT /api/comments/:id`, `DELETE /api/comments/:id` |
| Uploads | `POST /api/upload` (multipart field `image`) |

Full request/response examples, query rules and status tables are in
[`api-documentation.md`](./api-documentation.md).

### 4.4 Authentication, session and CSRF design

1. **Register/login** validates input, hashes/verifies the password with bcrypt (12 rounds) and
   signs a JWT `{ sub: userId, tv: tokenVersion }` (HS256, 7-day expiry by default).
2. The token is sent in the `inkora_token` cookie: `HttpOnly`, `SameSite=Lax` (configurable),
   `Secure` in production, `Path=/`.
3. `verifyToken` verifies signature and expiry, loads the user, and compares the token's `tv`
   with the user's current `tokenVersion`. Changing the password increments `tokenVersion` and
   re-issues a cookie for the current browser, invalidating tokens on other devices.
4. The SPA never stores tokens; on start it calls `GET /api/auth/refetch` to restore the public
   user object. Logout clears the cookie.
5. **CSRF:** a non-httpOnly `inkora_csrf` cookie (64 random hex characters) is issued on request.
   Every state-changing request except login/register must echo it in `X-CSRF-Token`; the server
   compares them with `crypto.timingSafeEqual`. A foreign `Origin` header is rejected. The SPA
   keeps the token in memory and retries once with a fresh token if the cookie rotated.
6. **Other controls:** global (500/15 min) and auth (10/15 min) rate limits per IP; Helmet with an
   explicit CSP; CORS allow-list from `CLIENT_URL`; recursive rejection of `$`/dotted/bracketed
   body keys (NoSQL injection); regex-escaped search; strict allow-listed input fields;
   environment validation at boot.

### 4.5 Upload design (Multer)

`POST /api/upload` runs `verifyToken` **before** Multer, so unauthenticated callers cannot write
files. Multer uses disk storage in `backend/images/uploads/`, one file in field `image`, a 5 MB
limit, and a filter requiring both an allowed MIME type (`image/jpeg`, `image/png`,
`image/webp`) and a matching extension. Stored names are server-generated:
`img-<timestamp>-<24 random hex>.<ext>`. After Multer writes the file, the first bytes are
checked against real JPEG/PNG/WebP signatures; invalid files are deleted immediately. Stored
paths are validated by a strict regex, resolved inside `backend/images`, and cleanup only ever
touches `/images/uploads/…` — seeded covers and avatars are never deleted. Express serves
`/images` statically with `X-Content-Type-Options: nosniff` and without directory listings.

### 4.6 Frontend design

- **Routing:** `/` (Home), `/login`, `/register`, `/posts/:id`, `/create-post` (protected),
  `/edit-post/:id` (protected + client ownership check), `/my-blogs` (protected), `/profile`
  (protected redirect), `/profile/:id` (public/owner), `/logout`, `*` (404).
- **State:** `UserContext` (user, initializing, login/register/logout, refresh) and
  `ToastContext` (success/error/info, ARIA live region). Page data is fetched in effects with
  cancellation guards. Home keeps `search`, `category` and `page` in the URL so searches are
  shareable and Back works.
- **Components:** Navbar (desktop nav, tablet/mobile search, avatar menu, mobile drawer), Footer,
  PostCard, HomePosts, Pagination, PostForm (shared create/edit, cover uploader with preview,
  multi-category chips, word counter, live reading time, submit guard), Comment, StoryContent,
  ConfirmDialog (focus trap, Escape), AuthShell, Avatar, Loader skeletons, EmptyState,
  ErrorMessage, ProtectedRoute, ScrollToTop, Menu.
- **Story rendering:** `utils/story.js` parses a small markdown subset (paragraphs, `#`/`##`/`###`
  headings, `>` quotes, lists, bold/italic/code and http(s) links). Every token is rendered as
  React text nodes; raw HTML is never interpreted. Comments are plain text rendered by React.
- **Design system:** paper `#FAF9F6`, surface `#FFFFFF`, ink `#191919`, muted `#626262`, accent
  `#176B52`, accent hover `#10513E`, borders `#E5E5E0`; Inter for headings and interface text,
  Source Serif 4 for story bodies, Playfair Display only for the Inkora wordmark; deliberately
  plain layout after the 29 Dec 2026 tone-down restyle (no featured spread, split auth artwork,
  decorative background shapes, drop caps or uppercase micro-labels); React Icons only; no
  purple gradients, glassmorphism, emoji, fake metrics, lorem ipsum or external images.
- **Accessibility:** skip link, landmarks (`header`, `nav`, `main`, `footer`, `article`), labelled
  fields with `aria-invalid`/`aria-describedby`, visible focus rings, keyboard-operable topic
  chips and menus, focus-trapped dialogs, reduced-motion CSS.

---

## 5. Implementation

### 5.1 Development method

The project followed an incremental, test-as-you-build approach in phases:

| Phase | Main work | Verification gate |
|---|---|---|
| 1. Environment & scaffold | Node/npm/Git/gh checks, portable MongoDB 8.2.12, root scripts, `.gitignore`, env templates | MongoDB reachable on `127.0.0.1:27017` |
| 2. Backend core | Config validation, DB connection, models, middleware, routes, error handling | Manual requests + health check |
| 3. Backend hardening & seed | CSRF, sanitise, uploads, rate limits, generated SVG artwork, idempotent seed, reset guard | **47 backend tests** pass, backend ESLint clean |
| 4. Frontend | Design tokens, layouts, pages, forms, comments, profiles, API client | Frontend ESLint + unit tests + production build |
| 5. Browser testing | Isolated Playwright stack (`inkora_e2e`), 34 functional tests, screenshot spec, visual review | **42 Playwright tests** pass, 73 screenshots reviewed |
| 6. Documentation & delivery | README, `docs/*`, Postman collection, `render.yaml`, progress log, Git commits, GitHub push | Docs links checked, no secrets in Git |

Work was recorded in [`PROGRESS.md`](../PROGRESS.md) with errors and fixes. The initial build and
verification happened on 28 December 2026. On 29 December 2026, at the owner's request, the UI was
toned down to a plain beginner-friendly style and the frontend checks, all 42 Playwright tests and
all 73 screenshots plus the documentation were regenerated. NovaCart (Task 3) was kept in its own
directory and was not modified.

### 5.2 Backend implementation highlights

- **`app.js` (`createApp`)** builds an app with injectable rate limits so tests can use high
  limits and lower them for the rate-limit test. It disables `x-powered-by`, applies Helmet with
  explicit CSP directives, allow-listed CORS, JSON parsing limited to 200 KB, cookie parsing,
  CSRF cookie issuance, static `/images`, API rate limiting, origin guard, recursive key
  sanitisation, CSRF checks, routes, production SPA serving, JSON 404 and the central error
  handler.
- **`index.js`** validates environment variables, connects to MongoDB, starts the server and
  handles `SIGINT`/`SIGTERM` gracefully.
- **`config/env.js`** loads `backend/.env`, validates node env, MongoDB URL, JWT secret (≥ 32
  characters, rejects placeholders), numeric ranges, booleans, `COOKIE_SAME_SITE`/`COOKIE_SECURE`
  interplay (SameSite `none` forces Secure) and URL lists, failing fast with clear messages.
- **Models:** `User` has a pre-save bcrypt hook and JSON transforms; `Post` validates 1–5
  categories, trims text, and defines indexes for latest feed and per-author queries; `Comment`
  defines the compound `{ postId, createdAt }` index.
- **`utils/validation.js`** centralises field validation and returns `{ errors[], value }` with
  only recognised fields copied, preventing mass assignment.
- **Routes:** auth (register, login, logout, refetch, csrf), users (public/owner profile,
  update, password change, account deletion), posts (list/filter/search/paginate, single,
  per-author, create, update, delete), comments (list, create, edit, delete with moderation),
  upload.
- **Error mapping:** Mongoose `ValidationError` → 422, `CastError` → 400, duplicate key `11000` →
  409, malformed JSON → 400, entity-too-large → 413, Multer `LIMIT_FILE_SIZE` → 413,
  `LIMIT_UNEXPECTED_FILE` → 400; unknown errors return a generic 500 and are logged server-side.
- **Seed:** `scripts/seed-data.js` holds 4 authors, 16 original articles and 48 comments (3 per
  article, never self-comments; all 8 topics covered; staggered dates 7 Nov–26 Dec 2026).
  `scripts/seed.js` refuses `NODE_ENV=production`, matches records by natural keys, creates only
  what is missing and never overwrites existing documents. `scripts/reset-db.js` only drops
  database names ending in `_test` or `_e2e`. `scripts/generate-artwork.js` generates the 16
  cover SVGs, 4 author avatars, default avatar and default cover from one repeatable source.

### 5.3 Frontend implementation highlights

| Screen | Implementation |
|---|---|
| Home | Plain "Latest stories" heading, topic chips, search field, single latest-stories card grid (all 10 first-page posts), pagination, skeleton loaders, empty/error states; URL-driven search/category/page |
| PostDetails | Article with cover, topic chips, author line, reading time, formatted body, author card, related stories, comments; owner Edit/Delete with confirm dialog; safe handling of unknown category and missing posts |
| PostForm / Create / Edit | Title, cover upload with progress/preview/remove, topic add/remove chips, description textarea with live word count and reading time, validation, preserved input, duplicate-submit guard, owner check on edit |
| My Blogs | Author's stories with counts, pagination (6 per page), delete with confirmation; handles deletion on last page |
| Profile | Keyed by route id; public view or owner tabs (Stories, Edit profile, Security, Danger); avatar upload/remove, bio/username update, password change, account deletion requiring password + explicit dialog |
| Login / Register / LogOut | Centered bordered card auth layout, inline validation, redirect back to intended page, signed-in redirects, logout confirmation |
| NotFound | Simple centered 404 card with navigation back home |

The API client (`frontend/src/services/api.js`) centralises Axios configuration (`withCredentials`
not needed same-origin, `X-CSRF-Token` header), CSRF bootstrap and one-time retry on CSRF failure,
error normalisation (`message`, `status`, `fieldErrors`), and convenience helpers for each
resource.

### 5.4 Seed content and artwork

- **Authors:** Maya Iyer (`maya_iyer`, AI/clean technology/science), Arjun Mehta (`arjun_mehta`,
  open web/developer tools/security), Lena Fischer (`lena_fischer`, design/typography/lifestyle),
  Kofi Mensah (`kofi_mensah`, connected devices/urban infrastructure/applied science).
- **Stories:** 16 titles across the 8 topics, including "The Quiet Revolution Inside Small
  Language Models" (newest story, AI + Technology), "Why the Web Still Runs on Boring
  Technology", "The Return of the Well-Made Book", "Slow Interfaces: Designing for Attention, Not
  Addiction", "Passkeys Are Finally Ready for Real Life", "The Sensor Networks Watching Over Our
  Water", "When Your Coffee Machine Joins the Botnet" and "How to Read a Typeface".
- **Comments:** 48 seeded comments, 3 per story, written by the other three authors.
- **Artwork:** all covers, avatars and the default image are original SVG illustrations generated
  by project code; no third-party photographs or icon assets are bundled.

---

## 6. Testing and Quality Assurance

### 6.1 Strategy

| Layer | Tool | Scope |
|---|---|---|
| Backend integration | `node:test` + real HTTP server + MongoDB `inkora_test` | Full API behaviour through the real middleware stack |
| Seed integrity | `node:test` + `inkora_test` | Dataset shape, idempotency, no-overwrite rule, production refusal |
| Frontend units | Vitest (Node environment) | Formatting, validation, pagination and story parsing utilities |
| Browser end-to-end | Playwright + Chrome | Real production build (`dist`) with preview proxy, isolated API on port 5055 and `inkora_e2e` |
| Screenshots | Playwright | 7 viewports × 10 pages (+ 3 mobile nav) = 73 PNGs with layout assertions |
| Static quality | ESLint 10 flat configs, Vite production build | Backend, frontend source, e2e specs, config; build output |
| Manual/visual | Browser walkthrough and screenshot inspection | Layout, typography, states, responsive issues |

### 6.2 Actual results (28 December 2026)

| Check | Command | Result |
|---|---|---|
| Backend API tests | `cd backend && npm test` | **42 passed, 0 failed** (10 suites, ~6.1 s) |
| Backend seed tests | (same command, second file) | **5 passed, 0 failed** (~2.2 s) |
| Backend lint | `cd backend && npm run lint` | Exit 0 |
| Frontend unit tests | `cd frontend && npm run test:unit` | **49 passed, 0 failed** (4 files) |
| Frontend lint | `cd frontend && npm run lint` | Exit 0 |
| Production build | `cd frontend && npm run build` | Success (~1.8 s; JS 458.52 kB / gzip 135.98 kB; CSS 52.15 kB / gzip 10.05 kB) |
| Playwright functional | `cd frontend && npx playwright test e2e/0*.spec.js` | **34 passed** |
| Playwright screenshots | `cd frontend && npm run screenshots` | **8 passed**, 73 PNGs |
| Full combined Playwright run | `cd frontend && npx playwright test --reporter=line` | **42 passed, 0 failed** (2.5 min; re-run after 29 Dec restyle) |
| Postman collection (headless) | `newman run docs/postman-collection.json` (Newman 6.2.3) | **32 requests, 32 test scripts, 34 assertions — 0 failures** (4 s) |
| API health | `GET http://127.0.0.1:5000/api/health` | `200`, `status: ok`, `database: connected` |
| Dev servers | Express `:5000`, Vite `:5173` | Both reachable (`200`) |

**Automated total:** 42 + 5 + 49 + 42 = **138 tests passed, 0 failed**.

### 6.3 Coverage highlights

- **Security:** Helmet headers/CSP; CORS allow-list; CSRF failure 403 for missing/mismatched
  header; untrusted Origin 403; NoSQL operator keys 400; auth rate limit 429; generic 401 for
  wrong credentials; old token invalid after password change; cross-user 403s; client-supplied
  `userId` ignored.
- **Uploads:** anonymous upload rejected before disk write; real PNG/JPEG/WebP accepted with
  server-generated names; fake MIME/extension rejected; > 5 MB → 413; wrong field name → 400;
  traversal filenames ignored; replaced/deleted uploads removed from disk while seeded files stay.
- **Posts & comments:** validation; default cover; populated authors; computed `commentCount`;
  search (escaped, case-insensitive, `calm` → 2 stories), category, sort, pagination and invalid
  query parameters; comment moderation permissions; cascade cleanup.
- **Browser flows:** Home/search/filter/404; auth validation, register/log in/out, redirects,
  duplicates; create with cover upload, edit, replace/remove cover, ownership, delete, My Blogs;
  comments incl. HTML/script payloads rendered as text; profile edit/avatar/password/account
  deletion; mobile navigation and overflow checks; a two-browser-context journey between an
  author and a reader.
- **Screenshots:** every capture asserts horizontal overflow ≤ 1 px and no broken visible images;
  files are > 6 KB; a matrix test confirms all 73 expected files exist.

Full per-test detail, defects found and fixed, caveats and remaining gaps are in
[`testing-report.md`](./testing-report.md).

### 6.4 Non-failing observations

- npm prints an `EBADENGINE` warning for `vitest@5.1.2` under Node 25.8.1; tests run correctly.
  A Node 20/22 LTS runtime is recommended for deployment.
- Playwright uses locally installed Google Chrome by default (`channel: 'chrome'`); setting
  `PW_CHANNEL=bundled` uses Playwright's Chromium after installing it.
- No code coverage percentage, load test, Lighthouse/axe-core audit or cross-browser
  (Firefox/WebKit) run was performed; these are listed as gaps rather than claimed results.

---

## 7. Results and Evidence

### 7.1 Deliverables

| Deliverable | Location |
|---|---|
| Complete source (root, backend, frontend) | `inkora/` |
| Seed data and generated artwork | `backend/scripts/seed-data.js`, `backend/images/` |
| Backend tests | `backend/tests/` (47 tests) |
| Frontend unit tests | `frontend/src/utils/*.test.js` (49 tests) |
| Playwright e2e + screenshot spec | `frontend/e2e/`, `frontend/playwright.config.js` (42 tests) |
| Real screenshots | `screenshots/desktop/` (30 PNGs), `screenshots/mobile/` (43 PNGs), `screenshots/README.md` |
| Documentation | `README.md`, `docs/project-report.md`, `api-documentation.md`, `database-schema.md`, `architecture.md`, `requirement-checklist.md`, `testing-report.md`, `viva-questions.md`, `demo-script.md`, `deployment-guide.md` |
| Postman collection + sample image | `docs/postman-collection.json`, `docs/postman-sample-image.png` |
| Render Blueprint | `render.yaml` |
| Progress log | `PROGRESS.md` |

### 7.2 Screenshot matrix

| Viewport | Folder | Pages captured |
|---|---|---|
| 1920×1080, 1440×900, 1366×768 | `screenshots/desktop/` | home, search, login, register, article, comments, create, edit, my-blogs, profile (10 each) |
| 768×1024 | `screenshots/mobile/` | same 10 pages |
| 430×932, 390×844, 360×800 | `screenshots/mobile/` | same 10 pages + mobile-nav (11 each) |

Screenshots are real Playwright captures of the production build with seeded content and
authenticated owner states; guest pages use a logged-out context. Selected images are embedded in
the root [`README.md`](../README.md) and all files are indexed in
[`screenshots/README.md`](../screenshots/README.md).

### 7.3 Functional outcome

All required user journeys work end to end in local testing:

- Guest browses, searches, filters, paginates, reads stories and comments, and sees 404/empty
  states appropriately.
- New user registers, session survives reload, logs out/in, and returns to the page that required
  login.
- Writer uploads a cover, publishes, edits (including replacing/removing cover), sees the story
  in My Blogs, and deletes it with confirmation.
- Reader comments, edits/deletes their own comment; the story author can delete comments on their
  story; counts stay consistent.
- Owner updates profile and avatar, changes password (old password/tokens stop working, current
  session continues), and deletes the account with all related content and uploads removed.
- A second user cannot edit/delete another user's story or comment, even by calling the API
  directly.

---

## 8. Deployment Status and Plan

**Current status: not deployed.** A public URL requires the owner's MongoDB Atlas and Render
accounts, which were not available during development. No live URL is claimed in this report or
the repository.

Prepared assets:

- **`render.yaml`** — Render Blueprint for one free Node web service: build command installs
  frontend dev dependencies and builds `dist`, then installs backend production dependencies;
  start command `npm start`; health check `/api/health`; environment variables for production
  (`NODE_ENV=production`, generated `JWT_SECRET`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=lax`,
  `TRUST_PROXY=true`, `SERVE_FRONTEND=true`, rate limits); `MONGO_URL` and `CLIENT_URL` prompted
  as secrets/values at Blueprint creation.
- **[`deployment-guide.md`](./deployment-guide.md)** — step-by-step Atlas free-cluster creation
  (database user, network access, SRV string), Render Blueprint or manual service setup,
  environment variables, live verification checklist, troubleshooting, custom-domain notes,
  security checklist and rollback.

Verified free-tier constraints (official documentation, December 2026):

- **MongoDB Atlas Free cluster (formerly M0):** 512 MB storage, shared RAM/vCPU, ~100 operations
  per second, 10 GB/week transfer, one free cluster per project, auto-pauses after 30 days idle.
- **Render free web service:** 0.1 CPU / 512 MB RAM, spins down after 15 minutes without traffic
  (cold start around one minute), **ephemeral filesystem** — files uploaded after deploy are lost
  on redeploy, restart or spin-down; persistent disks require a paid instance. Seeded SVG
  artwork is part of the build and survives; runtime uploads do not unless a paid disk (mount path
  documented) or external object storage is added. Render's free tier is intended for hobby
  testing, not production-grade guarantees.

Deploying to a free Render service also means demo seed data should **not** be loaded into the
Atlas production database (`npm run seed` refuses when `NODE_ENV=production`); real accounts and
stories should be created through the live site.

---

## 9. Limitations and Future Scope

### 9.1 Known limitations

| Limitation | Impact | Mitigation / note |
|---|---|---|
| No live URL yet | Reviewer cannot click a deployed demo | `render.yaml` + deployment guide; deploy with owner accounts and re-verify |
| Uploads on ephemeral free hosts | Uploaded covers/avatars disappear on Render spin-down/redeploy | Paid persistent disk mount documented; object storage noted as future work |
| Sequential cascade deletes | Account/post deletion is not atomic on a single-node MongoDB | Wrap in a replica-set transaction in production; local dev has no replica set |
| Substring search only | No stemming or relevance ranking (e.g. `languages` does not match "Language") | Documented; Atlas Search or a text index for scale |
| Logout clears cookie only | A copied token stays valid until expiry unless the password changes | Short expiry (7 days) + `tokenVersion` rotation; token denylist would add state |
| No email verification/password reset | Users cannot recover accounts by email | Out of scope; would need an email provider and tokens |
| Single browser engine tested | Firefox/WebKit behaviour unverified | Playwright can add projects after installing browsers |
| No automated accessibility engine | WCAG compliance not independently certified | Manual + ARIA-aware tests; add axe-core/Lighthouse |
| No load/performance testing | Behaviour under heavy concurrency unmeasured | Add k6/Artillery and indexes as data grows |
| Local single-node MongoDB | No transactions, no replica redundancy | Atlas provides a 3-node replica set in deployment |

### 9.2 Future scope

1. Deploy to Atlas + Render (or an equivalent host with persistent storage) and add live smoke
   tests to CI.
2. Move uploads to S3-compatible object storage while keeping Multer for validation, or retain a
   paid persistent disk.
3. Add CI (GitHub Actions) running lint, unit, API and Playwright tests on every push with
   MongoDB as a service container.
4. Add drafts/scheduling, likes/bookmarks, following authors, and notifications.
5. Add Atlas Search / MongoDB text indexes with relevance ranking and pagination improvements.
6. Add accessibility automation (axe-core) and cross-browser projects; run Lighthouse budgets.
7. Add transactional cascades on a replica set and a per-session token denylist for immediate
   logout revocation.
8. Add email verification and password reset with single-use, time-limited tokens.

---

## 10. Conclusion

Inkora satisfies the Thiranex Task 4 brief for a blog platform with comments using the strict
MERN stack. It goes beyond a basic CRUD implementation by combining a complete reading and
writing experience with modern authentication, CSRF protection, hardened Multer uploads,
ownership enforcement, validation, rate limiting and security headers. Its data model is simple
but consistent, its seed data is original and safe to re-run, and its behaviour is supported by
138 real automated tests, 73 real screenshots, clean linting and a successful production build.

The project is complete locally and ready for submission as a GitHub repository with
documentation. Public hosting is the single remaining owner action; the repository includes a
Render Blueprint and a detailed, verified deployment guide so the live URL can be produced and
checked against the smoke checklist without changing any application code.

---

## 11. References

1. MongoDB — Atlas free cluster limits: <https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/>
2. MongoDB — Data modeling and references: <https://www.mongodb.com/docs/manual/data-modeling/>
3. Mongoose — Schemas, middleware, populate and aggregation: <https://mongoosejs.com/docs/guide.html>
4. Express — Routing and middleware: <https://expressjs.com/en/guide/routing.html>
5. Node.js — Test runner (`node:test`): <https://nodejs.org/api/test.html>
6. React — Learn React (components, hooks, context): <https://react.dev/learn>
7. React Router — Routing: <https://reactrouter.com/>
8. Vite — Guide and build: <https://vite.dev/guide/>
9. Tailwind CSS v3 — Documentation: <https://v3.tailwindcss.com/docs/installation>
10. Axios — Request configuration and interceptors: <https://axios-http.com/docs/intro>
11. Multer — File uploads: <https://github.com/expressjs/multer>
12. RFC 7519 — JSON Web Token (JWT): <https://datatracker.ietf.org/doc/html/rfc7519>
13. OWASP — Password Storage, CSRF Prevention, XSS Prevention, File Upload Cheat Sheets: <https://cheatsheetseries.owasp.org/>
14. MDN — HTTP cookies and `Set-Cookie`: <https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie>
15. Playwright — Documentation: <https://playwright.dev/docs/intro>
16. Render — Deploy for Free, Blueprint spec, Persistent Disks, Outbound IPs: <https://render.com/docs/free>, <https://render.com/docs/blueprint-spec>, <https://render.com/docs/disks>, <https://render.com/docs/static-outbound-ip-addresses>
17. FullStack Snehasish — Blog-Market MERN tutorial (roadmap reference): <https://youtu.be/zuye-dYSkS0> and <https://github.com/snehasishdey333/Blog-Market-MERN>
18. Thiranex Full Stack Development Internship — Task 4 brief (provided task requirements).

---

## Appendix A — Demo accounts and commands

**Seeded development accounts** (development database only; password `InkoraDemo#2026`, or
`SEED_PASSWORD` if set when seeding):

| Author | Email | Username |
|---|---|---|
| Maya Iyer | `maya@inkora.demo` | `maya_iyer` |
| Arjun Mehta | `arjun@inkora.demo` | `arjun_mehta` |
| Lena Fischer | `lena@inkora.demo` | `lena_fischer` |
| Kofi Mensah | `kofi@inkora.demo` | `kofi_mensah` |

**Common commands (run from `inkora/`):**

```bash
npm run setup          # install root, backend and frontend dependencies
npm run seed           # idempotent development seed (refuses production)
npm run dev            # Express API (:5000) + Vite dev server (:5173)
npm run build          # build frontend/dist
npm start              # start backend (serves dist when SERVE_FRONTEND=true)
npm run lint           # ESLint for backend and frontend
npm test               # backend tests + frontend unit tests
npm run test:e2e       # build + full Playwright suite (needs running local MongoDB)
```

## Appendix B — Submission checklist

- [x] Source code, lockfiles and environment templates (no real `.env` or secrets committed)
- [x] Seed data and original generated artwork
- [x] Automated backend, unit and browser tests passing
- [x] 73 real screenshots and gallery documentation
- [x] README and full `docs/` set, Postman collection, `render.yaml`
- [x] Public GitHub repository pushed with meaningful commit history
- [ ] Live URL — pending owner's Atlas + Render accounts (follow `deployment-guide.md`, then
      record the verified URL and submit it with the repository link)
- [ ] Submit the GitHub repository link (and live URL if deployed) through the official Thiranex
      Task 4 submission form before **30 December 2026**.
