# Inkora — Architecture

Inkora is a classic three-tier **MERN** application:

- **MongoDB** stores documents for `users`, `posts` and `comments`.
- **Express (Node.js)** exposes a stateless JSON REST API, authenticates requests with a JWT in an
  httpOnly cookie, validates input and stores uploaded images on disk with Multer.
- **React** (Vite + Tailwind CSS) is a single-page application that consumes the API through
  Axios and renders the reading and writing experience.

```
┌──────────────────────────── Browser ────────────────────────────┐
│  React 19 SPA (Vite build)                                      │
│  React Router · Context API (User, Toast) · React Icons         │
│  Axios client: cookies + in-memory CSRF token + one 401/403 retry│
└───────────────┬─────────────────────────────────────────────────┘
                │ HTTPS  /api/*  (JSON),  /images/*  (static files)
                ▼
┌──────────────────────────── Render / Node host ────────────────┐
│  Express 5 (app.js)                                             │
│  Helmet/CSP → CORS → JSON parser → cookie-parser → CSRF cookie  │
│  → static /images → rate limit → originGuard → sanitize → CSRF  │
│  → /api routes → (production) serve frontend/dist + SPA fallback │
│                                                                 │
│  Routes → validation → Mongoose models → MongoDB driver         │
│  Multer disk storage → backend/images/uploads/                  │
└───────────────┬───────────────────────────────┬─────────────────┘
                │ mongodb:// or mongodb+srv://  │ local disk
                ▼                               ▼
      ┌───────────────────┐          ┌──────────────────────────┐
      │ MongoDB           │          │ images/uploads/          │
      │ users, posts,     │          │ (runtime uploads,        │
      │ comments          │          │  git-ignored)            │
      └───────────────────┘          └──────────────────────────┘
```

In development the browser talks only to the Vite dev server on `http://localhost:5173`. Vite
proxies `/api` and `/images` to Express on `http://127.0.0.1:5000`, so cookies are first-party and
no CORS pre-flight is needed. In production (`SERVE_FRONTEND=true`) Express serves
`frontend/dist` itself, which keeps the same single-origin model. A separately hosted frontend is
also supported through `VITE_API_URL`, `VITE_IMAGE_URL`, `CLIENT_URL`, `COOKIE_SAME_SITE=none`
and `COOKIE_SECURE=true`.

## 1. MERN architecture

```mermaid
flowchart LR
    subgraph Client["Browser — React SPA"]
        UI["Pages and components<br/>Inter · Source Serif · Playfair wordmark"]
        CTX["Context API<br/>UserContext · ToastContext"]
        API["services/api.js<br/>Axios + CSRF interceptor"]
        UI --> CTX
        UI --> API
    end

    subgraph Server["Node.js + Express 5"]
        MW["Middleware<br/>helmet · cors · json · cookieParser<br/>CSRF cookie · static /images · rate limit<br/>originGuard · sanitize · csrfProtection"]
        AUTH["Auth routes"]
        USERS["User routes"]
        POSTS["Post routes"]
        COMMENTS["Comment routes"]
        UPLOAD["Upload route"]
        MODELS["Mongoose models<br/>User · Post · Comment"]
        ERR["Central error handler"]
        MW --> AUTH & USERS & POSTS & COMMENTS & UPLOAD
        AUTH & USERS & POSTS & COMMENTS --> MODELS
        UPLOAD --> DISK
        AUTH & USERS & POSTS & COMMENTS & UPLOAD -. errors .-> ERR
    end

    MONGO[("MongoDB<br/>users · posts · comments")]
    DISK[("Disk<br/>backend/images/uploads/")]
    STATIC["Static images<br/>/images/covers · avatars · uploads"]

    API -->|"/api (HTTPS, cookies)"| MW
    MODELS -->|"Mongoose ODM"| MONGO
    MW -->|"/images"| STATIC
    DISK --> STATIC
    API -->|"images via VITE_IMAGE_URL"| STATIC
```

**Why this shape?**

| Decision | Reason |
|---|---|
| JWT in httpOnly cookie instead of `localStorage` | JavaScript (and therefore XSS payloads) cannot read the token. Cookies are sent automatically, so no token state lives in the SPA. |
| Double-submit CSRF cookie + header | Cookie auth needs CSRF defence. A random 256-bit token is readable by the SPA, echoed in `X-CSRF-Token`, and compared in constant time on the server. |
| `tokenVersion` claim in the JWT | Logout simply clears the cookie, but password changes must revoke tokens on other devices too. Incrementing `tokenVersion` invalidates all older tokens without a session store. |
| Stateless auth (no `express-session`) | One auth mechanism only; the API scales horizontally and tests are deterministic. |
| References + `populate()` | A post has one author, a comment has one author and one post. Referencing avoids unbounded document growth and keeps author renames consistent everywhere. |
| `commentCount` computed with `$group` aggregation | Keeps counts correct without storing denormalized counters that could drift on delete. |
| Small markdown subset with React rendering | Story bodies stay plain strings in MongoDB; a dependency-free parser (`utils/story.js`) recognises headings, quotes, lists and simple inline marks. React escapes all text and only `http(s)` links become anchors, so stored XSS is not possible through post or comment content. |
| Uploads on local disk | Simple and dependency-free for the assignment; the limitation for ephemeral hosts is documented in the deployment guide. |

## 2. Collection relationships

```mermaid
erDiagram
    USERS ||--o{ POSTS : "userId"
    USERS ||--o{ COMMENTS : "userId"
    POSTS ||--o{ COMMENTS : "postId"

    USERS {
        ObjectId _id PK
        string username UK
        string email UK
        string password "bcrypt, select:false"
        string profilePicture
        string bio
        number tokenVersion "hidden"
        Date createdAt
        Date updatedAt
    }
    POSTS {
        ObjectId _id PK
        string title
        string desc
        string photo
        ObjectId userId FK
        string[] categories
        Date createdAt
        Date updatedAt
    }
    COMMENTS {
        ObjectId _id PK
        string comment
        ObjectId userId FK
        ObjectId postId FK
        Date createdAt
        Date updatedAt
    }
```

- A **User** writes many **Posts** (1:N) and many **Comments** (1:N).
- A **Post** receives many **Comments** (1:N).
- A **Comment** belongs to exactly one Post and one User.
- Deleting a Post removes its Comments (`Comment.deleteMany`) and its uploaded cover.
- Deleting a User removes their Posts, their Comments everywhere, comments other people left on
  their Posts, and their uploaded images.
- Detailed field constraints and indexes are in [`database-schema.md`](./database-schema.md).

## 3. Authentication flow

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser (React SPA)
    participant A as Express API
    participant D as MongoDB

    Note over B,A: First visit
    B->>A: GET /api/auth/csrf (or any request)
    A-->>B: Set-Cookie inkora_csrf (readable) + 200 { csrfToken }
    B->>B: Keep csrfToken in memory

    Note over B,A: Registration or login
    B->>A: POST /api/auth/register or /login (JSON)
    A->>A: Origin guard + auth rate limit (10 / 15 min)
    A->>D: User.findOne(email) + bcrypt.compare / User.create (bcrypt 12 rounds)
    D-->>A: user document
    A-->>B: Set-Cookie inkora_token (httpOnly, SameSite, Secure in prod, 7d) + 200/201 { user }
    B->>B: UserContext stores the public user object only

    Note over B,A: Reload or return visit
    B->>A: GET /api/auth/refetch (cookie attached)
    A->>A: jwt.verify (HS256, expiry) → find user → compare tokenVersion
    alt valid
        A-->>B: 200 { user }
    else missing / expired / revoked
        A-->>B: 401 → SPA treats visitor as logged out
    end

    Note over B,A: Protected write
    B->>A: POST /api/posts/create + cookies + X-CSRF-Token
    A->>A: rate limit → originGuard → sanitize → csrfProtection → verifyToken
    A->>D: Insert post with userId from JWT
    A-->>B: 201 { post }

    Note over B,A: Password change (PUT /api/users/:id)
    B->>A: currentPassword + newPassword + cookies + CSRF
    A->>D: verify current, hash new, tokenVersion + 1
    A-->>B: New inkora_token cookie (old tokens elsewhere now fail)

    Note over B,A: Logout
    B->>A: POST /api/auth/logout + cookies + CSRF
    A-->>B: Clear inkora_token cookie
```

**Failure behaviour in the frontend**

- `UserProvider` starts with `initializing = true` and calls `GET /api/auth/refetch` once. A `401`
  simply means "guest"; the app never keeps tokens in `localStorage` or `sessionStorage`.
- On a protected write that returns `403` containing "security token", the Axios interceptor
  fetches a fresh CSRF token once and retries the original request. If the CSRF cookie was
  rotated, this recovers silently.
- Protected routes use `<ProtectedRoute>` which remembers the intended path and returns the user
  there after login or registration.

## 4. Blog creation and editing (including Multer uploads)

```mermaid
sequenceDiagram
    autonumber
    participant W as Write screen (PostForm)
    participant AX as Axios (services/api.js)
    participant API as Express API
    participant M as Multer / disk
    participant DB as MongoDB

    W->>W: User types title, body, topics (word counter + reading time live)
    alt Cover image selected
        W->>W: Client check: JPEG/PNG/WebP, ≤ 5 MB, preview via object URL
        W->>AX: uploadApi.uploadImage(file)
        AX->>API: POST /api/upload (multipart "image") + cookies + X-CSRF-Token
        API->>API: verifyToken (before Multer)
        API->>M: diskStorage → uploads/img-<ts>-<random>.<ext>
        API->>M: read first bytes → JPEG / PNG / WebP signature
        alt invalid type or content
            API->>M: unlink temporary file
            API-->>AX: 400 / 413 JSON error
            AX-->>W: Field error shown; previous preview kept or reverted
        else valid
            API-->>AX: 201 { image: { url: "/images/uploads/…" } }
            AX-->>W: Cover preview shows uploaded image
        end
    end

    W->>AX: Submit → postApi.create({ title, desc, categories, photo })
    AX->>API: POST /api/posts/create + cookies + X-CSRF-Token
    API->>API: rate limit → origin → sanitize → CSRF → verifyToken
    API->>API: validatePostInput (422 field errors keep form state)
    API->>API: check photo exists on disk (or default cover)
    API->>DB: Post.create({ ..., userId: req.user._id })
    DB-->>API: saved post
    API->>DB: populate author + aggregate commentCount
    API-->>AX: 201 { message, post }
    AX-->>W: Toast + navigate to /posts/:id
```

**Editing and deleting**

- `GET /api/posts/:id` → `EditPost` checks `post.userId._id === user._id`; non-owners get a
  friendly "not allowed" state and never see the form.
- `PUT /api/posts/:id` validates ownership server-side (`403` otherwise). If the cover changed
  and the previous one was under `/images/uploads/`, the old file is deleted after the save.
- Sending `photo: ""` resets the cover to the default SVG.
- `DELETE /api/posts/:id` removes comments first, then the post, then its uploaded cover.
  `PostDetails` and `MyBlogs` ask for confirmation in an accessible `ConfirmDialog` before
  calling the API.

## 5. Comment workflow

```mermaid
sequenceDiagram
    autonumber
    participant G as Reader (guest or signed in)
    participant C as Comment component / Comment section
    participant API as Express API
    participant DB as MongoDB

    G->>C: Open /posts/:id
    C->>API: GET /api/posts/:id
    API->>DB: Post.findById(id).populate(author) + commentCount aggregate
    API-->>C: post with commentCount
    C->>API: GET /api/comments/post/:postId
    API->>DB: Comment.find({ postId }).sort({ createdAt: -1, _id: -1 }).populate(author)
    API-->>C: { comments, total }

    alt Guest tries to comment
        C->>C: Show "Log in to join the conversation" (no textarea)
        G->>C: Clicks Log in
        C->>C: Navigate to /login?redirect=/posts/:id → back after login
    else Signed-in reader posts
        G->>C: Writes comment → Post comment
        C->>API: POST /api/comments/create { postId, comment } + CSRF
        API->>API: verifyToken → validate 1–1000 chars → check post exists
        API->>DB: Comment.create({ comment, userId: req.user._id, postId })
        API-->>C: 201 { message, comment }
        C->>C: Prepend comment, increment count, clear textarea, toast
    end

    Note over G,DB: Edit — comment author only
    G->>C: Edit → Save
    C->>API: PUT /api/comments/:id { comment }
    API->>DB: Check comment.userId === req.user._id → save
    API-->>C: 200 { message, comment } → "edited" timestamp appears

    Note over G,DB: Delete — comment author OR story author
    G->>C: Delete → ConfirmDialog
    C->>API: DELETE /api/comments/:id
    API->>DB: Check author, else check Post.author === req.user._id
    API->>DB: Comment.deleteOne
    API-->>C: 200 { message, id } → remove row, decrement count
```

- Comment and post text is rendered by React as text nodes; a test submits `<script>` /
  `<img onerror>` payloads and confirms they appear literally and never execute.
- The story author sees a **Moderate** / delete control on other readers' comments; readers only
  see Edit/Delete on their own comments.
- When the story author deletes their own comment, the count updates in the post header, the
  comments section heading pill and the related post cards (the section reports count changes
  through `onCountChange`).

## 6. Request lifecycle (Express middleware order)

`backend/app.js` registers middleware in this order:

1. `helmet()` with an explicit Content-Security-Policy (`default-src 'self'`, scripts/fonts from
   self, inline styles allowed for React style attributes, images from self/data/blob, frames
   denied) plus `X-Content-Type-Options`, `Referrer-Policy`, etc.
2. `cors()` — reflects only origins listed in `CLIENT_URL`; enables credentials; allows
   `Content-Type` and `X-CSRF-Token`.
3. `express.json({ limit: '200kb' })` and `cookie-parser`.
4. `ensureCsrfCookie` — validates an existing `inkora_csrf` cookie or sets a fresh random one.
5. `express.static('/images', backend/images)` — static covers, avatars and uploaded files with
   `index: false`, dotfiles ignored and `nosniff`.
6. `/api` global rate limiter → `originGuard` → `sanitizeRequest` → `csrfProtection`.
7. Routes: `/api/health`, `/api/auth`, `/api/users`, `/api/posts`, `/api/comments`,
   `/api/upload`.
8. Production only: static `frontend/dist` + SPA history fallback for non-API GET routes without
   a file extension.
9. `notFoundHandler` (JSON 404 for `/api/*`) and the central `errorHandler`.

`backend/index.js` validates environment variables first, connects to MongoDB, starts the HTTP
server and closes gracefully on `SIGINT`/`SIGTERM`.

## 7. Frontend architecture

```
frontend/src
├── main.jsx                 BrowserRouter → ToastProvider → UserProvider → App
├── App.jsx                  Layout shell + routes (public / protected / redirects / 404)
├── context/
│   ├── UserContext.jsx      user, initializing, setUser, refreshUser, login, register, logout
│   └── ToastContext.jsx     success / error / info toasts (auto-dismiss, ARIA live region)
├── services/api.js          Axios instance, CSRF handling, typed API groups, error normaliser
├── utils/                   format (dates, excerpt, reading time, word count), validation,
│                            pagination page list, story parser
├── components/
│   ├── Navbar.jsx           Responsive header: desktop nav, tablet/mobile search, avatar Menu,
│   │                        mobile drawer (#mobile-menu), mobile search panel
│   ├── Menu.jsx             Accessible avatar dropdown (Profile, My Blogs, Log out)
│   ├── Footer.jsx           Simple footer with topic links
│   ├── PostCard.jsx         Story card (cover, topics, title, excerpt, author, date, comments)
│   ├── HomePosts.jsx        Grid/list of PostCards + empty state + pagination
│   ├── Pagination.jsx       Numbered pagination with Previous/Next and ellipsis
│   ├── PostForm.jsx         Shared create/edit form (validation, cover uploader, topics,
│   │                        word counter, live reading time, submit guard)
│   ├── Comment.jsx          Comment list, add/edit/delete, moderation, counts
│   ├── StoryContent.jsx     Safe renderer for paragraphs, headings, quotes, lists
│   ├── ConfirmDialog.jsx    Modal with focus trap, Escape handling, danger variant
│   ├── AuthShell.jsx        Centered card layout for Login and Register
│   ├── Avatar.jsx           Picture with initials fallback
│   ├── Loader.jsx           Skeletons: cards, article, list, page loader
│   ├── EmptyState.jsx / ErrorMessage.jsx / ProtectedRoute.jsx / ScrollToTop.jsx
├── pages/
│   ├── Home.jsx             Plain heading, topic chips, latest story grid, search, pagination
│   ├── PostDetails.jsx      Article, author card, related stories, comments, owner actions
│   ├── CreatePost.jsx / EditPost.jsx   Wrap PostForm with API calls and guards
│   ├── MyBlogs.jsx          Owner's stories with stats, pagination and delete
│   ├── Profile.jsx          Public profile + owner tabs (Stories, Edit profile, Security, Danger)
│   ├── Login.jsx / Register.jsx         Auth forms with field validation and redirect-back
│   ├── LogOut.jsx           Confirmation page for signing out
│   └── NotFound.jsx         Simple 404 page
└── index.css                Tailwind layers + design tokens and component classes
```

### Routing map

| Route | Access | Page |
|---|---|---|
| `/` | Public | Home — heading, topic chips, latest story grid; reads `?search=`, `?category=`, `?page=` |
| `/login`, `/register` | Guests (signed-in visitors are redirected to `redirect` or `/`) | Login, Register |
| `/posts/:id` | Public | PostDetails |
| `/profile/:id` | Public (owner sees extra tabs and email) | Profile |
| `/profile` | Protected | Redirects to `/profile/:userId` |
| `/create-post`, `/edit-post/:id` | Protected (`EditPost` also checks ownership in the UI, API enforces it) | CreatePost, EditPost |
| `/my-blogs` | Protected | MyBlogs |
| `/logout` | Public confirmation page | LogOut |
| `*` | Public | NotFound |

### State management

- **Server state** is fetched in each page with `useEffect` + local state (`loading`, `error`,
  `data`), using cancellation guards so stale responses cannot overwrite newer ones.
- **Auth state** lives in `UserContext`; login/register/logout update it immediately, and logout
  also clears the in-memory CSRF token.
- **Toasts** are ephemeral notifications from `ToastContext`; forms still show inline field
  errors next to the inputs.
- URL query parameters are the single source of truth for Home search, topic and page, so
  searches are shareable and the Back button works.

## 8. UI design system

| Token | Value | Use |
|---|---|---|
| `paper` | `#FAF9F6` | Page background |
| `surface` | `#FFFFFF` | Cards, inputs, dialogs |
| `ink` | `#191919` | Primary text and dark chips |
| `muted` | `#626262` | Secondary text |
| `accent` / `accent-hover` | `#176B52` / `#10513E` | Primary buttons, links, active states |
| `line` | `#E5E5E0` | Borders and dividers |
| `sand` / `accent-soft` | warm neutral / pale green | Illustration mats and highlights |
| `danger` / `danger-soft` | red tones | Destructive confirmation UI |

- **Typography:** Inter (headings and interface), Source Serif 4 (article reading and pull
  quotes) and Playfair Display (Inkora wordmark only) loaded as bundled Fontsource variable
  fonts — no external font requests, so the CSP stays strict and offline development renders
  correctly.
- **Plain styling (simplified 29 Dec 2026):** single-column home grid with Inter headings, no
  featured spread, no decorative background shapes or drop caps, no uppercase tracked
  micro-labels, and a centered bordered auth card; flatter cards with `rounded-lg` corners.
- **Icons:** `react-icons` only (Feather-style line icons).
- **Layout:** `max-w-site` 1240 px containers; `.article-body` constrained to a readable
  ~720 px measure; responsive grids from 1 to 3 columns.
- **Accessibility:** skip link, semantic landmarks (`header`, `nav`, `main`, `footer`,
  `article`), labelled form controls with `aria-invalid`/`aria-describedby`, visible focus
  rings, dialogs with `role="dialog"`, `aria-modal`, Escape close, focus trap and focus restore,
  `aria-live` toasts, reduced-motion support.
- No purple gradients, glassmorphism, emoji, fake metrics, fake reviews, lorem ipsum or broken
  images.

## 9. Security controls (defence in depth)

| Threat | Control | Where |
|---|---|---|
| Password theft from DB | bcrypt, 12 rounds, `select: false`, stripped from JSON | `models/User.js` |
| Token theft via XSS | JWT in httpOnly cookie; no `localStorage`/`sessionStorage`; strict CSP; React escaping | `utils/tokens.js`, `app.js` |
| CSRF | Double-submit cookie + constant-time header check, Origin allow-list, SameSite cookies | `middleware/csrf.js` |
| Session fixation / stale tokens | `tokenVersion` check on every authenticated request; rotate on password change | `middleware/verifyToken.js`, `routes/users.js` |
| Brute-force login | Auth rate limiter 10 / 15 min / IP + generic login error | `routes/auth.js` |
| API abuse | Global rate limiter 500 / 15 min / IP | `app.js` |
| NoSQL injection | Reject `$`/dotted/bracketed keys recursively, read explicit fields only, `String()` inputs, regex-escape search, `strictQuery` | `middleware/sanitize.js`, `routes/posts.js` |
| Stored XSS | All user text rendered as text nodes; no `dangerouslySetInnerHTML` | `StoryContent.jsx`, `Comment.jsx` |
| Malicious uploads | Auth before Multer, MIME+extension whitelist, magic bytes, 5 MB cap, random filename, uploads dir only, `nosniff` | `middleware/upload.js`, `routes/upload.js` |
| Path traversal | Safe image-path regex + resolved path must stay under `backend/images`; cleanup limited to `/images/uploads/` | `utils/files.js` |
| Mass assignment / IDOR | Route validators copy only allowed fields; ownership from `req.user._id`; owner-only profile/post routes | `routes/*.js` |
| Information leaks | Central error handler hides 500 details; password/tokenVersion/`__v` stripped; email hidden on public profiles; `x-powered-by` disabled | `middleware/errorHandler.js`, models |
| Misconfiguration | Env validation at boot (JWT ≥ 32 chars, no placeholder, valid URLs, boolean/int parsing) | `config/env.js` |

## 10. Testing architecture

| Layer | Tool | What it exercises |
|---|---|---|
| Backend API + seed | Node's built-in `node:test` + real HTTP server + real MongoDB `inkora_test` | 42 API tests across 10 suites + 5 seed tests; cookies, CSRF, uploads, permissions, search, pagination, cascade deletes |
| Frontend utilities | Vitest (Node environment) | 49 tests in 4 files: formatting, validation, pagination logic, story parser |
| End-to-end | Playwright (Chromium/Chrome) | 34 tests across 7 specs + 8 screenshot tests; real browser against production build with isolated `inkora_e2e` DB |
| Lint | ESLint 10 flat config (backend + frontend) | Unused vars, hooks rules, React Refresh export rules |
| Production build | Vite 8 | Bundle creation from `frontend/` |

The Playwright stack is fully isolated from development: API on port `5055`, preview server on
`4174`, database `inkora_e2e`, test uploads cleaned before and after. See
[`testing-report.md`](./testing-report.md).

## 11. Deployment topology

```
MongoDB Atlas (free cluster, 512 MB)  ◄── mongodb+srv://… ──  Render Web Service (Node)
                                                              ├─ Express API  /api/*  /images/*
                                                              ├─ React build  frontend/dist
                                                              └─ disk: images/uploads (ephemeral on free)
```

- Build: install frontend dev dependencies, `npm run build`, install backend production
  dependencies. Start: `npm start` (runs `node index.js` from `backend/`).
- Health check: `GET /api/health`.
- Because the frontend is served by Express, the site is **same-origin** in production. Cookies
  are `Secure`, `SameSite=Lax`, `HttpOnly`, and `TRUST_PROXY=1` lets rate limiting see the real
  client IP behind Render's proxy.
- Free Render services have an ephemeral filesystem: uploaded images disappear on redeploy or
  spin-down. Seeded SVG covers/avatars are part of the build and survive. Persistent options
  (paid Render disk mounted at the uploads directory, or external object storage) and exact
  manual steps are in [`deployment-guide.md`](./deployment-guide.md).

## 12. Trade-offs and future work

- **Atomicity:** cascading deletes run as sequential operations, not a MongoDB transaction. A
  single-node development MongoDB has no replica set; on a production replica set the delete
  steps could be wrapped in a session/transaction for all-or-nothing behaviour.
- **Image storage:** local disk is appropriate for local development and a single Render
  instance. Horizontal scaling or free-tier persistence would require object storage such as S3
  or Cloudinary (not implemented to keep the stack strictly MERN with Multer).
- **Search:** escaped case-insensitive regular expressions on three fields are sufficient for a
  small blog. Atlas Search or a text index with stemming would be the next step for
  large collections and would change plural matching behaviour.
- **Tokens:** logout clears the cookie but does not revoke that single token server-side; password
  change revokes all sessions. A per-session denylist is intentionally omitted to stay stateless.
- **Accessibility testing** was manual + ARIA-aware Playwright checks; a dedicated axe-core audit
  is recommended before a public launch.
