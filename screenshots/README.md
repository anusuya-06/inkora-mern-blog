# Inkora Screenshot Gallery

All **73 PNG files** in this folder are real, unedited browser captures taken by the Playwright
spec at [`frontend/e2e/screenshots.spec.js`](../frontend/e2e/screenshots.spec.js). Nothing here
is a mockup, design export or AI-generated image.

- **Captured against:** the production build (`frontend/dist`) served by `vite preview` with the
  real Express API on `127.0.0.1:5055`, an isolated MongoDB database (`inkora_e2e`) seeded with
  the demo content, real demo-account sessions and the generated SVG artwork.
- **Device scale factor:** `1`; animations disabled; text caret hidden.
- **Data:** the seeded demo accounts, the 16 seeded stories, the 48 seeded comments and the
  generated SVG covers/avatars. The **Write** screen shows a sample draft typed for the capture;
  the **Edit** screen shows Maya Iyer's second seeded story.

## Naming convention

```
<viewport>-<page>.png
```

Example: `desktop/1440x900-home.png`, `mobile/390x844-mobile-nav.png`.

- `desktop/` — 1920×1080, 1440×900, 1366×768 (30 files = 3 viewports × 10 pages)
- `mobile/` — 768×1024, 430×932, 390×844, 360×800 (43 files = 768 tablet 10 pages + 3 phones × 11 pages)

The 768×1024 tablet portrait viewport is grouped with mobile screenshots because it is below
Tailwind's `lg` breakpoint (1024 px). At 768 px the header uses its tablet layout (search box,
**Write**, avatar menu) and there is no hamburger, so `mobile-nav.png` exists only for
430×932, 390×844 and 360×800.

## Pages captured

| File suffix | Route | State | Capture |
|---|---|---|---|
| `home` | `/` | Guest, page 1 | Full page |
| `search` | `/?search=calm` | Guest, 2 matching results | Viewport |
| `login` | `/login` | Guest | Viewport |
| `register` | `/register` | Guest | Viewport |
| `article` | `/posts/:id` | Signed in as `maya_iyer`, newest seeded story | Viewport |
| `comments` | same story, scrolled to `#comments` | Signed in as `maya_iyer` (owner), 3 comments | Viewport |
| `create` | `/create-post` | Signed in, partially filled draft | Full page |
| `edit` | `/edit-post/:id` | Signed in as owner, prefilled story | Full page |
| `my-blogs` | `/my-blogs` | Signed in as `maya_iyer`, 4 stories | Viewport |
| `profile` | `/profile/:id` | Signed in as owner, 4 profile tabs | Viewport |
| `mobile-nav` | `/` with the mobile menu open | Signed in, phones only | Viewport |

Full-page captures are `home`, `create` and `edit`. Before each full-page capture the spec scrolls
through the document to load lazy images, returns to the top and waits for fonts and images.

## Visual checks built into the capture run

Every capture passes these assertions before the file is written:

1. **No horizontal overflow** — `document.documentElement.scrollWidth - window.innerWidth <= 1`.
2. **No broken visible images** — every in-view `<img>` is complete with `naturalWidth > 0`.
3. **Web fonts ready** and visible images loaded.
4. **Non-trivial file size** — each PNG is larger than 6 KB.
5. **Complete matrix** — a final test confirms all 73 expected files exist and are > 6 KB.

The capture spec was run repeatedly while refining the UI. Issues found during visual inspection
(horizontal overflow on narrow screens, the cover artwork being cropped, mobile comments
landing mid-form, and long draft inputs showing their tail instead of the first line) were fixed
in the application or capture logic and then re-captured. The whole set was re-captured on
29 December 2026 after the UI was simplified to a plain, beginner-friendly style (73 PNGs,
8.59 MB: desktop 4.14 MB, mobile 4.44 MB).

## Regenerating

Requirements: MongoDB running locally, Playwright browsers/Chrome installed
(`npx playwright install chromium` if needed), and a fresh production build.

```bash
# from the repository root
npm run build
cd frontend
npm run screenshots        # = playwright test e2e/screenshots.spec.js
```

Playwright starts its own API on `127.0.0.1:5055` (`inkora_e2e` database) and its own preview
server on `127.0.0.1:4174`; it does not touch the development database `inkora`. The run resets
and seeds `inkora_e2e`, clears test uploads before and after, and takes about 1.5 minutes.
