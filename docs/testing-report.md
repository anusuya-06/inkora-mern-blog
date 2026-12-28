# Inkora — Testing Report

**Date of execution:** 28 December 2026; frontend checks and browser suites re-run 29 December 2026 after the plain-UI restyle
**Environment:** Windows 11 · Node.js `v25.8.1` · npm `11.11.0` · MongoDB Community Server `8.2.12` on `127.0.0.1:27017` · Google Chrome (Playwright `channel: 'chrome'`) · Playwright `1.66.1` · Vitest `5.1.2` · ESLint `10.17.0`

All results below are from real commands run in this workspace. Nothing in this report is
estimated or copied from a template.

## 1. Summary of results

| # | Check | Command | Result |
|---|---|---|---|
| 1 | Backend API integration tests | `cd backend && npm test` (first file) | **42 passed, 0 failed** — 10 suites, ~6.1 s |
| 2 | Backend seed / idempotency tests | `cd backend && npm test` (second file) | **5 passed, 0 failed** — 1 suite, ~2.2 s |
| 3 | Backend ESLint | `cd backend && npm run lint` | **Pass** — exit 0, 0 problems |
| 4 | Frontend unit tests | `cd frontend && npm run test:unit` | **49 passed, 0 failed** — 4 files, ~0.8 s (29 Dec restyle) |
| 5 | Frontend ESLint | `cd frontend && npm run lint` | **Pass** — exit 0, 0 problems |
| 6 | Frontend production build | `cd frontend && npm run build` | **Success** — 1.82 s, Vite 8.4.6 (29 Dec restyle) |
| 7 | Full Playwright suite (functional + screenshots) | `cd frontend && npx playwright test --reporter=line` | **42 passed, 0 failed** — 2.5 min (29 Dec restyle) |
| — | ↳ functional e2e (`e2e/01`–`07`) | included above / previously `npx playwright test e2e/0*.spec.js` | 34 passed |
| — | ↳ screenshot spec (`e2e/screenshots.spec.js`) | included above / `npm run screenshots` | 8 passed, 73 PNGs |
| 8 | API startup + health | `node index.js`, `GET /api/health` | **200 OK** — `status: "ok"`, `database: "connected"` |
| 9 | Vite dev server | `npm run dev` → `GET http://localhost:5173` | **200 OK** |
| 10 | Database state after seed (dev) | `GET /api/posts` / seed output | 4 authors, 16 stories, 48 comments in `inkora` |
| 11 | Postman collection executed headlessly | `newman run docs/postman-collection.json --reporters cli` (Newman `6.2.3`, API on `:5000`) | **32 requests, 32 test scripts, 34 assertions — 0 failed** (4 s; 44 HTTP calls incl. 12 pre-request CSRF fetches) |

**Totals:** 47 backend tests + 49 frontend unit tests + 42 Playwright tests = **138 automated
tests passing, 0 failing** (plus the Postman collection run above).

Non-failing console noise observed:

- npm prints an `EBADENGINE` warning when installing/running `vitest@5.1.2` under Node 25.8.1
  (Vitest runs correctly; Node 20/22 LTS is recommended for deployment).
- Playwright webserver output includes `NO_COLOR` notices from the child processes.
- Mongoose may print no warnings in these runs; no unhandled rejection or open-handle hang was
  observed (both backend test files exit cleanly).

## 2. Backend tests (`backend/tests`)

Framework: Node's built-in `node:test` + `assert`, against the real Express app (`createApp()`)
listening on an ephemeral port and a real MongoDB database `inkora_test`. `tests/test-utils.js`
refuses to run unless the database name ends with `_test`. Rate limits are raised for most tests
and lowered specifically for the rate-limit test.

### 2.1 `api.test.js` — 42 tests in 10 suites

| Suite | Tests | What is verified |
|---|---:|---|
| Platform, security headers, CORS and CSRF | 8 | Health 200; JSON 404 for unknown `/api` routes; Helmet headers + CSP; CORS only for configured origins; CSRF missing/mismatched header → 403; `/api/auth/csrf` issues token; untrusted `Origin` → 403; NoSQL operator keys (`$gt`, dotted keys) → 400; malformed JSON → 400 JSON |
| Authentication | 6 | Registration field validation (422, `errors[]`); successful register sets `httpOnly` JWT cookie and strips `password`/`tokenVersion`/`__v`; duplicate email (case-insensitive) and username → 409; `/auth/refetch` 200 with cookie, 401 without; login success + wrong credentials return the same generic 401; logout clears the cookie |
| Uploads (Multer) | 6 | Anonymous upload rejected 401 before disk write; valid PNG/JPEG/WebP stored with generated names and served from `/images/uploads/…`; fake MIME content rejected 400; unsupported MIME and dangerous/mismatched extension rejected; >5 MB → 413, wrong field name → 400, missing file → 400; filename traversal attempts ignored and path outside uploads never served |
| Profiles and account settings | 4 | Public profile omits email (`isOwner: false`), owner response includes email/`isOwner`/`postCount`; second user gets 403 editing someone else's profile; owner updates username/bio/picture and old uploaded avatar is cleaned up; password change requires correct `currentPassword`, re-issues cookie, old token gets 401, new password logs in |
| Posts: CRUD, validation, search, pagination, ownership | 11 | Create requires auth; field validation and invalid image paths → 422; create uses verified user and ignores spoofed `userId`; default cover used when no photo supplied; extra posts created for search/pagination; list is newest-first with populated author + computed `commentCount` + correct `pagination`; search (case-insensitive, escaped), category, sort and invalid query params (400); single post with author/commentCount + 400/404 cases; posts by author + 400/404 cases; non-owner edit/delete → 403 and data unchanged; update replaces fields, new cover replaces old upload on disk (old file removed) |
| Comments | 4 | Auth required and 422 for empty/>1000 chars; create → 201, list newest first with populated authors, post `commentCount` increments; only comment author edits (others 403); delete allowed for comment author or post author, forbidden for unrelated user, count updates |
| Two-user end-to-end journey (API) | 1 | Registers User A and User B, logs in, uploads image, publishes, edits, searches, reads as guest/User B, comments as User B, checks ownership restrictions (User B cannot edit/delete User A's post), deletes comment/post and confirms cleanup |
| Account deletion | 1 | Wrong password 401, cross-user 403, correct password deletes user, their posts, comments on those posts, their comments elsewhere, uploaded covers/avatar; cookie cleared |
| Rate limiting | 1 | Repeated failed logins from one IP return **429** with the standard JSON shape after the configured auth limit |

Result: **42 passed, 0 failed** (`ℹ tests 42`, `ℹ pass 42`, `ℹ fail 0`, `duration_ms 6067.2357`).

### 2.2 `seed.test.js` — 5 tests

| Test | What is verified |
|---|---|
| Creates the full demo dataset on the first run | 4 users, 16 posts, 48 comments, stats returned |
| Is idempotent: a second run creates nothing and changes nothing | Second run: 0 created, all skipped; total documents unchanged |
| Produces valid, original content with artwork, authors and cross-author comments | Every post/avatar/cover file exists; titles unique; every post 1–5 valid categories; 3 comments per post from other authors; dates staggered; no self-comments; 8 topics covered |
| Never overwrites existing users, posts or comments and recreates only missing seed records | Edits a demo user bio, post title and comment text; deletes one comment; re-seeds → edits preserved, only the missing comment recreated |
| Refuses to run in production and resetDatabase refuses non-test databases | Seed with `NODE_ENV=production` throws; reset helper rejects `inkora` / non `_test`/`_e2e` names |

Result: **5 passed, 0 failed** (`ℹ tests 5`, `ℹ pass 5`, `ℹ fail 0`, `duration_ms 2204.1778`).

### 2.3 What the backend suite does not claim

- No code-coverage percentage was measured; the suite is requirement-driven rather than
  coverage-gated.
- Tests run against a single local `mongod`, not an Atlas cluster; Atlas connections are untested
  locally (manual steps in the deployment guide).
- Concurrent write races (for example two simultaneous duplicate registrations) are covered by
  the unique index + 409 mapping but were not stress-tested with load tools.

## 3. Frontend unit tests (`frontend/src/utils/*.test.js`)

Command: `npm run test:unit` → `vitest run` (Node environment).

| File | Tests | Focus |
|---|---:|---|
| `format.test.js` | 18 | Date formatting, "time ago"/joined dates, excerpt truncation, reading time, word count, author extraction, pluralisation, initials |
| `validation.test.js` | 19 | Username/email/password rules (including 72-byte limit), post title/description/categories/photo, comment rules, profile fields, image file type/size checks, field error mapping |
| `pagination.test.js` | 5 | Page list with ellipses for first/middle/last pages, small page counts, invalid page clamping |
| `story.test.js` | 7 | Block parser (paragraphs, headings, quotes, lists), inline tokens (bold, italic, code, links), safe handling of non-http links and raw HTML-like text |

Result: **4 files passed, 49 tests passed, 0 failed** (`Duration 293ms`; re-run after the
29 December 2026 restyle: same 49/49 passing, `Duration 791ms`).

## 4. Static checks and production build

- **Backend ESLint:** `eslint .` with flat config (`@eslint/js` recommended + Node globals) →
  exit 0.
- **Frontend ESLint:** `eslint .` with `@eslint/js`, `eslint-plugin-react-hooks`,
  `eslint-plugin-react-refresh`, browser globals; lints `src/`, `e2e/` and config files → exit 0.
- **Vite build:** `vite build` (v8.4.6) with `@vitejs/plugin-react` → success in 1.82 s
  (re-run after the 29 December 2026 restyle).

Largest output chunks reported by Vite:

| Asset | Size | Gzip |
|---|---:|---:|
| `dist/assets/index-*.js` | 458.52 kB | 135.98 kB |
| `dist/assets/index-*.css` | 52.15 kB | 10.05 kB |
| Font subsets (Inter, Playfair Display, Source Serif 4 woff2) | 38–106 kB each | served with long-term caching by Express/static host |

No build warnings were emitted. `dist/` is git-ignored and rebuilt before e2e runs.

## 5. Browser end-to-end tests (Playwright)

### 5.1 Test environment

`frontend/playwright.config.js` starts two child processes, both isolated from development:

| Service | URL | Notes |
|---|---|---|
| Express API | `http://127.0.0.1:5055` | `NODE_ENV=development` (for seeding only), DB `inkora_e2e`, `COOKIE_SECURE=false`, raised rate limits (`10000` auth / `100000` global) so test loops never throttle |
| Production SPA | `http://127.0.0.1:4174` | `vite preview` serving `frontend/dist` with `VITE_API_PROXY_TARGET=http://127.0.0.1:5055` |

Global setup clears `backend/images/uploads/` (keeping `.gitkeep`), resets and seeds `inkora_e2e`
via backend scripts. Global teardown clears uploads again and drops `inkora_e2e`. Workers = `1`,
retries = `0`, default timeout 60 s, browser = installed Google Chrome (`PW_CHANNEL=bundled`
switches to Playwright Chromium). `reuseExistingServer: false` guarantees a fresh stack on every
run.

### 5.2 Functional specs — 34 tests

| Spec | Tests | Coverage highlights |
|---|---:|---|
| `01-home.spec.js` | 7 | Latest-stories heading and grid rendered from API (not hardcoded); pagination including out-of-range page; search updates URL + navbar and returns matching stories; empty state; topic chips via URL; unknown category empty state; 404 route |
| `02-auth.spec.js` | 8 | Client + server validation keeps typed values; register → session survives reload → logout via avatar menu; duplicate email/username messages; generic bad-credential error + redirect to intended page; protected-route redirect and return; register from protected route; signed-in redirect away from auth pages; `/logout` confirmation page |
| `03-posts.spec.js` | 5 | Publish with keyboard-accessible topic buttons, upload preview, validation errors preserve input, duplicate-submit guard; edit prefilled form, replace cover removes old upload from disk, remove cover restores default; ownership (other signed-in user sees no edit/delete and direct edit route is blocked); delete with confirmation removes post, comments and uploaded cover; My Blogs pagination/delete/count updates |
| `04-comments.spec.js` | 5 | Guests read seeded comments and return after login; reader adds, edits, deletes own comment with live count updates; HTML/script payload rendered as literal text, never executed; permission matrix (readers can only manage own comments; story author can delete any on their story); demo author joins conversation and sees author badge |
| `05-profile.spec.js` | 4 | Public profile hides email/private controls and lists stories; owner tabs, edit username/bio/avatar upload/remove; password change validates current password, keeps current session, retires old password + old tokens; account deletion needs password + explicit dialog and removes posts/comments/uploads |
| `06-mobile.spec.js` | 4 | Guest mobile nav (`390×844`): menu, mobile search, every public page fits viewport; signed-in mobile menu; owner pages usable at `360 px`; full story creation with uploaded cover on a phone |
| `07-journey.spec.js` | 1 | Two-browser-context journey: author registers, uploads, publishes, edits; reader registers in a second context, finds the story, comments, edits, deletes; author moderates; public profile verified; account deletion cleanup |

### 5.3 Screenshot spec — 8 tests, 73 files

| Test | Result |
|---|---|
| 7 viewport tests (`1920×1080`, `1440×900`, `1366×768`, `768×1024`, `430×932`, `390×844`, `360×800`) | Passed — each captures 10 pages (plus `mobile-nav` for the three phone viewports) |
| 1 matrix test (`the complete screenshot matrix exists on disk`) | Passed — all 73 expected PNGs exist and are > 6 KB |

Screenshot output after the 29 December 2026 restyle: **73 PNGs, 8.59 MB total** (desktop 30
files / 4.14 MB, mobile 43 files / 4.44 MB; smallest 36.8 KB `mobile/360x800-login.png`, largest
367.0 KB `desktop/1920x1080-home.png`). Every capture asserts zero horizontal overflow (≤ 1 px)
and no broken visible images; full-page captures preload lazy images and wait for fonts.

### 5.4 Final combined run

```
> npx playwright test --reporter=line
[1/42] e2e\01-home.spec.js:4:3 › Home, search and topic filters › renders the latest stories grid from the API
…
[42/42] e2e\screenshots.spec.js:305:1 › the complete screenshot matrix exists on disk
  42 passed (2.5m)
```

Exit code `0`; 0 failed, 0 flaky, 0 skipped.

### 5.5 Postman collection (Newman)

Command (run from the project root with the development API on `http://127.0.0.1:5000` and the
development seed loaded):

```
node ...\newman\bin\newman.js run docs\postman-collection.json --reporters cli --color off
```

Result: `iterations 1/0 failed`, `requests 44/0 failed`, `test-scripts 32/0 failed`,
`prerequest-scripts 32/0 failed`, `assertions 34/0 failed`, total run duration 4 s.

The 44 HTTP requests are the 32 collection requests plus 12 CSRF pre-request fetches. The run
logs in as the seeded demo author, logs out, registers a unique disposable reader, uploads an
avatar and a cover from `docs/postman-sample-image.png`, updates the profile, changes password,
publishes/updates a post with the uploaded cover, creates/edits/deletes a comment, deletes the
post and finally deletes the disposable account. Afterwards `backend/images/uploads/` contained
only `.gitkeep` (cleanup verified) and the seeded demo author was not modified. The first
Newman attempt had one failing assertion (a Chai header-regex call in the collection's 404
test); the assertion was rewritten to check `Content-Type` with `include('application/json')`
and the full rerun passed.

## 6. Defects and gaps found and resolved during development and testing

| Area | Problem found | Resolution |
|---|---|---|
| Home pagination | A filtered/out-of-range query with no posts on the current page hid the pagination controls because the grid was empty | `HomePosts` now renders pagination independently of the grid and `Home` passes `posts={[]}` for out-of-range pages |
| Unknown category | `?category=SomethingUnknown` sent an invalid filter to the API and showed a generic error | `Home` derives `unknownCategory` locally and shows a clean "Unknown topic" empty state without fetching |
| Cover artwork | `object-cover` cropped the generated 16:9 SVG illustration | Artwork is matted onto a 16:9 sand background inside the SVG so the full illustration is visible |
| React lint rule | `set-state-in-effect` lint error in the unknown-category handling | Replaced effect state with derived values |
| Test image fixture | Early e2e JPEG sample had no decodable pixels, so the upload preview stayed on the default cover | Replaced with a real decodable 1×1 JPEG fixture |
| E2E locators | Duplicate "Log in"/"Delete"/username controls caused strict-mode collisions | Scoped locators to header, article header, comments region and the `Account` menu |
| Upload cleanup in tests | Test stories replaced uploaded covers while still relying on the files | Tests attach uploaded covers at creation time; API behaviour (delete orphaned upload when replaced) verified explicitly |
| Screenshot: edit heading | Spec expected "Edit story" but the page heading did not match | Assertion corrected to the heading; the 29 Dec restyle renamed the heading to "Edit your story" and updated the spec |
| 29 Dec restyle selectors | Removing the featured spread deleted `data-testid="featured-story"`, the old home h1 and micro-label texts used by specs | Specs now target the first story card / "Latest stories" heading; "Polish your story" → "Edit your story"; 404 check uses the plain "404" text; all 42 tests pass |
| Screenshot: own comment badge / mobile comments scroll | Tall comments section centred mid-form on phones; page heading partly under sticky header | `scrollIntoView({ block: 'start' })` respects `scroll-mt-28`; explicit heading/form visibility assertions added |
| Screenshot: long draft fields on mobile | Caret at the end scrolled the title/description inputs so text appeared cut off at the start | Capture resets `scrollLeft`/`scrollTop`, blurs the field and scrolls to top before capture |
| Screenshot: lazy images | Below-the-fold images in full-page captures were not loaded | `preloadLazyImages()` scrolls the whole document in steps, waits for all images, then returns to the top |
| Postman 404 test assertion | `pm.response.to.have.header('Content-Type', /application\/json/)` failed in Newman against `application/json; charset=utf-8` | Rewrote the test to assert `pm.response.headers.get('Content-Type')` includes `application/json`; full Newman rerun passed |
| Double-submit prevention | A fast second click could have published twice before the button re-rendered | `PostForm` now uses a `submittingRef` guard plus disabled buttons and a spinner; covered by code review, not by a dedicated double-click e2e test (listed in gaps below) |

## 7. Manual checks performed

- Started local MongoDB, backend (`node index.js`) and Vite dev server; opened the app in Chrome
  via Playwright and walked through home, search (`?search=calm` → 2 stories), topic chips,
  register/login/logout, article page, comments, profile tabs, create/edit with upload, My Blogs
  and the 404 page.
- Verified `GET /api/health` returns 200 with `database: "connected"`.
- Checked the production preview build (`vite preview`) renders with bundled fonts and the same
  API proxy configuration.
- Inspected the generated screenshots at desktop and mobile viewports and fixed the issues listed
  in §6.
- Confirmed `backend/images/uploads/` contains only `.gitkeep` outside test runs and that
  `.env` files are ignored by Git.

## 8. Gaps and recommended next checks

| Gap | Recommendation |
|---|---|
| No live deployment test | Follow [`deployment-guide.md`](./deployment-guide.md) with the owner's Atlas + Render accounts, then repeat smoke checks on the public URL (`/api/health`, register/login, upload, comment, delete) |
| No automated accessibility engine | Run `@axe-core/playwright` or Lighthouse on the main pages; current checks cover semantics, focus ring visibility, dialog focus trap, keyboard topic toggles and overflow |
| No performance/load testing | Test with larger post counts (e.g., 1,000 posts) and add text indexes if search latency grows |
| No real Atlas connection test | Verify Atlas IP access list, SRV string, TLS and `COOKIE_SECURE=true` over HTTPS during deployment |
| No retry/recovery test for partial cascade failure | Acceptable for local single-node MongoDB; wrap cascades in a transaction on a replica set for production-grade atomicity |
| Browser coverage | Automated runs use Chrome/Chromium; Firefox and WebKit were not executed |
| No explicit double-submit network test | Add a Playwright test that throttles `POST /api/posts/create` and double-clicks **Publish story**, asserting one request; the `submittingRef` guard and disabled state are currently verified by code inspection |
