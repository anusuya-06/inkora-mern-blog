import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, WEB_URL } from './helpers.js';

/**
 * Captures the real, committed screenshot set into `screenshots/desktop/` and
 * `screenshots/mobile/` at every viewport named in the brief. Screenshots are
 * taken against the production build served by `vite preview` with seeded demo
 * data, so they show exactly what a visitor sees. No image is mocked or edited.
 *
 * Naming: <viewport>-<page>.png, e.g. `1440x900-home.png`, `390x844-mobile-nav.png`.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS_DIR = path.resolve(__dirname, '..', '..', 'screenshots');

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080, group: 'desktop', menu: false },
  { name: '1440x900', width: 1440, height: 900, group: 'desktop', menu: false },
  { name: '1366x768', width: 1366, height: 768, group: 'desktop', menu: false },
  // 768px is below Tailwind's `lg` breakpoint, so the tablet layout is grouped with mobile.
  { name: '768x1024', width: 768, height: 1024, group: 'mobile', menu: false },
  { name: '430x932', width: 430, height: 932, group: 'mobile', menu: true },
  { name: '390x844', width: 390, height: 844, group: 'mobile', menu: true },
  { name: '360x800', width: 360, height: 800, group: 'mobile', menu: true },
];

const BASE_PAGES = [
  'home',
  'search',
  'login',
  'register',
  'article',
  'comments',
  'create',
  'edit',
  'my-blogs',
  'profile',
];

/** Files a complete screenshot run must produce. */
function expectedFiles() {
  const files = [];
  for (const viewport of VIEWPORTS) {
    for (const pageName of BASE_PAGES) {
      files.push(`${viewport.group}/${viewport.name}-${pageName}.png`);
    }
    if (viewport.menu) files.push(`${viewport.group}/${viewport.name}-mobile-nav.png`);
  }
  return files;
}

/** Waits for network quiet, web fonts and every image that is currently on screen. */
async function settle(page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          Array.from(document.images)
            .filter((img) => {
              const rect = img.getBoundingClientRect();
              return (
                rect.width > 0 &&
                rect.height > 0 &&
                rect.bottom > 0 &&
                rect.top < window.innerHeight &&
                rect.right > 0 &&
                rect.left < window.innerWidth
              );
            })
            .every((img) => img.complete && img.naturalWidth > 0),
        ),
      { message: 'visible images should finish loading', timeout: 15_000 },
    )
    .toBe(true);
}

/**
 * Long full-page captures include below-the-fold cards whose images load
 * lazily. Scroll the whole page first so every image is decoded before the
 * screenshot, then return to the top.
 */
async function preloadLazyImages(page) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.75));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((resolve) => setTimeout(resolve, 150));
    window.scrollTo(0, 0);
  });
  await expect
    .poll(() => page.evaluate(() => Array.from(document.images).every((img) => img.complete && img.naturalWidth > 0)), {
      message: 'every image on the page should load',
      timeout: 15_000,
    })
    .toBe(true);
  await page.waitForLoadState('networkidle');
}

/** Fails the test if a page scrolls sideways or shows a broken image in view. */
async function assertCleanLayout(page, label) {
  const report = await page.evaluate(() => {
    const root = document.documentElement;
    return {
      overflow: root.scrollWidth - window.innerWidth,
      broken: Array.from(document.images)
        .filter((img) => {
          const rect = img.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            rect.bottom > 0 &&
            rect.top < window.innerHeight &&
            rect.right > 0 &&
            rect.left < window.innerWidth &&
            (!img.complete || img.naturalWidth === 0)
          );
        })
        .map((img) => img.getAttribute('src')),
    };
  });
  expect(report.overflow, `${label}: horizontal overflow in pixels`).toBeLessThanOrEqual(1);
  expect(report.broken, `${label}: visible broken images`).toEqual([]);
}

for (const viewport of VIEWPORTS) {
  test(`captures real screenshots at ${viewport.name} (${viewport.group})`, async ({ browser }) => {
    test.setTimeout(300_000);
    const contextOptions = {
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      baseURL: WEB_URL,
    };
    const outDir = path.join(SCREENSHOTS_DIR, viewport.group);
    fs.mkdirSync(outDir, { recursive: true });

    const guest = await browser.newContext(contextOptions);
    const owner = await browser.newContext(contextOptions);

    let captured = 0;
    async function shot(page, name, { fullPage = false } = {}) {
      await assertCleanLayout(page, `${viewport.name} ${name}`);
      if (fullPage) {
        await preloadLazyImages(page);
        await settle(page);
      }
      const file = path.join(outDir, `${viewport.name}-${name}.png`);
      await page.screenshot({ path: file, animations: 'disabled', caret: 'hide', fullPage });
      const { size } = fs.statSync(file);
      expect(size, `${path.basename(file)} should contain a real screenshot`).toBeGreaterThan(6_000);
      captured += 1;
    }

    try {
      // ------------------------------------------------------------------
      // Resolve real content ids from the seeded API.
      // ------------------------------------------------------------------
      const feedResponse = await guest.request.get('/api/posts?limit=50&sort=latest');
      expect(feedResponse.ok()).toBe(true);
      const { posts } = await feedResponse.json();
      const firstPost = posts[0];
      expect(firstPost.userId.username).toBe(DEMO_ACCOUNTS.maya.username);
      const maya = firstPost.userId;
      const editPost = posts.find((post) => post.userId._id === maya._id && post._id !== firstPost._id);
      expect(editPost, 'Maya should own more than one seeded story').toBeTruthy();

      // ------------------------------------------------------------------
      // Guest pages: home, search results, login, register.
      // ------------------------------------------------------------------
      const guestPage = await guest.newPage();

      await guestPage.goto('/');
      await expect(guestPage.getByRole('heading', { level: 1, name: 'Latest stories', exact: true })).toBeVisible();
      await expect(guestPage.locator('main article').first()).toBeVisible();
      await settle(guestPage);
      await shot(guestPage, 'home', { fullPage: true });

      await guestPage.goto('/?search=calm');
      await expect(guestPage.getByRole('heading', { level: 1 })).toContainText('Results for');
      await expect(guestPage.locator('main article')).toHaveCount(2);
      await settle(guestPage);
      await shot(guestPage, 'search');

      await guestPage.goto('/login');
      await expect(guestPage.locator('#login-email')).toBeVisible();
      await settle(guestPage);
      await shot(guestPage, 'login');

      await guestPage.goto('/register');
      await expect(guestPage.locator('#register-username')).toBeVisible();
      await settle(guestPage);
      await shot(guestPage, 'register');

      // ------------------------------------------------------------------
      // Signed-in author pages. The session is created through the API so
      // no welcome toast covers any screenshot.
      // ------------------------------------------------------------------
      const loginResponse = await owner.request.post('/api/auth/login', {
        data: { email: DEMO_ACCOUNTS.maya.email, password: DEMO_PASSWORD },
      });
      expect(loginResponse.ok(), 'demo author login for screenshots').toBe(true);
      const ownerPage = await owner.newPage();

      await ownerPage.goto(`/posts/${firstPost._id}`);
      await expect(ownerPage.getByRole('heading', { level: 1, name: firstPost.title })).toBeVisible();
      await expect(ownerPage.locator('#comments [data-testid="comment-item"]')).toHaveCount(3);
      await settle(ownerPage);
      await shot(ownerPage, 'article');

      // Jump to the comments heading the way an in-page link (#comments) does:
      // block "start" respects the section's scroll-margin-top below the navbar.
      await ownerPage.evaluate(() => {
        document.getElementById('comments')?.scrollIntoView({ block: 'start' });
      });
      await expect(ownerPage.locator('#comments-heading')).toBeVisible();
      await expect(ownerPage.locator('#comment-text')).toBeVisible();
      await settle(ownerPage);
      await expect
        .poll(() => ownerPage.evaluate(() => window.scrollY))
        .toBeGreaterThan(200);
      await shot(ownerPage, 'comments');

      await ownerPage.goto('/create-post');
      await expect(ownerPage.locator('#post-title')).toBeVisible();
      await expect(ownerPage.getByRole('heading', { level: 1 })).toContainText(/new story/i);
      await ownerPage.locator('#post-title').fill('Notes on Building a Calmer Reading Habit');
      await ownerPage
        .locator('#post-desc')
        .fill(
          [
            'Reading online does not have to feel like standing in a crowded market. A few small choices — a quieter layout, fewer interruptions and room for one idea at a time — can turn a browser tab back into a place for thinking.',
            '',
            '## Start with one thing',
            'Before opening a new tab, decide what question you are trying to answer. A reading list that begins with intention is easier to finish than a pile of maybes.',
            '',
            '## Leave notes for your future self',
            'A sentence in your own words is worth more than a perfect highlight. Write down why an idea mattered while it is still fresh.',
          ].join('\n'),
        );
      await ownerPage.getByRole('button', { name: 'Design', exact: true }).click();
      await ownerPage.getByRole('button', { name: 'Lifestyle', exact: true }).click();
      // Typing leaves the caret at the end, which scrolls the inputs inside narrow
      // mobile widths. Reset them so the draft is shown from its first line.
      await ownerPage.evaluate(() => {
        const title = document.getElementById('post-title');
        const desc = document.getElementById('post-desc');
        if (title) title.scrollLeft = 0;
        if (desc) desc.scrollTop = 0;
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.scrollTo(0, 0);
      });
      await settle(ownerPage);
      await shot(ownerPage, 'create', { fullPage: true });

      await ownerPage.goto(`/edit-post/${editPost._id}`);
      await expect(ownerPage.locator('#post-title')).toHaveValue(editPost.title);
      await expect(ownerPage.getByRole('heading', { level: 1 })).toContainText('Edit your story');
      await ownerPage.evaluate(() => window.scrollTo(0, 0));
      await settle(ownerPage);
      await shot(ownerPage, 'edit', { fullPage: true });

      await ownerPage.goto('/my-blogs');
      await expect(ownerPage.getByRole('heading', { level: 1, name: 'My Blogs' })).toBeVisible();
      const mayaStories = posts.filter((post) => post.userId._id === maya._id).length;
      await expect(ownerPage.locator('main article')).toHaveCount(mayaStories);
      await settle(ownerPage);
      await shot(ownerPage, 'my-blogs');

      await ownerPage.goto(`/profile/${maya._id}`);
      await expect(ownerPage.getByRole('heading', { level: 1, name: DEMO_ACCOUNTS.maya.username })).toBeVisible();
      await expect(ownerPage.getByRole('tab')).toHaveCount(4);
      await expect(ownerPage.locator('main article')).toHaveCount(mayaStories);
      await settle(ownerPage);
      await shot(ownerPage, 'profile');

      if (viewport.menu) {
        await ownerPage.goto('/');
        await expect(ownerPage.getByRole('heading', { level: 1, name: 'Latest stories', exact: true })).toBeVisible();
        await expect(ownerPage.locator('main article').first()).toBeVisible();
        await ownerPage.getByRole('button', { name: 'Open menu' }).click();
        await expect(ownerPage.locator('#mobile-menu')).toBeVisible();
        await expect(ownerPage.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
        await settle(ownerPage);
        await shot(ownerPage, 'mobile-nav');
      }

      const expectedCount = BASE_PAGES.length + (viewport.menu ? 1 : 0);
      expect(captured).toBe(expectedCount);
    } finally {
      await guest.close().catch(() => {});
      await owner.close().catch(() => {});
    }
  });
}

test('the complete screenshot matrix exists on disk', () => {
  const expected = expectedFiles();
  const missing = expected.filter((relativePath) => {
    const file = path.join(SCREENSHOTS_DIR, relativePath);
    return !fs.existsSync(file) || fs.statSync(file).size < 6_000;
  });
  expect(missing, 'missing or empty screenshots').toEqual([]);
  expect(expected).toHaveLength(73);
});
