# Inkora — Viva Questions & Answers (25)

Beginner-friendly answers you can give in a project viva or interview. Each answer points to
the actual code so you can open the file if the examiner asks to see it.

---

### 1. What is Inkora and what problem does it solve?

Inkora is a full-stack blogging platform where readers can browse and search stories without an
account, and registered users can publish, edit and delete their own stories and join the
discussion through comments. It is built as a clean, straightforward blog ("Ideas worth sharing.")
for **Thiranex Full Stack Development Internship — Task 4**.

### 2. What does MERN stand for, and where is each part in your project?

MERN = **MongoDB, Express, React, Node.js**.

- **MongoDB + Mongoose** store users, posts and comments (`backend/models/`).
- **Express** defines the REST API, middleware and error handling (`backend/app.js`, `backend/routes/`).
- **React** renders the single-page interface (`frontend/src/`).
- **Node.js** runs the backend server (`backend/index.js`).

### 3. Why did you choose MongoDB instead of a relational database like MySQL?

A blog post is a natural document: title, body, cover path, topics and author id fit in one
JSON-like document. MongoDB also stores arrays natively (a post's `categories`) and works
directly with JavaScript objects through Mongoose. The brief required the MERN stack, so
MongoDB was the intended fit. The trade-off is that MongoDB does not enforce foreign keys, so I
clean up related documents in the route handlers.

### 4. Explain your three collections and how they are related.

- **User** (`users`): `username`, `email`, `password` (hashed), `profilePicture`, `bio`, `tokenVersion`, timestamps.
- **Post** (`posts`): `title`, `desc`, `photo`, `userId` (reference to User), `categories`, timestamps.
- **Comment** (`comments`): `comment`, `userId` (reference to User), `postId` (reference to Post), timestamps.

One user writes many posts and many comments; one post receives many comments. Posts and
comments store **ObjectId references**, not embedded copies of the user.

### 5. What is `populate()` and why do you use it?

A post stores only the author's ObjectId. `populate('userId', 'username profilePicture')` tells
Mongoose to replace that id with the selected author fields in the response, so the frontend can
show the author's name and avatar without a second request. Comments populate their author the
same way. I never populate `email` or `password`, so private fields stay private.

### 6. What is the difference between authentication and authorisation in Inkora?

- **Authentication** answers "who are you?" — login/register verify credentials and set the JWT cookie.
- **Authorisation** answers "are you allowed to do this?" — for example only the post's owner may
  edit or delete it (`post.userId === req.user._id`), only the comment's author may edit it, and
  the story author may also delete comments on their own story. Authentication is handled by
  `verifyToken`; authorisation checks happen inside each route.

### 7. How does authentication work end to end?

1. `POST /api/auth/register` or `/api/auth/login` verifies the data, hashes/compares the password
   with bcrypt and signs a JWT containing `{ sub: userId, tv: tokenVersion }` with a 7-day expiry.
2. The JWT is sent to the browser in an **httpOnly cookie** named `inkora_token`.
3. The browser attaches that cookie automatically to every request to the API.
4. `verifyToken` middleware verifies the signature and expiry, loads the user and compares the
   token's `tv` with the user's current `tokenVersion`.
5. `GET /api/auth/refetch` returns the logged-in user on page load; logout clears the cookie.

### 8. Why store the JWT in an httpOnly cookie instead of localStorage?

JavaScript on the page cannot read an httpOnly cookie, so even if an XSS bug appeared, a script
could not steal the token from storage. Using cookies also means the React app never keeps tokens
in state, `localStorage` or `sessionStorage`. The trade-off is that the browser sends the cookie
automatically, so we must defend against CSRF — which is why Inkora adds a double-submit CSRF
token.

### 9. Why do you need CSRF protection if the cookie is httpOnly?

A malicious website can make the victim's browser submit a request to Inkora while the cookie is
attached ("cross-site request forgery"). Inkora prevents this in three layers: the cookie is
`SameSite=Lax`; state-changing requests with a foreign `Origin` header are rejected; and every
POST/PUT/DELETE (except login/register) must send an `X-CSRF-Token` header that matches the
`inkora_csrf` cookie. An attacker's site cannot read the cookie value to set that header.

### 10. What happens if a user changes their password? How are old sessions invalidated?

`PUT /api/users/:id` with `currentPassword` and `newPassword` verifies the old password, hashes
the new one, and increments `tokenVersion`. Every JWT contains the `tokenVersion` it was issued
with, so tokens on other devices no longer match and receive `401`. The server also sends a fresh
cookie to the device that changed the password, so the current session stays logged in. This is
tested in both the API suite and Playwright.

### 11. Why is bcrypt used, and why is the `password` field `select: false`?

Passwords must never be stored in plain text. bcrypt adds a random salt and is deliberately slow
(here 12 rounds), so brute-forcing hashes is expensive. `select: false` means normal queries
never even fetch the hash, and the schema's `toJSON` transform removes `password`, `tokenVersion`
and `__v` from every response so they cannot leak by accident.

### 12. How do you stop NoSQL injection?

MongoDB queries can be manipulated if an attacker sends objects like `{ "email": { "$gt": "" } }`.
Inkora rejects any request body containing keys that start with `$` or contain `.`, `[` or `]`
(`middleware/sanitize.js`), and each route reads only explicit string fields with validation
instead of passing `req.body` directly into a query. Search input is also regex-escaped so it
cannot inject a regex pattern, and `strictQuery` is enabled.

### 13. How does Multer handle image uploads in this project?

`POST /api/upload` runs `verifyToken` **before** Multer, so guests cannot cause files to be
written to disk. Multer's disk storage saves one file from field `image` into
`backend/images/uploads/` using a random server-generated name. It checks the MIME type and
extension, enforces a 5 MB limit, and then the controller reads the first bytes to confirm a real
JPEG, PNG or WebP signature. Invalid files are deleted immediately. The stored relative path is
returned and later saved as a post's `photo` or a user's `profilePicture`.

### 14. Why check "magic bytes" if you already check the MIME type and extension?

The browser-supplied MIME type and filename are easy to fake: someone could rename an HTML or
script file to `.png`. Checking the first bytes (`FF D8 FF` for JPEG, the PNG header, `RIFF…WEBP`
for WebP) proves the file really is an image of the claimed type. Combined with random names,
the whitelist and serving with `X-Content-Type-Options: nosniff`, this blocks malicious uploads.

### 15. What happens to uploaded files when a cover is replaced or a post is deleted?

For an edit, the route compares the previous photo with the new one; if the old cover was an
uploaded file under `/images/uploads/` and it changed, it is deleted after the save succeeds.
Deleting a post removes its comments and deletes the uploaded cover. Seeded SVG covers and
avatars are never deleted. All deletion goes through `removeUploadedImage()`, which only accepts
paths inside `/images/uploads/` and resolves them inside `backend/images`, preventing path
traversal.

### 16. How does post deletion keep comments consistent, and what about account deletion?

MongoDB has no foreign-key cascade, so `DELETE /api/posts/:id` first verifies the caller owns
the post, then runs `Comment.deleteMany({ postId })`, deletes the post and cleans the cover.
Account deletion (`DELETE /api/users/:id`) requires the correct password, then removes every
comment on the user's posts, every comment the user wrote elsewhere, all their posts, their
uploaded images and finally the user. It returns how many posts were deleted. On a replica set
these steps could be wrapped in a transaction; locally MongoDB runs as a single node, so they are
sequential and documented as a limitation.

### 17. How is `commentCount` calculated, and why not store it on the Post?

Stored counters can drift when comments are added or deleted. Instead, every post response runs
a small aggregation: `Comment.aggregate([{ $match: { postId: { $in: ids } } }, { $group: { _id: '$postId', count: { $sum: 1 } } }])`, and the counts are merged into the post JSON in one query
for the whole page. It is always accurate and adds one efficient database round trip.

### 18. Explain the ownership and moderation rules for comments.

- **Create:** any logged-in user, if the post exists and the text is 1–1000 characters.
- **Edit:** only the comment's own author (`comment.userId === req.user._id`).
- **Delete:** the comment's author **or** the author of the post it belongs to (moderation).
- **Read:** anyone, including guests; comments are returned newest first.

The React UI shows Edit/Delete only where allowed, but the server enforces every rule, which is
verified with 403 tests in the API suite and in Playwright.

### 19. How does search work on the backend and frontend?

`GET /api/posts?search=calm&category=Design&sort=latest&page=2&limit=9` builds a MongoDB filter.
Search trims and expects a single ≤ 100-character string, escapes regex characters and matches
it case-insensitively with `$or` across `title`, `desc` and `categories`. Category, sort, page and
limit are validated; invalid values return `400`. The frontend Home page keeps search, topic and
page in the URL query string, so results are shareable and the Back button works. Seeds include
examples: `calm` → 2 results, `attention` → 2, `addiction` → 1.

### 20. How does pagination work in the API and UI?

The API accepts `page` (≥ 1) and `limit` (1–50, default 9), applies `.sort(...).skip((page - 1) * limit).limit(limit)`
and returns `pagination: { page, limit, total, pages }`. The React `Pagination` component uses a
small helper (`utils/pagination.js`) to show page numbers with ellipses, disabled/focus states and
Previous/Next controls. Search or topic changes reset the page to 1. A deletion on the last page
of **My Blogs** steps back one page automatically.

### 21. How do Context API and custom hooks manage state in the frontend?

There are two contexts:

- **`UserContext`** holds `user`, `initializing`, and `login`, `register`, `logout`, `refreshUser`. On startup it calls `/api/auth/refetch` once; components use `useUser()` to know if someone is signed in.
- **`ToastContext`** exposes `toast.success/error/info` for non-blocking feedback, with an `aria-live` region.

Everything else (posts, comments, profile data) is page-level server state loaded with `useEffect`
and `useState`. No Redux or Zustand is needed for this size of app.

### 22. How do protected routes work in React Router?

`<ProtectedRoute>` checks `useUser()`. While the session is still being restored it shows a loader;
if there is no user it renders `<Navigate to="/login" state={{ from: location }} replace />`.
After login or registration, the Login/Register page sends the user back to the page they
originally wanted. Protected routes include `/create-post`, `/edit-post/:id`, `/my-blogs` and
`/profile`. This is only a UX convenience — the API independently rejects unauthorised requests
with `401`/`403`.

### 23. Why is `EditPost` ownership checked in the frontend if the API already blocks it?

The API is the security boundary. In the frontend, checking `post.userId === currentUser._id`
before rendering the form gives a clearer experience: a visitor who follows someone else's edit
link sees an explanatory "not allowed" card instead of filling in a form that will fail on save.
Both layers are tested in `03-posts.spec.js`.

### 24. How does the seed script stay safe and idempotent?

It refuses to run when `NODE_ENV=production` and only targets the configured development/test
database. Records are matched by natural keys (author email, post title + author, exact comment
text); existing documents are skipped and never updated. Running it twice inserts 0 records.
The five seed tests also prove that manual edits to demo profiles, posts and comments survive a
re-seed and that only missing seed records are recreated. Cover/avatar art is generated SVG, so
there are no third-party image licences.

### 25. How did you test the project, and what would you improve next?

- **Backend:** 42 integration tests against real Express + MongoDB (`inkora_test`) covering
  security headers, CORS/CSRF, auth, uploads, profiles, posts, comments, search, ownership, rate
  limiting, account deletion and a full API journey, plus 5 seed tests.
- **Frontend:** 49 Vitest unit tests for formatting, validation, pagination and story parsing.
- **Browser:** 42 Playwright tests — 34 functional flows across desktop and mobile plus 8
  screenshot tests that produce 73 real captures at 7 viewports and fail on horizontal overflow
  or broken images.
- **Quality gates:** ESLint clean in both packages; Vite production build succeeds.

Improvements I would add next: object storage (S3/Cloudinary) for uploads so images survive on
ephemeral free hosts; a MongoDB transaction for cascade deletes on a replica set; a text index or
Atlas Search for better search; an automated axe-core accessibility audit; and deploying with
MongoDB Atlas + Render and testing the live URL (pending the owner's hosting accounts).
