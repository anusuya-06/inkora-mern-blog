# Inkora — Requirement Checklist

Verification legend: **Done** = implemented and tested in this workspace; **Done (local)** = verified
on this machine, not deployed; **Pending owner action** = requires the owner's hosting accounts.

This checklist covers the **Thiranex Full Stack Development Internship — Task 4 (Blog Platform
with Comments)**, the strict MERN stack constraints, the course roadmap, and the additional
quality/security requirements in the brief.

## 1. Official Thiranex Task 4 requirements

| # | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | Blog platform with **comments** | Done | Home feed, PostDetails + comments, Create/Edit/Delete, My Blogs, Profile |
| 2 | User **registration** | Done | `POST /api/auth/register`, `/register` page; hashed password, duplicate checks |
| 3 | User **login** | Done | `POST /api/auth/login`, `/login` page; httpOnly JWT cookie |
| 4 | **Authentication** protecting private actions | Done | `verifyToken` middleware on post/comment/upload/profile changes; `ProtectedRoute` in SPA; 401/403 tested |
| 5 | **Create** blog posts | Done | `POST /api/posts/create`, `/create-post`, Multer cover upload |
| 6 | **Edit** blog posts | Done | `PUT /api/posts/:id` (owner only), `/edit-post/:id`; old upload cleanup |
| 7 | **Delete** blog posts | Done | `DELETE /api/posts/:id` (owner only) with confirmation; comments and uploaded cover removed |
| 8 | **RESTful APIs** and **database integration** | Done | Express 5 REST routes, Mongoose 9 models, MongoDB collections `users`, `posts`, `comments`; 42 backend integration tests |
| 9 | **Submission** via GitHub repo, Drive link or live URL | **Pending owner action** | Repository is public at <https://github.com/anusuya-06/inkora-mern-blog>; the owner must submit the form link (and a live URL if deployed) before 30 Dec 2026. Live URL: not deployed yet (see §12) |
| 10 | Deadline **30 December 2026** | On track | Code, tests, screenshots and docs completed 28 Dec 2026 |
| 11 | Kept **separate from Task 3 (NovaCart)** | Done | Everything lives in `D:\New folder\anusuya-portfolio\inkora`; NovaCart untouched |

## 2. Strict MERN stack compliance

### Required technologies actually used

| Layer | Technology | Where |
|---|---|---|
| **M**ongoDB | MongoDB 8.2.12 (local Community Server; Atlas supported for production) + Mongoose 9 | `backend/models/`, `backend/config/database.js` |
| **E**xpress | Express 5, Node.js, JavaScript (CommonJS) | `backend/app.js`, `backend/routes/` |
| **R**eact | React 19.3.1 (JavaScript/JSX), Vite 8, React Router 7, Axios, React Icons, Context API + hooks, Tailwind CSS 3.4, PostCSS 8, Autoprefixer | `frontend/src/` |
| **N**ode | Node.js (developed on v25.8.1; `engines >= 20`), npm, Nodemon | root and backend `package.json` |
| Auth & security | `bcrypt` 6, `jsonwebtoken` 9, `cookie-parser`, `dotenv`, `cors`, `helmet`, `express-rate-limit` | `backend/` |
| Uploads | `multer` 2, disk storage | `backend/middleware/upload.js`, `backend/routes/upload.js` |

### Forbidden technologies — none used

| Not used | Confirmation |
|---|---|
| PostgreSQL, MySQL, Prisma, Supabase, Firebase | No dependencies, no config, no code; data is in MongoDB only |
| Next.js, TypeScript | Vite + plain `.jsx`/`.js`; no `tsconfig`, no `.ts/.tsx` files |
| Redux, Zustand | Context API (`UserContext`, `ToastContext`) + local hooks only |
| Django, Flask | Node.js/Express backend only |
| Bootstrap, Lucide React | Tailwind CSS + `react-icons` only |
| `express-session` / second auth system | Deliberately absent; one stateless JWT-cookie auth system; no tokens or passwords in `localStorage`/`sessionStorage` |
| Docker / WSL requirement | Runs natively on Windows with local `mongod.exe` and npm scripts |
| Outdated / insecure tutorial code | Reimplemented rather than copied (bcrypt instead of plaintext, httpOnly cookie JWT instead of localStorage, validation, CSRF, CSP, ownership checks, file-signature validation) |

## 3. Tutorial roadmap coverage (FullStack Snehasish — 33 build steps)

Reference video: <https://youtu.be/zuye-dYSkS0> · Reference repository:
<https://github.com/snehasishdey333/Blog-Market-MERN>

> The reference is a single long video without a published chapter syllabus. The 33 steps below
> follow the tutorial's logical build order so every topic area it demonstrates is accounted
> for. Inkora implements each step with the stricter security and UX requirements of Task 4
> (see the deliberate deviations after the table).

| Step | Topic demonstrated in the tutorial | Inkora implementation | Status |
|---:|---|---|---|
| 1 | MERN project overview, folder planning | Root `package.json`, `backend/`, `frontend/`, `docs/`, `screenshots/` | Done |
| 2 | Backend setup (Express, nodemon, scripts) | `backend/package.json`, `index.js`, `app.js` (`createApp`) | Done |
| 3 | Environment variables with dotenv | `backend/config/env.js` with strict validation, `.env.example` | Done |
| 4 | Connect to MongoDB with Mongoose | `config/database.js`, `connectDatabase()`, graceful shutdown | Done |
| 5 | User model | `models/User.js` (bcrypt hook, unique username/email, bio, profilePicture, tokenVersion) | Done |
| 6 | Post model | `models/Post.js` (title, desc, photo, userId ref, categories, indexes) | Done |
| 7 | Comment model | `models/Comment.js` (comment, userId ref, postId ref, compound index) | Done |
| 8 | Category model / API | Deliberate deviation: fixed validated enum of 8 topics in `utils/constants.js`; no separate collection (avoids an extra unrequested collection and keeps multi-category posts) | Adapted |
| 9 | Register API | `POST /api/auth/register`: validation, duplicate checks, bcrypt 12, cookie set | Done |
| 10 | Login API with JWT | `POST /api/auth/login`: bcrypt compare, HS256 token with expiry, httpOnly cookie (not JSON token) | Done (hardened) |
| 11 | Auth verification middleware | `middleware/verifyToken.js` (`verifyToken` + soft `attachUser`, tokenVersion check) | Done (hardened) |
| 12 | Logout / current user | `POST /api/auth/logout`, `GET /api/auth/refetch`; frontend `LogOut` page + `UserContext` | Done |
| 13 | Update user profile API | `PUT /api/users/:id` (owner only; username, bio, profilePicture, password) | Done |
| 14 | Create post API | `POST /api/posts/create` (verified owner, default or uploaded cover, categories) | Done |
| 15 | Image upload with Multer | `POST /api/upload` → disk storage, MIME + extension + magic bytes, 5 MB, random names, static `/images` | Done (hardened) |
| 16 | Get all posts + search | `GET /api/posts?search=&category=&sort=&page=&limit=`; escaped regex; author populated; commentCount | Done |
| 17 | Get single post | `GET /api/posts/:id` with populated author and comment count | Done |
| 18 | Update post | `PUT /api/posts/:id`; owner-only, validation, old upload cleanup | Done |
| 19 | Delete post | `DELETE /api/posts/:id`; owner-only, cascades comments + cover | Done |
| 20 | User posts / My Blogs | `GET /api/posts/user/:userId`, `/my-blogs` page with pagination and delete | Done |
| 21 | Change password | `PUT /api/users/:id` with `currentPassword` + `newPassword`; tokenVersion rotation, fresh cookie | Done |
| 22 | Delete account | `DELETE /api/users/:id` with password check; removes posts, comments, uploads, user | Done |
| 23 | Create comment API | `POST /api/comments/create` (auth, post existence, 1–1000 chars) | Done |
| 24 | Comments by post | `GET /api/comments/post/:postId` newest first with populated authors | Done |
| 25 | Edit comment | `PUT /api/comments/:id` (comment author only) | Done |
| 26 | Delete comment | `DELETE /api/comments/:id` (comment author or story author) | Done (extended moderation) |
| 27 | Frontend scaffold | Vite + React 19, Tailwind 3, PostCSS/Autoprefixer, React Router 7, Axios, React Icons, Fontsource fonts | Done |
| 28 | Navbar, Footer, shared layout and styles | `Navbar`, `Menu`, `Footer`, design tokens in `index.css`; responsive desktop/tablet/mobile | Done |
| 29 | Home feed, post cards, loader, pagination | `Home`, `HomePosts`, `PostCard`, `Pagination`, `Loader`, `EmptyState`, `ErrorMessage` | Done |
| 30 | Register / Login / Logout + UserContext | `Register`, `Login`, `LogOut`, `UserContext`, `AuthShell`, `ProtectedRoute` | Done (cookie session) |
| 31 | Post details + comments UI | `PostDetails`, `StoryContent`, `Comment` (add/edit/delete, moderation, counts) | Done |
| 32 | Create/Edit post + My Blogs | `PostForm`, `CreatePost`, `EditPost`, uploader preview, `MyBlogs` | Done |
| 33 | Profile, polish, build & deployment | `Profile` (public + owner tabs), skeletons, toasts, responsive polish, Vite build, docs, `render.yaml`, deployment guide | Done (local); live host pending owner accounts |

**Deliberate deviations from the tutorial (all in line with the Task 4 brief):**

1. **No token in `localStorage`** — JWT lives in an httpOnly cookie; CSRF is handled with a
   double-submit cookie and header; the SPA keeps only the public user object.
2. **No plaintext passwords** — bcrypt with 12 rounds; no password or hash ever leaves the API.
3. **Categories as a validated fixed list** — the brief lists 8 categories and multi-category
   posts; a separate `Category` collection is unnecessary and is not part of the required data
   model.
4. **Multer hardened** — authentication before parsing, magic-byte verification, random file
   names, uploads directory isolation and cleanup of replaced files.
5. **Moderation** — the story author can delete (not edit) comments on their story.
6. **Strict UI** — original, deliberately plain design (Inter headings and interface, Source
   Serif 4 article bodies, Playfair Display wordmark only) instead of copying the tutorial's
   visual template; simplified further on 29 Dec 2026 to remove decorative/editorial flourishes.

## 4. Database models and integrity

| Requirement | Status | Evidence |
|---|---|---|
| `User` fields: username, email, password, profilePicture, bio, timestamps | Done | `backend/models/User.js`; unique email + username; `select:false` password |
| `Post` fields: title, desc, photo, userId, categories, timestamps | Done | `backend/models/Post.js`; `userId` ObjectId ref; 1–5 categories |
| `Comment` fields: comment, userId, postId, timestamps | Done | `backend/models/Comment.js`; both ObjectId refs |
| ObjectId references + `populate` | Done | `routes/posts.js`, `routes/comments.js` populate author with `username profilePicture` |
| Ownership from verified JWT only | Done | `req.user._id` on posts/comments/users; spoofed `userId` ignored (tested) |
| Post deletion removes comments + safely cleans image | Done | `routes/posts.js` DELETE; cleanup via `removeUploadedImage` |
| Account deletion handles posts/comments/images | Done | `routes/users.js` DELETE; 42-test API suite covers cascade |
| Seed data idempotent, never overwrites user data, dev-only | Done | `scripts/seed.js` + 5 seed tests; production guard |
| No sensitive fields in responses | Done | `toJSON` transforms; API tests assert absence of `password`, `tokenVersion`, `__v` |

Full schema and sample documents: [`database-schema.md`](./database-schema.md).

## 5. REST API checklist

| Endpoint | Status | Tests |
|---|---|---|
| `POST /api/auth/register` | Done | Validation, 201 + cookie, duplicates 409, rate limit |
| `POST /api/auth/login` | Done | 200 + cookie, generic 401, 422 empty |
| `POST /api/auth/logout` | Done | Clears cookie; requires CSRF |
| `GET /api/auth/refetch` | Done | 200 valid cookie, 401 without/expired/revoked |
| `GET /api/users/:id` | Done | Public hides email + `isOwner:false`; owner sees email/`postCount` |
| `PUT /api/users/:id` | Done | Owner-only; profile, picture, password; cross-user 403 |
| `DELETE /api/users/:id` | Done | Password verification, cascade + upload cleanup |
| `POST /api/posts/create` | Done | Auth, 422 validation, default cover, ignores spoofed userId, 201 |
| `GET /api/posts` (`?search=`) | Done | 16 seeded, 9/page, search/calm/attention, category, sort, invalid params 400 |
| `GET /api/posts/:id` | Done | Populated author, commentCount, 400/404 |
| `PUT /api/posts/:id` | Done | Owner-only; cover replacement cleanup |
| `DELETE /api/posts/:id` | Done | Owner-only; comments + upload removed |
| `GET /api/posts/user/:userId` | Done | Author filter, 400 invalid, 404 unknown author |
| `POST /api/comments/create` | Done | Auth, validation, post existence, 201 |
| `GET /api/comments/post/:postId` | Done | Newest first, total, 400/404 |
| `PUT /api/comments/:id` | Done | Comment author only (403 otherwise) |
| `DELETE /api/comments/:id` | Done | Comment author or post author; 403 otherwise |
| `POST /api/upload` | Done | Auth first, 201, validation failures, traversal ignored |
| `GET /api/health` | Done | 200 when DB connected |

**Documented additions** beyond the minimum list: `GET /api/auth/csrf`; `put on users` supports
password change; query params `category`, `sort`, `page`, `limit`; `GET /api/users/:id` returns
`isOwner`/`postCount`; post/comment responses include `commentCount`/populated authors. Details
and examples: [`api-documentation.md`](./api-documentation.md).

## 6. Authentication and security checklist

| Control | Status | Evidence |
|---|---|---|
| Passwords hashed with bcrypt | Done | 12 rounds, pre-save hook (`User.js`) |
| JWT with expiry, HS256 algorithm pinned on verify | Done | `utils/tokens.js`; default 7 days (`JWT_EXPIRES_DAYS` 1–90) |
| JWT delivered in httpOnly cookie | Done | `inkora_token`: httpOnly, SameSite (lax default), Secure in prod / when `none` |
| Logout clears cookie | Done | `POST /api/auth/logout`, `UserContext.logout` |
| Session persistence via cookie only | Done | `GET /api/auth/refetch` on app start; no storage APIs for tokens/passwords |
| No password hashes or tokens in responses | Done | Model `toJSON` transforms; tested |
| CSRF protection | Done | Double-submit `inkora_csrf` + `X-CSRF-Token`, constant-time compare; tested 403 + frontend silent retry |
| Restricted CORS | Done | Allow-list from `CLIENT_URL`, credentials enabled; tested allowed vs disallowed origins |
| Origin check on writes | Done | `originGuard`; untrusted browser origins rejected 403 |
| NoSQL-injection prevention | Done | Recursive key check (`$`, `.`, `[`, `]`), explicit field reads, regex escape; tested |
| XSS prevention | Done | React text rendering, no `dangerouslySetInnerHTML`, strict CSP; e2e submits HTML payloads and asserts they stay text |
| Auth rate limiting | Done | 10 / 15 min / IP; tested 429 |
| Global rate limiting | Done | 500 / 15 min / IP |
| Helmet security headers + explicit CSP | Done | `app.js`; tested header + CSP presence |
| Env validation on boot | Done | `config/env.js` fails fast on short/placeholder secret or bad URLs |
| Password change revokes old tokens | Done | `tokenVersion` increment + cookie re-issue; tested in API and e2e |
| `.env` git-ignored, `.env.example` committed | Done | Root `.gitignore`; verified before push |
| Request size limits | Done | JSON 200 KB; upload 5 MB |
| Safe error responses | Done | Central `errorHandler`; 500 hides internals; 404/parse/dup/validation mapped |
| No secrets in repo/docs/screenshots | Done | `.env` excluded; `.env.example` placeholders only; secret scan before push |

## 7. Multer upload checklist

| Requirement | Status | Evidence |
|---|---|---|
| Disk storage in `backend/images/uploads/` | Done | `multer.diskStorage` destination `UPLOADS_DIR` |
| Uploads git-ignored except `.gitkeep` | Done | `.gitignore` rules + `backend/images/uploads/.gitkeep` |
| Unique safe filenames | Done | Server-generated `img-<timestamp>-<24 hex>.<ext>`; client filename ignored |
| JPEG / PNG / WebP only | Done | MIME allow-list + extension match + first-byte signature checks |
| 5 MB limit | Done | `limits.fileSize = 5 * 1024 * 1024` → 413 with JSON message |
| Real MIME/magic-byte validation | Done | `SIGNATURE_CHECKS` in `middleware/upload.js`; tested with fake MIME |
| No traversal / executables | Done | Random names, no client extension trust, `.svg`/`.html`/`.js` etc. rejected; traversal test |
| Authentication required | Done | `verifyToken` runs before Multer; tested anonymous upload rejected and nothing written |
| Static serving | Done | `app.use('/images', express.static(...))` with `nosniff`, no index, dotfiles ignored |
| Default fallback image | Done | `backend/images/default-cover.svg` and `images/avatars/default.svg` |
| Image replacement + safe old-file cleanup | Done | Post PUT and user PUT call `removeUploadedImage` only under `/images/uploads/`; e2e verifies old file removed |
| Relative paths stored | Done | `/images/uploads/…`, `/images/covers/…`, `/images/avatars/…` |
| Persistence across restart (local) | Done | Files live on local disk outside process memory; static path works after server restart |
| Production persistent-storage limitation documented | Done | README + `docs/deployment-guide.md` (Render free filesystem is ephemeral; paid disk/S3 options) |

## 8. Frontend feature checklist

| Feature | Status | Where |
|---|---|---|
| Responsive navbar: logo, Home, search, Write, Login/Register or avatar menu (Profile, My Blogs, Logout) | Done | `Navbar.jsx`, `Menu.jsx` |
| Mobile menu + search | Done | `#mobile-menu`, `#mobile-search`; e2e mobile tests at 390×844 and 360×800 |
| Homepage: heading, latest posts grid, covers, titles, excerpts, author, date, categories, comment count | Done | `Home.jsx`, `PostCard.jsx` |
| Search with URL params, loader, empty state, pagination, errors; no hardcoded lists | Done | `Home.jsx` uses `postApi.list`; e2e covers URL params, empty states and pagination; error state + retry implemented (`ErrorMessage`) and loading states verified in browser runs |
| Create Post: title, cover uploader + preview, multi-category add/remove, description/writing area, word counter, publish, preserve input on validation errors, prevent duplicate submits | Done | `PostForm.jsx`, `CreatePost.jsx`; e2e `03-posts` |
| Edit Post: prefilled, replace/remove cover, save changes, ownership guard | Done | `EditPost.jsx`, `PostForm.jsx` |
| Post Details: full content, author, dates, categories, reading time, comments, owner Edit/Delete with confirmation | Done | `PostDetails.jsx`, `Comment.jsx`, `ConfirmDialog.jsx` |
| My Blogs | Done | `MyBlogs.jsx` |
| Profile: picture, username, email (owner only), bio, article count, posts, edit profile, change password, delete account with password + explicit confirmation | Done | `Profile.jsx`; e2e `05-profile` |
| NotFound page | Done | `NotFound.jsx`, wildcard route |
| Loading / error / empty states on data pages | Done | `Loader.jsx`, `ErrorMessage.jsx`, `EmptyState.jsx` |
| Toasts for feedback | Done | `ToastContext.jsx` |

## 9. UI/UX and design checklist

| Requirement | Status | Evidence |
|---|---|---|
| Simple, consistent style with palette `#FAF9F6 / #FFFFFF / #191919 / #626262 / #176B52 / #10513E / #E5E5E0` | Done | Tailwind tokens in `frontend/tailwind.config.js` |
| Inter headings/UI, Source Serif 4 reading, Playfair Display wordmark only | Done | Fontsource variable packages + `index.css`; tone-down restyle 29 Dec 2026 |
| React Icons only | Done | `react-icons` imports throughout; no icon fonts or emoji |
| Readable article measure | Done | `.article-body` max width 720 px, generous line-height |
| Accessible buttons, labels, dialogs, focus rings | Done | Focus-visible classes, ARIA labels, focus-trapped dialog, skip link |
| No purple gradients, glassmorphism, emoji, fake metrics/reviews, lorem ipsum, broken images, horizontal scroll | Done | Design review + 73 screenshot assertions (overflow ≤ 1 px, zero broken visible images) |
| Responsive from 360 px to 1920 px | Done | Screenshot matrix at 7 viewports; e2e mobile overflow checks |

## 10. Seed data checklist

| Requirement | Status | Evidence |
|---|---|---|
| 4 fictional authors | Done | `maya_iyer`, `arjun_mehta`, `lena_fischer`, `kofi_mensah` (`@inkora.demo`) |
| 16 meaningful original articles | Done | `backend/scripts/seed-data.js`; titles/topics listed in `database-schema.md` |
| ~48 comments | Done | Exactly 48 (3 per story), no self-comments |
| 8 categories | Done | All 8 represented across the 16 stories |
| Original licensed/generated SVG cover artwork | Done | 16 generated SVGs via `scripts/generate-artwork.js`; no third-party photos |
| Idempotent seed, never overwrites real user data | Done | Verified by 5 seed tests (second run inserts 0; edited fields untouched) |
| Dev-only demo accounts | Done | Seed refuses `NODE_ENV=production`; password documented as local-only |

## 11. Testing, documentation and repository checklist

| Item | Status | Evidence |
|---|---|---|
| Backend tests (auth, models, seed, CRUD, search, uploads, ownership, comments, cascade) | Done | 42 API + 5 seed = **47 passed** |
| Frontend unit tests | Done | **49 passed** (4 files) |
| ESLint backend + frontend | Done | Both exit 0 |
| Frontend production build | Done | `vite build` succeeds (see testing report) |
| Backend startup + health | Done | Local API started, `GET /api/health` 200 |
| Playwright browser tests | Done | **42 passed** (34 functional + 8 screenshot tests, 2.5 min after 29 Dec restyle) |
| Missing README, API docs, schema, architecture, testing report | Done | `README.md`, `docs/*` |
| Viva Q&A (25), 2-minute demo script, deployment guide, Postman collection | Done | `docs/viva-questions.md`, `docs/demo-script.md`, `docs/deployment-guide.md`, `docs/postman-collection.json`; Newman 6.2.3 run: 32 requests / 34 assertions / 0 failures |
| Diagrams: MERN architecture, relationships, auth flow, blog creation, comment workflow | Done | Mermaid diagrams in `docs/architecture.md` |
| Screenshots at all 7 viewports, desktop + mobile folders | Done | 73 PNGs, `screenshots/README.md` |
| Git repo with meaningful commits, no secrets, lockfiles committed | Done | Public repo <https://github.com/anusuya-06/inkora-mern-blog> (branch `main`, milestone commits for scaffold → backend → seed → frontend → tests → screenshots → deployment → docs); `.env` and uploads excluded, secret scan clean |
| Tutorial acknowledgement | Done | README + this document |

## 12. Deployment checklist

| Item | Status | Notes |
|---|---|---|
| Atlas + Render free-tier facts verified from official docs (Dec 2026) | Done | Atlas free cluster: 0.5 GB storage, 100 ops/s, shared RAM; Render free web service: 512 MB RAM, spins down after 15 min idle, ephemeral filesystem, persistent disks paid only |
| `render.yaml` blueprint | Done | Root `render.yaml`; `plan: free`; build + start + health check + env vars |
| Exact manual deployment steps | Done | [`deployment-guide.md`](./deployment-guide.md) |
| Live deployment executed and verified | **Not done** | Requires the owner's MongoDB Atlas account, Render account and GitHub authorization. No live URL is claimed. |
| No secrets requested or stored in reports | Done | Deployment guide uses placeholders and dashboard-generated values |

## 13. Known limitations / honest notes

- **Live URL:** not deployed; manual guide provided. Everything else is verified locally.
- **Uploads on free hosts:** Render's free filesystem is ephemeral; local uploads vanish on
  redeploy/spin-down. This is a platform limitation, documented with mitigation options.
- **Search:** case-insensitive substring match (no stemming), so `languages` does not match the
  singular "Language".
- **Account deletion** is a sequential cascade, not a replica-set transaction. On error midway a
  retry is needed; on local single-node MongoDB transactions are unavailable.
- **Vitest** prints an `EBADENGINE` warning under Node 25.8.1 (its engine range prefers an LTS
  line) but runs correctly; Node 20/22 LTS is recommended for deployment.
- **Playwright** uses locally installed Google Chrome by default (`PW_CHANNEL=chrome`); set
  `PW_CHANNEL=bundled` to use Playwright's Chromium after `npx playwright install chromium`.
- **Lighthouse / axe-core:** not run; responsive layout, keyboard-accessible dialogs and ARIA
  labels were verified manually and through Playwright.
