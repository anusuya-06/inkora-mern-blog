# Inkora — Deployment Guide (MongoDB Atlas + Render, Free Tier)

> **Status: NOT deployed yet.** This guide contains the exact manual steps for the project owner.
> No live URL is claimed anywhere in this repository. Deployment needs the owner's personal
> MongoDB Atlas and Render accounts; no passwords or account secrets should be pasted into chat
> or committed to Git.

**Recommended target:** one **Render Web Service (Free)** running the Express API, serving the
production React build and static images, connected to one **MongoDB Atlas Free cluster**
(formerly called M0). The result is a single HTTPS origin such as
`https://inkora-mern-blog.onrender.com` — no separate frontend host, no CORS complexity, and
first-party cookies.

```
Browser ──HTTPS──► https://inkora-mern-blog.onrender.com
                     ├── /api/*      Express REST API
                     ├── /images/*   covers, avatars, uploads
                     └── /*          React build (frontend/dist, SPA fallback)
                                   │
                                   └── mongodb+srv:// (TLS) ──► Atlas Free cluster (inkora db)
```

## 1. Free-tier facts (verified 28 December 2026)

Limits change over time — re-check the official pages before relying on them.

| Platform | Free offering | Important limits | Source |
|---|---|---|---|
| **MongoDB Atlas** | Free cluster (formerly **M0**; called "Free" in the Atlas UI) — 512 MB storage, shared RAM/vCPU | 0.5 GB total data + indexes; ~100 operations/second; 10 GB data in and 10 GB out per rolling 7 days; max 500 connections; 3-node replica set; **one free cluster per project**; automatically **pauses after 30 days with zero connections**; Atlas docs list MongoDB 8.0 for free clusters; some features (continuous backups without private preview, dedicated search nodes, sharding, configurable storage) are not available | [Free cluster limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) · [Pricing](https://www.mongodb.com/pricing) |
| **Render** | Free **Web Service**: 0.1 CPU / 512 MB RAM, 750 free instance hours per workspace per month, managed HTTPS | **Spins down after 15 minutes without inbound traffic**; next request wakes it in about one minute (browser sees a loading page); **ephemeral filesystem** — local files (uploads!) are lost on every deploy, restart or spin-down; **no persistent disks**, no SSH/shell, no scaling beyond one instance; shared outbound IP ranges per region | [Deploy for Free](https://render.com/docs/free) · [Persistent Disks](https://render.com/docs/disks) · [Blueprint spec](https://render.com/docs/blueprint-spec) |

**Cost:** $0 with the free plans. Do **not** add a payment method or upgrade to a paid plan unless
you choose to (the only reason would be persistent upload storage, see §6).

---

## 2. Prerequisites

1. The public repository <https://github.com/anusuya-06/inkora-mern-blog> (branch `main`) with
   `render.yaml`, `backend/package-lock.json` and `frontend/package-lock.json` committed.
2. A **MongoDB Atlas** account — <https://www.mongodb.com/cloud/atlas/register>.
3. A **Render** account — <https://dashboard.render.com/register> (sign in with GitHub so the
   repository is easy to select; grant Render access to the repository only).
4. A locally generated `JWT_SECRET` (at least 32 characters). Generate it on your own machine and
   keep it private:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   The Blueprint route lets Render generate a 256-bit Base64 secret instead. Either is fine; never
   reuse the placeholder from `.env.example`.

---

## 3. Step 1 — Create the MongoDB Atlas free cluster

1. Sign in to Atlas → **Create** a new project (for example `Inkora`).
2. Click **Create cluster** (or **Build a Database**):
   - Choose **Free** (formerly M0).
   - Pick a cloud provider and a region close to your Render region (for example AWS
     `ap-southeast-1` / Singapore if Render is in Singapore). Free clusters are available only in
     selected regions.
   - Leave the default cluster name or set `Cluster0`; click **Create Deployment**.
3. **Create a database user** (Database Access → Add New Database User):
   - Authentication method: **Password**.
   - Username: `inkora_app`.
   - Password: click **Autogenerate Secure Password** and store it in a password manager.
   - Database User Privileges: least privilege — **Specific Privilege** → role `readWrite` on
     database `inkora`. (If you prefer the simpler default `Atlas admin` while testing, create a
     dedicated `readWrite` user before making the site public.)
4. **Network Access** (IP Access List):
   - Render services connect from region-specific **outbound IP ranges** (shown in your Render
     service under **Connect → Outbound**). The clean approach is to create the Render service
     first (§4), copy those CIDR ranges, and add them in Atlas here.
   - For a quick first connection test you may add `0.0.0.0/0` ("Allow access from anywhere"), but
     note that this allows connections from any IP that has the database password. Restrict the
     list once Render is running.
5. **Get the connection string:** Cluster → **Connect** → **Drivers** → Node.js. Copy the
   `mongodb+srv://…` string and edit it:
   - Replace `<db_password>` with the password from step 3 (URL-encode any special characters,
     e.g. `@` → `%40`).
   - Insert the database name `inkora` before the `?` query string.
   - Example shape (placeholders only):
     ```text
     mongodb+srv://inkora_app:<url-encoded-password>@cluster0.abcde.mongodb.net/inkora?retryWrites=true&w=majority&appName=Cluster0
     ```
   - Keep this string private; it goes into Render's environment variables, never into Git.

> **Do not seed demo accounts on the public production database.** `npm run seed` intentionally
> refuses to run when `NODE_ENV=production`, and the seeded authors share a publicly documented
> password (`InkoraDemo#2026`). On Atlas, register real accounts through the live site and publish
> your own stories. Atlas is the production database, not a place for development fixtures.

---

## 4. Step 2 — Create the Render Web Service

You have two options; both produce the same service. **Option A** uses the committed
[`render.yaml`](../render.yaml); **Option B** is fully manual.

### Option A — Blueprint (uses `render.yaml`)

1. Render Dashboard → **New** → **Blueprint**.
2. Connect the GitHub repository that contains Inkora; Render detects `render.yaml`.
3. Review the service (`inkora-mern-blog`, Node runtime, **Free** plan, region `singapore`,
   health check `/api/health`).
4. Render prompts for the two `sync: false` variables:
   - `MONGO_URL` → your Atlas connection string from §3.
   - `CLIENT_URL` → `https://<your-service>.onrender.com`. If the name `inkora-mern-blog` is
     available this is `https://inkora-mern-blog.onrender.com`; if Render appends a suffix (the
     name was already taken), enter the exact URL shown on the creation screen. You can also edit
     it after the first deploy and save (Render redeploys on env changes).
   - `JWT_SECRET` is generated automatically (`generateValue: true`).
5. Click **Apply** / **Deploy Blueprint**. Continue with §5.

`render.yaml` sets the build command, start command, health check, region, plan and the env vars
listed in §4.3, and leaves a commented-out paid persistent disk example.

### Option B — Manual Web Service

1. Render Dashboard → **New** → **Web Service** → connect the GitHub repo.
2. Fill in:

   | Field | Value |
   |---|---|
   | Name | `inkora-mern-blog` (the URL becomes `https://<name>.onrender.com`) |
   | Region | `Singapore` (or the region closest to your Atlas cluster) |
   | Branch | `main` |
   | Runtime | `Node` |
   | Root Directory | *(leave empty — repository root)* |
   | Build Command | `cd frontend && npm ci --include=dev && npm run build && cd ../backend && npm ci --omit=dev` |
   | Start Command | `npm start` |
   | Instance Type | **Free** |
   | Health Check Path | `/api/health` |
   | Auto-Deploy | Yes (on commit to `main`) |
   | Environment Variables | see §4.3 |

3. Why these commands:
   - `npm ci --include=dev` in `frontend/` is required because Render may set `NODE_ENV=production`
     at build time; Vite lives in `devDependencies` and must be installed to build.
   - `npm ci --omit=dev` in `backend/` installs only Express, Mongoose, bcrypt, JWT, Multer, etc.
   - `npm start` at the root runs `npm --prefix backend start` → `node index.js`. The root package
     itself has no runtime dependencies, so no root install is needed. Do **not** set `PORT`;
     Render injects it and `config/env.js` reads it.
   - `SERVE_FRONTEND=true` makes Express serve `frontend/dist` with SPA history fallback for
     non-API GET routes.

### 4.3 Environment variables (Render → Environment)

| Key | Value | Notes |
|---|---|---|
| `NODE_ENV` | `production` | Enables production defaults, disables seeding, secure cookies |
| `MONGO_URL` | `mongodb+srv://inkora_app:…@…mongodb.net/inkora?retryWrites=true&w=majority&appName=…` | **Secret** — Atlas connection string |
| `JWT_SECRET` | generated 48-byte hex or Render's generated value | **Secret** — ≥ 32 chars, not the `.env.example` placeholder |
| `JWT_EXPIRES_DAYS` | `7` | 1–90 |
| `COOKIE_SECURE` | `true` | Required over HTTPS (Render provides HTTPS) |
| `COOKIE_SAME_SITE` | `lax` | Same-origin SPA; `none` only for a separate frontend origin (forces `Secure`) |
| `CLIENT_URL` | `https://<your-service>.onrender.com` | Comma-separated allow-list of browser origins (no trailing slash needed). Add custom domains here too. |
| `TRUST_PROXY` | `true` | Lets rate limiting use the client IP from `X-Forwarded-For` behind Render's proxy |
| `SERVE_FRONTEND` | `true` | Express serves `frontend/dist` |
| `AUTH_RATE_LIMIT` | `10` | Login + register requests per IP per window |
| `AUTH_RATE_WINDOW_MINUTES` | `15` | |
| `GLOBAL_RATE_LIMIT` | `500` | API requests per IP per window |
| `GLOBAL_RATE_WINDOW_MINUTES` | `15` | |

**Not needed in production:** `PORT` (set by Render), `TEST_MONGO_URL` (only for local test runs),
`VITE_API_URL` / `VITE_IMAGE_URL` / `VITE_API_PROXY_TARGET` (frontend uses same-origin `/api` and
`/images` defaults), `COOKIE_SAME_SITE=none` (unless hosting the frontend elsewhere).
`NODE_VERSION` is optional: at the time of writing Render's default is Node 26.15.1, which
satisfies the project's `engines: >=20`; you may pin a current LTS through the dashboard if you
prefer.

### 4.4 Finish the network wiring

1. After the service exists, open it in Render → **Connect → Outbound** and copy the outbound IP
   ranges for its region.
2. In Atlas → **Network Access**, add those CIDR ranges (and remove `0.0.0.0/0` if you added it
   temporarily).
3. If you created the service before Atlas was ready, add/fix `MONGO_URL` in Render → Environment
   and choose **Save Changes** (this triggers a redeploy).

---

## 5. Step 3 — Verify the live deployment

1. **Health check**
   ```bash
   curl https://<your-service>.onrender.com/api/health
   ```
   Expected: HTTP `200` and JSON with `"status":"ok"`, `"database":"connected"`,
   `"environment":"production"`. If the service was asleep, the first request can take about a
   minute to wake it.
2. **API errors stay JSON**
   ```bash
   curl -i https://<your-service>.onrender.com/api/does-not-exist
   ```
   Expected: `404` with `{"message":"Route not found: GET /api/does-not-exist"}`.
3. **Pages load**
   - `/` shows Inkora's homepage with the empty state ("No stories yet") on a fresh database — not
     an error screen.
   - `/login`, `/register`, `/posts/123` (missing id), `/some-unknown-route` show the SPA pages
     (the last one the Inkora 404 page), not Express "Cannot GET".
4. **Account flow**
   - Register a new account (use a real email you control; it is never sent anywhere).
   - Reload — you should stay logged in.
   - In browser DevTools → Application → Cookies, confirm `inkora_token` has **HttpOnly ✓**,
     **Secure ✓**, **SameSite=Lax**, and `inkora_csrf` is readable (not HttpOnly).
   - Log out → `/api/auth/refetch` returns `401`; log back in.
5. **Publishing flow**
   - Write a story with a cover upload, publish it, open it, add a comment, edit the comment,
     edit the story, then delete the story. Refresh after each step to confirm Atlas persistence.
   - Confirm the uploaded image URL `/images/uploads/img-…` returns `200`.
6. **Ownership**
   - Register a second account in a private window; confirm it cannot see Edit/Delete on the first
     user's story and gets the "not allowed" state at `/edit-post/<id>`.
7. **Security headers**
   ```bash
   curl -I https://<your-service>.onrender.com/
   ```
   Look for `content-security-policy`, `x-content-type-options: nosniff`,
   `referrer-policy`, and no `x-powered-by`.
8. **Rate limiting** — normal use should not hit limits; the auth limiter allows 10 attempts per
   15 minutes per IP, so avoid repeated bad-password tests from the same IP immediately before a
   demo (wait 15 minutes or restart the service/change `AUTH_RATE_LIMIT` temporarily).
9. **Record the verified URL** in the submission, README or final report only after these checks
   pass.

### Known free-tier behaviours (not bugs)

- **Cold start:** after 15 idle minutes the service sleeps; the first request takes roughly a
  minute and Render shows a loading page.
- **Uploaded images disappear** after a redeploy, restart or spin-down because the filesystem is
  ephemeral. Database records (Atlas) remain; posts fall back gracefully or show a missing-cover
  state until re-uploaded. Seeded SVG covers in `backend/images/covers/` are part of the build and
  always survive. See §6 if uploads must persist.
- **Free instance hours:** 750 hours per workspace per month across free services; a single
  always-awake service fits within a month (744 hours), but multiple services/spin-ups can
  exhaust it near month end, suspending free services until the next month.

---

## 6. Persistent uploads: limitations and options

The Multer workflow stores files in `backend/images/uploads/` (relative web path
`/images/uploads/<file>`). On **Render Free** that directory is on an **ephemeral filesystem**:

> "Free web services have an ephemeral filesystem… any changes to your web service's filesystem
> (uploaded images, local SQLite databases, etc.) are lost every time the service redeploys,
> restarts, or spins down." — [Render docs](https://render.com/docs/free)

Options:

| Option | What to do | Cost | Caveats |
|---|---|---|---|
| **A. Accept ephemeral uploads** | Keep the Free plan; use generated/default covers or re-upload after redeploys | $0 | User-uploaded covers/avatars vanish on redeploy/spin-down |
| **B. Render persistent disk** | Upgrade the service to a paid instance, then add a disk mounted at `/opt/render/project/src/backend/images/uploads` (1 GB is plenty). No application code changes are needed because uploads always resolve relative to `backend/`. | Paid (Render disks are not available on Free) | Single instance only; no zero-downtime deploys while a disk is attached; the disk is not mounted during build/pre-deploy commands; the seeded image folders are outside the mount and remain in the image |
| **C. Object storage (S3 / Cloudinary / etc.)** | Replace the Multer disk destination with an object-storage adapter and serve absolute URLs | Free tiers vary | **Not implemented** in this project; would require code changes and new secrets, and is outside the strict local-Multer scope of Task 4 |

The `render.yaml` file contains a commented-out `disk:` block for Option B. Do not uncomment it on
the Free plan — the Blueprint deploy will reject a disk on a free service.

---

## 7. Custom domain and separate-frontend notes

### Custom domain

1. Render service → **Settings → Custom Domains** → add `yourdomain.com` and follow the DNS
   instructions (Render provisions TLS automatically).
2. Add the new origin(s) to `CLIENT_URL`, comma-separated, e.g.
   `https://inkora-mern-blog.onrender.com,https://yourdomain.com,https://www.yourdomain.com`.
3. Save → redeploy. Cookies remain first-party `Secure` + `Lax` on whichever origin serves the
   app; no CORS change is needed beyond `CLIENT_URL` because the SPA and API share the origin.

### Separately hosted frontend (not recommended for the free tier)

If you deliberately host the React build on another origin (e.g. Netlify/Vercel/Cloudflare Pages):

- Backend: `SERVE_FRONTEND=false`, `CLIENT_URL=https://your-frontend.example`,
  `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`. Add the frontend origin to the CSP if you serve
  any HTML from Express (the API is JSON-only, so in practice only CORS + cookies matter).
- Frontend build env: `VITE_API_URL=https://your-api.onrender.com/api` and
  `VITE_IMAGE_URL=https://your-api.onrender.com/images` (set these in the frontend host's build
  settings, not in Git).
- Because the auth cookie becomes a third-party/cross-site cookie, some browsers' tracking
  protection may block it. Keeping everything on one Express origin avoids this entirely.

### Other hosts

Any Node.js host with HTTPS and a persistent filesystem (or the ability to mount one) works: set
the same environment variables, run the build command, start with `npm start`, and point
`MONGO_URL` at Atlas. These alternatives were **not tested** for this project.

---

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Build fails: `vite: not found` | `NODE_ENV=production` made `npm ci` skip devDependencies | Use the build command with `--include=dev` from §4 |
| Deploy exits with `Invalid environment configuration: JWT_SECRET…` | Missing/short secret or placeholder still present | Set a real ≥ 32-character `JWT_SECRET` in Render → Environment |
| `MONGO_URL is required` / app exits | Variable not set or empty | Add Atlas SRV string; redeploy |
| Health check 503, logs show `MongooseServerSelectionError` | Atlas IP allow-list, wrong user/password, wrong cluster host, or unencoded special characters in password | Add Render outbound ranges in Atlas Network Access; recreate/reset database user password; URL-encode it; confirm the `/inkora` database name |
| Login responds 200 but the browser is not logged in | `COOKIE_SECURE=true` on plain HTTP, wrong `CLIENT_URL`, or wrong host (`www` vs apex) | Always use the HTTPS Render URL; include the exact origin in `CLIENT_URL` |
| `403` "origin is not allowed" | Browser origin missing from `CLIENT_URL` | Add the exact scheme + host (no path) and redeploy |
| `403` "security token is missing or invalid" | CSRF cookie missing/stale (e.g. manually crafted requests, or cookies cleared mid-session) | Reload the page; the SPA fetches `/api/auth/csrf` and retries once. For cURL/Postman send both the `inkora_csrf` cookie and matching `X-CSRF-Token` header |
| `429 Too many requests` | Rate limit hit (e.g. many login attempts from the same IP) | Wait for the window (15 min default) or adjust limits in Render → Environment |
| First page load takes ~1 minute after inactivity | Render Free spun the service down | Expected; subsequent requests are fast |
| Uploaded images 404 after a while | Free service redeployed/restarted/spun down (ephemeral disk) | See §6 (paid disk or external storage); database records are intact |
| `/api/health` works but pages show Express `Cannot GET /` | `SERVE_FRONTEND` not true or `frontend/dist` was not built | Ensure `SERVE_FRONTEND=true` and the build command ran `npm run build` in `frontend/` before start |
| Free services suspended near month end | 750 free instance hours consumed | Wait for monthly reset or reduce running free services |
| Atlas cluster connection fails after a month of no use | Free cluster auto-paused | Resume the cluster in Atlas and retry |

---

## 9. Post-deployment security checklist

- [ ] `NODE_ENV=production`, `COOKIE_SECURE=true`, `TRUST_PROXY=true`, `SERVE_FRONTEND=true`.
- [ ] `JWT_SECRET` is random, ≥ 32 chars, never committed or shared in chat.
- [ ] `MONGO_URL` uses a dedicated Atlas user with `readWrite` on `inkora` only.
- [ ] Atlas Network Access is restricted to Render outbound ranges (not `0.0.0.0/0` long-term).
- [ ] `CLIENT_URL` lists only your real HTTPS origin(s).
- [ ] No demo accounts (`@inkora.demo` / `InkoraDemo#2026`) exist in the production database.
- [ ] `backend/.env` and `frontend/.env` are **not** in the GitHub repository.
- [ ] Live smoke test (§5) passed on the exact URL you will submit.
- [ ] Record the verified live URL and deployment date in the final delivery report / submission.

---

## 10. Rollback / teardown

- **Render:** Manual Deploy → **Rollback** to a previous deploy, or Suspend the service. Deleting
  the service stops all billing and removes the `onrender.com` URL.
- **Atlas:** Free clusters can be paused/resumed; deleting the cluster erases the database. Export
  data first if needed (Atlas free tier has limited backup/export options).
- Neither platform is managed by any script in this repository; nothing is provisioned
  automatically until the owner connects their accounts.
