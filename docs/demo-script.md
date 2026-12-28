# Inkora — 2-Minute Demo Script

**Goal:** show a complete reader → writer → owner journey in under two minutes and leave time to
mention the MERN architecture, security and tests.

**Demo URL (local):** `http://localhost:5173`
**Demo author (seeded, local only):** `maya@inkora.demo` / `InkoraDemo#2026`
**Second account for the two-user moment:** `arjun@inkora.demo` / `InkoraDemo#2026`

---

## Before you present (2 minutes of prep)

1. Start MongoDB, the API and the frontend from the project root:
   ```bash
   npm run dev
   ```
2. Open `http://localhost:5173` in a **second browser profile or incognito window** so no old
   session is active. Keep another incognito window ready for the reader account.
3. Keep these tabs open: Home (`/`), an article page, and — only if you want to show them —
   `docs/testing-report.md` and one screenshot in `screenshots/`.
4. Run `npm run seed` if the database is empty. Do **not** edit the seeded stories beforehand.
5. Have a small JPEG/PNG/WebP (under 5 MB) on the Desktop ready for the upload step, or skip the
   upload and use the generated default cover.

> If a live URL is provided later by the owner, substitute it for `http://localhost:5173`; every
> step is identical.

---

## The 120-second run

| Time | Screen / action | What to say |
|---|---|---|
| **0:00–0:10** | Home page (`/`) | "Hi, this is **Inkora** — an editorial blog platform built with the **MERN stack**: MongoDB, Express, React and Node. Ideas worth sharing." |
| **0:10–0:28** | Scroll the featured story; point at topic chips; type `calm` in the navbar search and press Enter | "The homepage is driven entirely by the REST API — featured story, latest posts, authors, dates, topics and comment counts. Search and topics live in the URL, so results are shareable and paginated." |
| **0:28–0:45** | Open the first result (*Slow Interfaces*); scroll to comments | "Anyone can read a story and its comments. As a guest I can't post — I'm invited to log in. Note the reading time, the typography and the clean comment thread." |
| **0:45–1:00** | Click **Log in** in the comments area, sign in as Maya (it returns to this story); post a short comment, then edit it | "Logging in sets an **httpOnly JWT cookie** — no token is ever kept in localStorage. Comments and edits are protected by CSRF tokens and checked on the server. Maya can edit her own comment; as the story author she can also moderate others'." |
| **1:00–1:30** | Click **Write** → type a title and a short paragraph (point at the live word counter) → choose two topics → optionally upload the cover image → click **Publish story** | "Publishing a story: title, cover with preview, multiple topics, and a large writing area with a live word count and reading time. The image is uploaded with **Multer** — authenticated first, JPEG/PNG/WebP only, 5 MB max, random filename and real file-signature validation." |
| **1:30–1:43** | On the new story page, click **Edit story**, change the title, save; then open **My Blogs** and show the story listed | "Only the owner can edit or delete a story — the API enforces that with the user id from the verified token, not from the request body. Replacing a cover deletes the old uploaded file, and deleting a story removes its comments and cover." |
| **1:43–2:00** | Open Maya's **Profile** tab briefly; then close with the docs tab if time allows | "Profiles show bio, join date and stories; the owner can edit details, change their password — which invalidates old tokens — or delete the account with password confirmation. Everything is tested: 47 backend tests, 49 unit tests and 42 Playwright tests, 73 real screenshots. Thank you!" |

**If you finish early:** open the article in a phone-sized viewport (DevTools device toolbar,
390 px) to show the mobile menu and responsive layout.

---

## Shorter 60-second version (if time is cut)

1. **Home + search** `calm` → two results (10 s).
2. Open *Slow Interfaces* → scroll to comments, log in as Maya, post a comment (20 s).
3. **Write** → title + one paragraph + one topic → **Publish story** (20 s).
4. Point out **My Blogs**, **Edit story** ownership, then say: "MERN with JWT in httpOnly cookies,
   CSRF protection, Multer magic-byte validation and 138 passing automated checks." (10 s)

---

## Backup plan (offline / no time)

- Use the files in [`screenshots/`](../screenshots/README.md): `desktop/1440x900-home.png`,
  `desktop/1440x900-article.png`, `mobile/390x844-comments.png`, `desktop/1440x900-create.png`,
  `desktop/1440x900-my-blogs.png`, `desktop/1440x900-profile.png`.
- Open [`testing-report.md`](./testing-report.md) to show the recorded results and
  [`architecture.md`](./architecture.md) for the diagrams.

## Likely questions after the demo (short answers)

| Question | 10-second answer |
|---|---|
| Where is the database? | MongoDB `inkora`: `users`, `posts`, `comments` with ObjectId references; `commentCount` computed by aggregation. |
| What stops someone editing my post? | `verifyToken` identifies the user; the route compares `post.userId` with `req.user._id` and returns `403` otherwise. |
| Why a CSRF token if cookies are SameSite? | Defence in depth: Origin allow-list + SameSite + double-submit `inkora_csrf` cookie / `X-CSRF-Token` header. |
| What happens on password change? | `tokenVersion` increments, old JWTs fail, current browser gets a fresh cookie. |
| Biggest limitation? | Local disk uploads disappear on ephemeral free hosts; the deployment guide documents a persistent disk or object storage. |
