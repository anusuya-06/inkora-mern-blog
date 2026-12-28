# Inkora

### Ideas worth sharing.

**Inkora** is a complete blog platform with comments, built on the strict **MERN**
stack — **MongoDB, Express, React and Node.js** — for **Thiranex Full Stack Development
Internship, Task 4**.

Readers browse, search and filter stories without an account. Registered writers publish
stories with uploaded covers, edit or delete their own work, manage a public profile and join
the conversation through comments. Story authors can also moderate comments on their own
stories.

**Repository:** <https://github.com/anusuya-06/inkora-mern-blog>  
**Status (29 December 2026):** Complete and verified locally — backend, frontend, tests,
screenshots and documentation. The interface was deliberately simplified to a plain,
beginner-friendly style on 29 December 2026. **Live URL: not deployed yet** (requires the owner's
MongoDB Atlas and Render accounts). Exact steps are in [`docs/deployment-guide.md`](docs/deployment-guide.md);
no live link is claimed until it is deployed and verified.

---

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Tech stack & strict MERN compliance](#tech-stack--strict-mern-compliance)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Quick start (local)](#quick-start-local)
- [Environment variables](#environment-variables)
- [Seed data & demo accounts](#seed-data--demo-accounts)
- [Scripts](#scripts)
- [Image uploads with Multer](#image-uploads-with-multer)
- [Authentication & security](#authentication--security)
- [REST API summary](#rest-api-summary)
- [Testing](#testing)
- [Postman collection](#postman-collection)
- [Documentation index](#documentation-index)
- [Deployment (MongoDB Atlas + Render)](#deployment-mongodb-atlas--render)
- [Tutorial acknowledgement](#tutorial-acknowledgement)
- [Known limitations & future scope](#known-limitations--future-scope)
- [License](#license)

---

## Screenshots

All images below are real Playwright captures of the production build, stored in
[`screenshots/`](screenshots). The full gallery contains **73 PNGs** at seven viewports
(1920×1080, 1440×900, 1366×768, 768×1024, 430×932, 390×844, 360×800) — see
[`screenshots/README.md`](screenshots/README.md).

| Home (1440×900) | Story & comments (1440×900) |
|---|---|
| ![Inkora home page with the latest stories grid](screenshots/desktop/1440x900-home.png) | ![Inkora story page with readable typography and comments](screenshots/desktop/1440x900-article.png) |

| Write a story (1440×900) | My Blogs (1440×900) |
|---|---|
| ![Create post form with cover uploader, topics and word counter](screenshots/desktop/1440x900-create.png) | ![My Blogs page listing the author's stories](screenshots/desktop/1440x900-my-blogs.png) |

| Profile tabs (1440×900) | Search results (1440×900) |
|---|---|
| ![Owner profile page with tabs and stories](screenshots/desktop/1440x900-profile.png) | ![Search results for calm showing two stories](screenshots/desktop/1440x900-search.png) |

| Mobile home (390×844) | Mobile navigation (390×844) | Mobile comments (390×844) |
|---|---|---|
| ![Inkora mobile home page](screenshots/mobile/390x844-home.png) | ![Inkora mobile navigation drawer](screenshots/mobile/390x844-mobile-nav.png) | ![Inkora mobile comments section](screenshots/mobile/390x844-comments.png) |

---

## Features

### Reading

- Plain home page with a simple heading, topic chips, a latest-stories grid and numbered
  pagination — everything loaded from the API (no hardcoded posts).
- Search by title, description or topic with escaped, case-insensitive matching; search,
  category and page live in the URL so results are shareable and browser Back works.
- Topic filtering across 8 categories (Technology, Artificial Intelligence, Web Development,
  Cybersecurity, IoT, Design, Science, Lifestyle).
- Story page with cover, author, date, topics, computed reading time, safe formatted body,
  author card, related stories and a full comment section.
- Thoughtful loading skeletons, empty states, error states with retry, and a clear 404 page.

### Writing

- **Write** page for authenticated users: title, cover upload with preview/progress/remove,
  multiple topics, description with live word count and reading time, validation that preserves
  the writer's input, and a duplicate-submit guard.
- **Edit story** page with prefilled fields, ownership check in the UI and server, cover
  replacement/removal, and cleanup of the replaced upload.
- **Delete story** with an accessible confirmation dialog; comments and the uploaded cover are
  removed with the story.
- **My Blogs** lists the signed-in writer's stories with counts, pagination and delete.

### Comments

- Guests read comments; a clear prompt invites them to log in (and returns them to the story).
- Signed-in readers post comments, edit their own comments and delete their own comments.
- Story authors can delete (moderate) any comment on their own stories; only comment authors can
  edit their words.
- Live comment counts update in the story header, section heading and related cards; counts are
  computed by aggregation, never stored.
- All comment text is rendered as plain React text, so HTML/script payloads display literally.

### Accounts & profiles

- Registration and login with client + server validation, duplicate checks and generic login
  errors.
- Session survives reload via an httpOnly JWT cookie; protected routes remember where the user
  was going and return them after login or registration.
- Public profiles show picture, username, bio, join date, story count and stories; email and
  owner controls are shown only to the owner.
- Owner tabs: Stories, Edit profile (username, bio, avatar upload/remove), Security (password
  change that invalidates sessions on other devices while keeping the current one) and Danger
  zone (account deletion requiring password and explicit confirmation; removes posts, comments
  and uploaded images).

### Design & accessibility

- Deliberately simple, beginner-friendly layout: one-column home grid (no featured spread or
  hero banner), plain centered auth card, no decorative circles or drop caps, no uppercase
  micro-labels — with the original palette: `#FAF9F6` paper, `#FFFFFF` surface, `#191919` ink,
  `#626262` muted, `#176B52` accent (`#10513E` hover), `#E5E5E0` borders.
- Inter for headings and interface text, Source Serif 4 for story bodies, Playfair Display for
  the Inkora wordmark — bundled via Fontsource (no external font requests).
- **React Icons** only. No purple gradients, glassmorphism, emoji, fake metrics, lorem ipsum,
  broken images or horizontal scroll.
- Skip link, semantic landmarks, labelled fields with `aria-invalid`/`aria-describedby`, visible
  focus rings, keyboard-operable menus/topic chips, focus-trapped dialogs, `aria-live` toasts
  and reduced-motion support.
- Responsive from 360 px phones to 1920 px desktops: desktop nav at ≥ 1024 px, tablet search at
  768–1023 px, mobile search panel and drawer menu below 768 px.

---

## Tech stack & strict MERN compliance

| Layer | Technology | Version | Where |
|---|---|---|---|
| **M**ongoDB | MongoDB Community Server (local) / MongoDB Atlas (production-ready) | 8.2.12 locally | `backend/models/`, `backend/config/database.js` |
| ODM | Mongoose | 9.13.7 | `backend/models/` |
| **E**xpress | Express | 5.3.0 | `backend/app.js`, `backend/routes/` |
| **R**eact | React + React DOM (JavaScript/JSX) | 19.3.1 | `frontend/src/` |
| Build | Vite + `@vitejs/plugin-react` | 8.4.6 / 6.4.0 | `frontend/vite.config.js` |
| Styling | Tailwind CSS, PostCSS, Autoprefixer | 3.4.19 / 8.5.35 / 10.7.1 | `frontend/tailwind.config.js`, `postcss.config.js`, `src/index.css` |
| Routing / HTTP | React Router DOM, Axios | 7.18.8 / 1.23.0 | `frontend/src/App.jsx`, `src/services/api.js` |
| Icons / fonts | React Icons; Fontsource variable fonts | 5.7.0 | `frontend/src/`, `main.jsx` |
| **N**ode | Node.js | developed on 25.8.1 (`engines >= 20`) | `backend/index.js`, scripts |
| Auth | bcrypt, jsonwebtoken, cookie-parser | 6.0.0, 9.0.3, 1.4.7 | `backend/models/User.js`, `utils/tokens.js`, `middleware/verifyToken.js` |
| Security | Helmet, express-rate-limit, cors | 9.0.0, 8.7.6, 2.8.6 | `backend/app.js`, `middleware/` |
| Uploads | Multer (disk storage) | 2.5.0 | `backend/middleware/upload.js`, `routes/upload.js` |
| Config | dotenv | 18.0.10 | `backend/config/env.js` |
| Tooling | nodemon, concurrently, ESLint + plugins, Vitest, Playwright | see lockfiles | root + package configs |

**Strict compliance:** no PostgreSQL, MySQL, Prisma, Supabase, Firebase, Next.js, TypeScript,
Redux, Zustand, Django, Flask, Bootstrap, Lucide React, `express-session`, Docker or WSL are
used. Authentication is a single stateless JWT-in-httpOnly-cookie system. There are no `.ts` or
`.tsx` files.

> Built as Task 4 in its own directory (`inkora/`), completely separate from Task 3 (NovaCart).

---

## Architecture

A classic three-tier MERN application: a React SPA talks to an Express REST API, which reads and
writes MongoDB through Mongoose and stores uploads with Multer.

```
Browser — React 19 SPA (Vite, Tailwind, React Router, Context API, Axios + CSRF interceptor)
   │  /api/*  JSON + cookies + X-CSRF-Token
   │  /images/*  covers, avatars, uploads
   ▼
Express 5 (Helmet/CSP → CORS → JSON → cookies → CSRF cookie → /images → rate limit
           → origin guard → sanitise → CSRF → routes → SPA fallback in production)
   │                                     │
   ▼                                     ▼
MongoDB: users, posts, comments      backend/images/uploads/ (Multer disk storage)
```

- **Development:** browser → Vite (`http://localhost:5173`) → proxy `/api` and `/images` →
  Express (`http://127.0.0.1:5000`). First-party cookies, no CORS pre-flight.
- **Production:** Express serves the built SPA (`frontend/dist`), `/api`, and `/images` from a
  single HTTPS origin, keeping the same cookie model.
- Full Mermaid diagrams — architecture, entity relationships, authentication flow, blog creation
  with Multer, comment workflow — are in [`docs/architecture.md`](docs/architecture.md).

---

## Project structure

```
inkora/
├── package.json                 Root scripts: setup, dev, build, seed, lint, test, test:e2e
├── render.yaml                  Render Blueprint (single free Node web service)
├── .gitignore                   Ignores node_modules, .env, dist, logs, uploads, test artifacts
├── README.md                    This file
├── PROGRESS.md                  Living build log with actual test results
├── screenshots/
│   ├── README.md                Naming, capture states, regeneration instructions
│   ├── desktop/                 30 PNGs (1920×1080, 1440×900, 1366×768)
│   └── mobile/                  43 PNGs (768×1024, 430×932, 390×844, 360×800 + mobile nav)
├── docs/
│   ├── project-report.md        Full project report
│   ├── architecture.md          Mermaid diagrams + design decisions
│   ├── database-schema.md       Collections, fields, indexes, cascades, seed inventory
│   ├── api-documentation.md     Every endpoint with examples and status codes
│   ├── testing-report.md        Actual test results, defects fixed, gaps
│   ├── requirement-checklist.md Official + tutorial + quality checklist
│   ├── viva-questions.md        25 beginner-friendly viva Q&A
│   ├── demo-script.md           Timed ~2-minute demo script + backup plan
│   ├── deployment-guide.md      Atlas + Render manual walkthrough and troubleshooting
│   ├── postman-collection.json  Postman Collection v2.1 (CSRF pre-request script, tests)
│   └── postman-sample-image.png Real 1×1 PNG for the upload requests
├── backend/
│   ├── index.js                 Startup, MongoDB connect, graceful shutdown
│   ├── app.js                   createApp(): middleware, routes, static, SPA fallback, errors
│   ├── config/                  env.js (validated config), database.js
│   ├── models/                  User.js, Post.js, Comment.js
│   ├── middleware/              verifyToken, csrf, sanitize, upload, rateLimiters, errorHandler
│   ├── routes/                  auth, users, posts, comments, upload
│   ├── utils/                   validation, tokens, files, constants, AppError, asyncHandler
│   ├── scripts/                 seed.js, seed-data.js, reset-db.js, generate-artwork.js
│   ├── tests/                   api.test.js (42), seed.test.js (5), test-utils.js
│   ├── images/                  covers/ (16 SVG), avatars/ (5 SVG), default-cover.svg, uploads/
│   ├── .env.example             Template (no secrets)
│   └── package.json
└── frontend/
    ├── src/
    │   ├── main.jsx, App.jsx, index.css
    │   ├── context/             UserContext.jsx, ToastContext.jsx
    │   ├── services/api.js      Axios client, CSRF retry, API helpers, error normaliser
    │   ├── pages/               Home, PostDetails, CreatePost, EditPost, MyBlogs, Profile,
    │   │                        Login, Register, LogOut, NotFound
    │   ├── components/          17 shared components (Navbar, PostForm, Comment, PostCard, …)
    │   └── utils/               format, validation, pagination, story + 4 unit test files (49)
    ├── e2e/                     Playwright: global setup/teardown, helpers, 01–07 specs, screenshots
    ├── public/favicon.svg
    ├── .env.example
    ├── vite.config.js, playwright.config.js, tailwind.config.js, postcss.config.js
    └── package.json
```

---

## Quick start (local)

### Prerequisites

- **Node.js ≥ 20** and npm (developed and verified on Node `25.8.1`, npm `11.11.0`; Node 20/22
  LTS is recommended for deployment).
- **MongoDB Community Server 8.x** reachable at `mongodb://127.0.0.1:27017` (Windows service,
  `mongod`, or a local/Atlas connection string you control). Docker and WSL are **not** required.
- Git (optional, to clone).
- Google Chrome (for Playwright e2e, or set `PW_CHANNEL=bundled` after installing Chromium).
- MongoDB Compass is optional (GUI inspection).

### 1. Install

```bash
cd inkora
npm run setup
```

`setup` installs root dev tooling (`concurrently`), backend dependencies and frontend
dependencies. Lockfiles are committed for reproducible `npm ci` installs.

### 2. Configure `backend/.env`

```powershell
# Windows PowerShell
Copy-Item backend/.env.example backend/.env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

```bash
# macOS / Linux
cp backend/.env.example backend/.env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Open `backend/.env` and set at least:

```dotenv
NODE_ENV=development
PORT=5000
MONGO_URL=mongodb://127.0.0.1:27017/inkora
JWT_SECRET=<paste the generated 96-character hex secret>
JWT_EXPIRES_DAYS=7
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
CLIENT_URL=http://localhost:5173,http://127.0.0.1:5173
```

> The server validates configuration at boot. It refuses to start if `JWT_SECRET` is shorter
> than 32 characters or still contains the `replace_with…` placeholder from the template.
>
> `frontend/.env` is **optional**: defaults use `/api` and `/images` through the Vite proxy. Copy
> [`frontend/.env.example`](frontend/.env.example) only if you need to override them.

### 3. Start MongoDB and inspect it (optional Compass)

**MongoDB** must be running before seeding or starting the API. Use whichever matches your
installation:

```powershell
# Windows service (if installed as a service)
Get-Service MongoDB

# Or run mongod directly with a data directory of your choice
& "C:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" --dbpath "C:\data\inkora-mongo" --bind_ip 127.0.0.1 --port 27017
```

```bash
# macOS / Linux example
mongod --dbpath ~/data/inkora-mongo --bind_ip 127.0.0.1 --port 27017
```

**Verify:** `mongosh "mongodb://127.0.0.1:27017/inkora" --eval "db.runCommand({ ping: 1 })"` should
return `{ ok: 1 }`.

**MongoDB Compass (optional):**

1. Install Compass from <https://www.mongodb.com/products/compass>.
2. Create a connection with the string `mongodb://127.0.0.1:27017`.
3. Open the `inkora` database after seeding. You will see `users` (4 documents), `posts` (16
   documents) and `comments` (48 documents). Notice that `posts` documents do **not** store
   `commentCount` — it is computed by aggregation at read time. Similarly `password` and
   `tokenVersion` are excluded from default queries (`select: false`).
4. After registering your own account, inspect its user document: the `password` field contains
   a bcrypt hash, never the plain password.

### 4. Seed the development data

```bash
npm run seed
```

This creates (or skips if already present) 4 authors, 16 original stories and 48 comments. It is
**idempotent** and **never overwrites** existing records; it refuses to run when
`NODE_ENV=production`. Run it again to see `0 created` for every collection.

### 5. Run the app

```bash
npm run dev
```

- Frontend (Vite): <http://localhost:5173>
- API (Express): <http://127.0.0.1:5000>
- Health check: <http://127.0.0.1:5000/api/health> → `{ "status": "ok", "database": "connected", … }`

Both processes start together via `concurrently`. Run `npm run dev:backend` or
`npm run dev:frontend` if you prefer separate terminals.

### 6. (Optional) Try the production-style single-origin build

```bash
npm run build
# set in backend/.env: SERVE_FRONTEND=true (and NODE_ENV=production for secure cookies)
npm start
```

Express serves the built `frontend/dist` at <http://127.0.0.1:5000> with SPA fallback for
client-side routes, and keeps serving `/api` and `/images` from the same origin. If you switch
`NODE_ENV=production` locally over HTTP, also set `COOKIE_SECURE=false` for that local test.

---

## Environment variables

### Backend — `backend/.env` (template: [`backend/.env.example`](backend/.env.example))

| Variable | Default / example | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test` or `production`; production disables seeding and defaults to secure cookies |
| `PORT` | `5000` | Express port (Render injects its own) |
| `MONGO_URL` | `mongodb://127.0.0.1:27017/inkora` | MongoDB connection string (local or Atlas `mongodb+srv://…`) |
| `TEST_MONGO_URL` | `mongodb://127.0.0.1:27017/inkora_test` | Test database; name must end with `_test` |
| `JWT_SECRET` | *(required; generate a random 48-byte hex string)* | Signs JWTs; ≥ 32 characters, placeholder rejected |
| `JWT_EXPIRES_DAYS` | `7` | Token lifetime, integer 1–90 |
| `COOKIE_SECURE` | `false` in dev, `true` in production | Adds `Secure` to auth/CSRF cookies; forced `true` when SameSite is `none` |
| `COOKIE_SAME_SITE` | `lax` | `lax`, `strict` or `none` |
| `CLIENT_URL` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins (CORS + Origin guard) |
| `TRUST_PROXY` | `false` (`true` on Render) | Trusts one reverse-proxy hop for real client IPs in rate limiting |
| `SERVE_FRONTEND` | `false` in dev; defaults to `true` in production | Serve `frontend/dist` + SPA fallback from Express when the build exists |
| `AUTH_RATE_LIMIT` / `AUTH_RATE_WINDOW_MINUTES` | `10` / `15` | Login + register requests per IP per window |
| `GLOBAL_RATE_LIMIT` / `GLOBAL_RATE_WINDOW_MINUTES` | `500` / `15` | API requests per IP per window |
| `SEED_PASSWORD` *(optional, scripts only)* | `InkoraDemo#2026` | Overrides the demo password when seeding a fresh development database |

### Frontend — `frontend/.env` (optional; template: [`frontend/.env.example`](frontend/.env.example))

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `/api` | Base path for API calls; production single-origin uses `/api` |
| `VITE_IMAGE_URL` | `/images` | Base path for images |
| `VITE_API_PROXY_TARGET` | `http://127.0.0.1:5000` | Where Vite dev/preview proxies `/api` and `/images` |

Real `.env` files are git-ignored. Only `.env.example` templates with placeholders are committed.

---

## Seed data & demo accounts

The seed script creates fictional authors and original articles about technology, design,
science and modern life. It is intended for **local development and demos only**.

| Author | Email | Username | Topics |
|---|---|---|---|
| Maya Iyer | `maya@inkora.demo` | `maya_iyer` | AI, clean technology, science |
| Arjun Mehta | `arjun@inkora.demo` | `arjun_mehta` | Open web, developer tools, security |
| Lena Fischer | `lena@inkora.demo` | `lena_fischer` | Design, typography, lifestyle |
| Kofi Mensah | `kofi@inkora.demo` | `kofi_mensah` | IoT, urban infrastructure, applied science |

**Demo password (development only):** `InkoraDemo#2026` (unless `SEED_PASSWORD` was set when
seeding). All four accounts have 4 stories each; each story has 3 comments written by the other
authors. No account comments on its own story. Seeded stories are staggered between 7 November
and 26 December 2026 so "latest" sorting is meaningful; the newest story in the feed is *"The
Quiet Revolution Inside Small Language Models"* by Maya Iyer.

**What the seed guarantees**

- 4 authors, 16 stories, 48 comments, all 8 categories represented.
- Matched by natural keys (author email, story title + author, exact comment text); existing
  records are **never modified** and only missing records are recreated.
- Refuses to run when `NODE_ENV=production`; the production Atlas database should contain only
  real accounts created through the live site.
- Original generated SVG artwork for all 16 covers, 4 author avatars, a default avatar and a
  default cover (`backend/scripts/generate-artwork.js`); no third-party image licences.

Useful seeded URLs: `/?search=calm` (2 results), `/?search=attention` (2), `/?search=addiction`
(1), `/?category=Design`.

---

## Scripts

### Root (`inkora/`)

| Command | What it does |
|---|---|
| `npm run setup` | Install root, backend and frontend dependencies |
| `npm run dev` | Start API (nodemon, `:5000`) and Vite dev server (`:5173`) together |
| `npm run dev:backend` / `npm run dev:frontend` | Start only one side |
| `npm run seed` | Run the idempotent development seed |
| `npm run build` | Build `frontend/dist` with Vite |
| `npm start` | Start the backend with `node index.js` (serves `dist` if `SERVE_FRONTEND=true`) |
| `npm run lint` | ESLint for backend, then frontend |
| `npm test` | Backend tests (47) + frontend unit tests (49) |
| `npm run test:backend` / `npm run test:frontend` | Run one test group |
| `npm run test:e2e` | Build frontend, then run the full Playwright suite (42 tests) |

### Backend (`backend/`)

| Command | What it does |
|---|---|
| `npm start` | Start API (`node index.js`) |
| `npm run dev` | Start API with nodemon |
| `npm run seed` | Development seed |
| `npm test` | `api.test.js` (42 tests) then `seed.test.js` (5 tests) against real MongoDB |
| `npm run lint` | ESLint 10 flat config |

### Frontend (`frontend/`)

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on `:5173` |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview build on `:4173` with API proxy |
| `npm run lint` | ESLint for `src/`, `e2e/` and config files |
| `npm run test:unit` | Vitest unit tests (49) |
| `npm run test:e2e` | Playwright (`npx playwright test`); starts its own isolated stack |
| `npm run screenshots` | Run only `e2e/screenshots.spec.js` to regenerate all 73 PNGs |

> **Playwright notes:** e2e uses an isolated API on `127.0.0.1:5055` (database `inkora_e2e`,
> reset + seeded in global setup, dropped in teardown) and `vite preview` on `127.0.0.1:4174`
> serving `dist`. Rebuild after changing `src/` (`npm run test:e2e` does this). Local MongoDB
> must be running on port 27017. Playwright uses installed Google Chrome by default; set
> `PW_CHANNEL=bundled` to use Playwright's Chromium. Development servers on `:5000`/`:5173` are
> untouched and ports are isolated.

---

## Image uploads with Multer

Covers and avatars use `POST /api/upload` (`multipart/form-data`, single file field `image`),
implemented with **Multer 2 disk storage**.

1. **Authenticate first.** `verifyToken` runs before Multer; anonymous callers receive `401`
   without any file being written.
2. **CSRF.** The request needs the `X-CSRF-Token` header like every other write.
3. **Type whitelist.** `fileFilter` accepts only JPEG (`image/jpeg`, `.jpg`/`.jpeg`), PNG
   (`image/png`, `.png`) and WebP (`image/webp`, `.webp`). MIME and original extension must both
   match; SVG, HTML, scripts and double extensions are rejected.
4. **Size limit.** 5 MB maximum; exceeding it returns `413` (Multer `LIMIT_FILE_SIZE` mapped by
   the error handler). A wrong field name returns `400`.
5. **Server-generated safe name.** Files are stored in `backend/images/uploads/` as
   `img-<timestamp>-<24 random hex>.<ext>`. The client filename is never used.
6. **Magic-byte verification.** The first bytes must match JPEG (`FF D8 FF`), PNG or WebP
   (`RIFF….WEBP`). A renamed text/HTML file is deleted immediately and receives `400`.
7. **Static serving.** Files are served at `/images/uploads/<filename>` with
   `X-Content-Type-Options: nosniff`, no directory listing and dotfiles ignored.
8. **Referencing.** The API returns `{ url, filename, size, mimetype }`. The URL is saved as a
   post's `photo` or a user's `profilePicture` through the normal JSON endpoints, where only
   existing `/images/covers/…`, `/images/avatars/…` or `/images/uploads/…` paths are accepted.
9. **Cleanup.** Replacing a post cover or avatar deletes the previous file only if it is under
   `/images/uploads/`. Deleting a post removes its uploaded cover; deleting an account removes
   all its uploaded covers and avatar. Seeded `/images/covers/…` and `/images/avatars/…` artwork
   is never deleted. Cleanup paths are regex-checked and resolved inside `backend/images`.
10. **Git & persistence.** Runtime uploads are git-ignored (`backend/images/uploads/*` except
    `.gitkeep`). Files persist on local disk across restarts. On Render's **free** plan the
    filesystem is ephemeral — see [Deployment](#deployment-mongodb-atlas--render).

Frontend UX: the uploader checks type/size before uploading, shows progress, previews the image
via an object URL, lets the writer remove/replace it, and displays server errors inline. See
[`docs/api-documentation.md`](docs/api-documentation.md#8-uploads--apiupload) for the API details
and [`docs/architecture.md`](docs/architecture.md#4-blog-creation-and-editing-including-multer-uploads)
for the sequence diagram.

---

## Authentication & security

| Concern | Implementation |
|---|---|
| Password storage | bcrypt, 12 rounds, pre-save hook; `password` is `select: false` and stripped from JSON |
| Session | JWT HS256 `{ sub, tv }`, 7-day expiry, sent only in the **httpOnly** `inkora_token` cookie (`SameSite=Lax`, `Secure` in production). No token in `localStorage`/`sessionStorage` |
| Session invalidation | `tokenVersion` compared on every authenticated request; incrementing it on password change invalidates older tokens elsewhere while re-issuing a cookie for the current browser |
| Logout | `POST /api/auth/logout` (CSRF-protected) clears the cookie |
| CSRF | 64-hex `inkora_csrf` double-submit cookie + `X-CSRF-Token` header compared with `timingSafeEqual`; login/register exempt but protected by Origin guard + auth rate limit |
| Origin & CORS | State-changing requests with an untrusted `Origin` are rejected `403`; CORS reflects only origins in `CLIENT_URL` with credentials |
| Rate limiting | Auth endpoints 10 requests / 15 min / IP; global API 500 requests / 15 min / IP; JSON `429` responses |
| Security headers | Helmet with explicit CSP (`default-src 'self'`, scripts from self, bundled fonts, images self/data/blob, frames denied), `nosniff`, referrer policy, `x-powered-by` disabled |
| NoSQL injection | Recursive rejection of keys starting with `$` or containing `.`, `[`, `]` (400); strict field allow-listing; regex-escaped search |
| XSS | React escapes all text; no `dangerouslySetInnerHTML`; story markdown subset rendered as React elements; links limited to `http(s)` with `noopener noreferrer nofollow`; strict CSP |
| Upload safety | See [Multer workflow](#image-uploads-with-multer) |
| Authorisation | Ownership derived only from the verified JWT (`req.user._id`); spoofed `userId`/roles ignored; post edit/delete author-only; comment edit comment-author-only; comment delete comment author or story author; profile edit/delete owner-only |
| Error handling | Central handler maps validation (422), cast (400), duplicate key (409), JSON parse (400), too large (413), Multer limits (413/400); unknown errors return generic 500 without internals |
| Secrets | `.env` git-ignored; `.env.example` placeholders only; JWT secret validated at boot; docs contain no real credentials |

Security controls are covered by backend API tests (headers, CSRF, origin, injection keys, rate
limits, ownership, token revocation, upload validation) and Playwright tests (XSS payloads,
two-user permission matrix, password change, account deletion). See
[`docs/architecture.md`](docs/architecture.md#9-security-controls-defence-in-depth).

---

## REST API summary

Base URL: `http://127.0.0.1:5000/api` (or `/api` through the Vite proxy). JSON in/out; cookies
for auth; `X-CSRF-Token` required on state-changing requests except login/register.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | — | Liveness + database state |
| GET | `/api/auth/csrf` | — | Issue/return CSRF token |
| POST | `/api/auth/register` | — | Create account + sign in (`201`) |
| POST | `/api/auth/login` | — | Sign in + set cookie |
| POST | `/api/auth/logout` | CSRF | Clear auth cookie |
| GET | `/api/auth/refetch` | Cookie | Current user |
| GET | `/api/users/:id` | optional | Public profile (email only for owner) |
| PUT | `/api/users/:id` | owner | Update username/bio/avatar and/or change password |
| DELETE | `/api/users/:id` | owner + password | Delete account and all related content/uploads |
| GET | `/api/posts` | — | List/search/filter/sort/paginate (`search`, `category`, `sort`, `page`, `limit`) |
| GET | `/api/posts/:id` | — | Single story with author + `commentCount` |
| GET | `/api/posts/user/:userId` | — | Stories by one author |
| POST | `/api/posts/create` | required | Publish a story (`201`) |
| PUT | `/api/posts/:id` | author | Edit a story |
| DELETE | `/api/posts/:id` | author | Delete story, its comments and uploaded cover |
| GET | `/api/comments/post/:postId` | — | Comments for a story, newest first |
| POST | `/api/comments/create` | required | Add a comment (`201`) |
| PUT | `/api/comments/:id` | comment author | Edit a comment |
| DELETE | `/api/comments/:id` | comment author or story author | Delete a comment |
| POST | `/api/upload` | required | Upload cover/avatar image (Multer, `201`) |

Errors follow `{ "message": "…", "errors"?: [{ "field", "message" }] }`. Full request bodies,
query rules, examples and status codes are in
[`docs/api-documentation.md`](docs/api-documentation.md).

---

## Testing

All results below are real commands run on **28 December 2026** on Windows 11 with Node
`25.8.1` and MongoDB Community Server `8.2.12`; the frontend lint, unit tests, production build,
Playwright suite and screenshots were re-run after the 29 December 2026 restyle. See
[`docs/testing-report.md`](docs/testing-report.md) for per-test details and defects found/fixed.

| Check | Command | Result |
|---|---|---|
| Backend API integration tests (`node:test`, real Express + MongoDB `inkora_test`) | `cd backend && npm test` | **42 passed, 0 failed** (10 suites) |
| Backend seed/idempotency tests | same | **5 passed, 0 failed** |
| Backend ESLint | `cd backend && npm run lint` | Exit 0 |
| Frontend unit tests (Vitest) | `cd frontend && npm run test:unit` | **49 passed, 0 failed** (4 files) |
| Frontend ESLint | `cd frontend && npm run lint` | Exit 0 |
| Production build | `cd frontend && npm run build` | Success (~1.8 s); JS 458.52 kB (gzip 135.98 kB), CSS 52.15 kB (gzip 10.05 kB) |
| Playwright functional e2e (`01`–`07`) | `cd frontend && npx playwright test e2e/0*.spec.js` | **34 passed** |
| Playwright screenshots | `cd frontend && npm run screenshots` | **8 passed** (7 viewports + matrix check) → 73 PNGs |
| Full combined Playwright run | `cd frontend && npx playwright test --reporter=line` | **42 passed, 0 failed** (2.5 min) |
| Postman collection via Newman 6.2.3 | `newman run docs/postman-collection.json` | **32 requests, 32 test scripts, 34 assertions — 0 failures** (4 s) |
| API health / dev servers | Express `:5000`, Vite `:5173` | `200 OK`, database connected |

**Automated test total: 138 passed, 0 failed** (47 backend + 49 unit + 42 Playwright), plus the
Postman collection run. Non-failing note: npm prints an `EBADENGINE` warning for
`vitest@5.1.2` on Node 25.8.1; the tests still run correctly.

Coverage at a glance:

- **Backend:** security headers/CORS/CSRF/NoSQL-key rejection, auth & duplicates, uploads
  (valid types, fake MIME, size limit, wrong field, traversal, auth-before-disk), profiles &
  account settings, posts CRUD/search/filter/pagination/ownership, comments & moderation,
  two-user API journey, account deletion cascade, rate limiting, seed idempotency and no-overwrite
  behaviour.
- **Frontend units:** formatting, validation rules, pagination helper, story parser.
- **Browser:** home/search/filter/404, auth + redirects + validation, post create/edit/delete
  with uploads, comments + XSS payloads + permission matrix, profile/avatar/password/account
  deletion, mobile views (390 px and 360 px), a two-browser-context author-reader journey, and
  screenshot layout assertions (no horizontal overflow ≤ 1 px, no broken visible images).
- **Not performed:** code-coverage percentage, load/performance testing, Lighthouse/axe-core
  audits, Firefox/WebKit runs, live Atlas/Render deployment tests. Listed honestly as gaps.

---

## Postman collection

[`docs/postman-collection.json`](docs/postman-collection.json) is a Postman Collection v2.1
covering every endpoint. It includes:

- A collection-level pre-request script that generates unique disposable credentials for each
  registration and fetches a CSRF token for every state-changing request.
- Per-request `X-CSRF-Token` headers and tests that save ids (`userId`, `postId`, `commentId`,
  `imageUrl`, `avatarUrl`, …) for later requests.
- A linear flow: Health/CSRF → seeded demo login/refetch/logout → register a fresh reader →
  profile edit/avatar/password change → uploads → browse/create/edit post → comments →
  delete post and account. The seeded demo content is not modified or deleted.
- Multipart upload requests using [`docs/postman-sample-image.png`](docs/postman-sample-image.png)
  (select any JPEG/PNG/WebP under 5 MB if the relative path does not resolve in Postman).

Run it in Postman (import → Collection Runner) or headlessly with
[Newman](https://github.com/postmanlabs/newman) from the project root:

```bash
npx newman run docs/postman-collection.json
```

Requires the API running on `http://127.0.0.1:5000` with the development seed loaded. The
collection was executed with Newman 6.2.3 on 28 December 2026: **44 HTTP requests** (32
collection requests + 12 pre-request CSRF fetches), **32 test scripts**, **34 assertions**, **0
failures** in 4 s; uploaded test files were removed by the cleanup requests.

---

## Documentation index

| Document | What it covers |
|---|---|
| [`PROGRESS.md`](PROGRESS.md) | Living build log, environment, completed items, test results, resolved issues |
| [`docs/project-report.md`](docs/project-report.md) | Formal report: abstract, objectives, design, implementation, testing, results, limitations, references |
| [`docs/architecture.md`](docs/architecture.md) | MERN architecture, request lifecycle, auth flow, Multer blog creation, comment workflow, security table |
| [`docs/database-schema.md`](docs/database-schema.md) | Databases, collections, fields, indexes, relationships, cascades, seed inventory |
| [`docs/api-documentation.md`](docs/api-documentation.md) | Conventions, cURL quick start, every endpoint with bodies/responses/status codes |
| [`docs/testing-report.md`](docs/testing-report.md) | Test inventory per suite, actual results, defects found/fixed, gaps |
| [`docs/requirement-checklist.md`](docs/requirement-checklist.md) | Official requirements, strict MERN compliance, 33-step tutorial coverage, security/UI/docs checklists |
| [`docs/viva-questions.md`](docs/viva-questions.md) | 25 beginner-friendly viva questions with code-referenced answers |
| [`docs/demo-script.md`](docs/demo-script.md) | Timed 2-minute demo, 60-second fallback, backup screenshots |
| [`docs/deployment-guide.md`](docs/deployment-guide.md) | Atlas + Render manual steps, env vars, verification, troubleshooting, free-tier limits |
| [`screenshots/README.md`](screenshots/README.md) | Screenshot naming, viewport matrix, capture states, checks, regeneration commands |
| [`docs/postman-collection.json`](docs/postman-collection.json) | Importable API collection with tests and CSRF handling |

---

## Deployment (MongoDB Atlas + Render)

**Status: not deployed yet.** No live URL is claimed. Deployment requires the project owner's
personal [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and
[Render](https://dashboard.render.com/register) accounts; never share account passwords or commit
secrets.

The recommended design is **one Render Web Service** (Node runtime) connected to one **Atlas
Free cluster**, with Express serving the API, images and built SPA from one HTTPS origin.

Prepared in this repository:

- [`render.yaml`](render.yaml) — Blueprint: free web service in Singapore, build command
  `cd frontend && npm ci --include=dev && npm run build && cd ../backend && npm ci --omit=dev`,
  start `npm start`, health check `/api/health`, env vars (`NODE_ENV`, generated `JWT_SECRET`,
  `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=lax`, `TRUST_PROXY=true`, `SERVE_FRONTEND=true`, rate
  limits) and `MONGO_URL` + `CLIENT_URL` prompted at setup. A paid persistent disk example is
  commented out.
- [`docs/deployment-guide.md`](docs/deployment-guide.md) — exact steps for creating the Atlas
  free cluster, database user, network access and SRV URL; Render Blueprint or manual setup;
  environment variables; verification smoke tests; troubleshooting; security checklist;
  rollback/teardown.

Free-tier facts verified from official documentation on 28 December 2026:

- **Atlas Free cluster (formerly M0):** 512 MB storage, shared RAM/vCPU, ~100 ops/sec, 10 GB
  transfer per week, one free cluster per project, auto-pauses after 30 days with no connections,
  MongoDB 8.0 listed for free clusters.
- **Render free web service:** 512 MB RAM / 0.1 CPU, spins down after 15 minutes idle (next
  request takes about a minute), **ephemeral filesystem** — files uploaded at runtime are lost
  on redeploy, restart or spin-down; persistent disks are only available on paid instances.
  Seeded SVG artwork ships with the build and survives; user-uploaded covers/avatars do not
  unless a paid disk (mount path documented) or external object storage is used. Render's free
  tier is intended for testing/hobby use, not production-grade hosting.

Do **not** run the demo seed against the production Atlas database (`npm run seed` refuses when
`NODE_ENV=production`); register real accounts on the live site instead. Once deployed, verify
with the smoke checklist in §5 of the deployment guide before recording a live URL.

---

## Tutorial acknowledgement

The feature set and build order follow the areas demonstrated by **FullStack Snehasish** in the
*Blog-Market MERN* tutorial — <https://youtu.be/zuye-dYSkS0> and
<https://github.com/snehasishdey333/Blog-Market-MERN>. The reference repository has no written
chapter list or README, so [`docs/requirement-checklist.md`](docs/requirement-checklist.md#3-tutorial-roadmap-coverage-fullstack-snehasish--33-build-steps)
maps its logical build areas into a 33-step tracking sequence: MERN setup, User/Post/Comment
models, register/login/JWT, auth middleware, profile and password/account management, post CRUD,
Multer uploads, search/pagination, comments, and the React pages/components/context.

Inkora is an independent implementation written for the Thiranex Task 4 brief. It deliberately
does **not** copy insecure tutorial patterns: tokens are stored in httpOnly cookies with CSRF
protection instead of `localStorage`; passwords are hashed with bcrypt; ownership comes only
from the verified token; uploads are validated by magic bytes; user text is never injected as
HTML; categories are a validated fixed list; and the UI is an original, deliberately simple
design. All seed articles, comments, artwork and code were written for this project.

---

## Known limitations & future scope

- **No live URL yet** — ready for deployment; see the guide. No live URL will be claimed before
  it is deployed and verified.
- **Ephemeral uploads on free Render** — runtime uploads vanish on redeploy/restart/spin-down;
  use a paid persistent disk or object storage (S3/Cloudinary) for durable uploads.
- **Non-atomic cascades** — post/account deletion is sequential because local MongoDB runs as a
  single node; wrap in transactions on a production replica set.
- **Simple substring search** — no stemming/ranking (`languages` does not match the singular
  "Language"); Atlas Search or text indexes are the next step.
- **Logout is cookie-only** — copied tokens stay valid until expiry unless the password changes;
  a per-session denylist would add server state.
- **No email verification or password reset** — out of scope for this task.
- **Browser/test gaps** — only Chrome/Chromium was automated; no load testing, Lighthouse/axe
  audit or code-coverage gate.
- **Future ideas** — drafts and scheduling, likes/bookmarks/following, notifications, CI via
  GitHub Actions, axe-core accessibility checks, cross-browser Playwright projects.

---

## License

Released under the **MIT License**. You are free to use and adapt the project with attribution.
All seeded articles, comments and generated SVG artwork are original to this project.
