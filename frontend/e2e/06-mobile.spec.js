import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  DEMO_ACCOUNTS,
  DEMO_PASSWORD,
  PNG_1X1,
  UPLOADS_DIR,
  accountMenuButton,
  createAccountApi,
  createPostApi,
  sampleStory,
} from './helpers.js';

test.use({ viewport: { width: 390, height: 844 } });

async function expectNoHorizontalOverflow(page) {
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const root = document.documentElement;
        return root.scrollWidth - window.innerWidth;
      }),
    )
    .toBeLessThanOrEqual(1);
}

async function mobileLogin(page, { email, password }) {
  await page.goto('/login');
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
}

test.describe('Mobile experience (390×844 and 360×800)', () => {
  test('guest navigation: menu, mobile search and every public page fit the viewport', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main article').first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Latest stories', exact: true })).toBeVisible();

    // Desktop-only controls are hidden, mobile controls are shown.
    await expect(page.locator('#navbar-search-desktop')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Search stories' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
    await expect(page.locator('nav[aria-label="Primary"]')).toBeHidden();

    // Open the drawer and check guest links.
    await page.getByRole('button', { name: 'Open menu' }).click();
    const drawer = page.locator('#mobile-menu');
    await expect(drawer).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
    await expect(drawer.getByRole('link', { name: 'Home', exact: true })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Write a story' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Get started' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'My Blogs' })).toHaveCount(0);

    // Mobile search opens a full-width field; submitting shows results and closes the panel.
    await page.getByRole('button', { name: 'Close menu' }).click();
    await expect(drawer).toHaveCount(0);
    await page.getByRole('button', { name: 'Search stories' }).click();
    const mobileSearch = page.locator('#navbar-search-mobile');
    await expect(mobileSearch).toBeVisible();
    await expect(mobileSearch).toBeFocused();
    await mobileSearch.fill('calm');
    await mobileSearch.press('Enter');
    await expect(page).toHaveURL(/\/\?search=calm$/);
    await expect(page.locator('#mobile-search')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Results for');
    await expect(page.locator('main article')).toHaveCount(2);
    await expectNoHorizontalOverflow(page);

    // Reopening search restores the active query from the URL.
    await page.getByRole('button', { name: 'Search stories' }).click();
    await expect(page.locator('#navbar-search-mobile')).toHaveValue('calm');
    await page.getByRole('button', { name: 'Close search' }).click();
    await expect(page.locator('#mobile-search')).toHaveCount(0);

    // Drawer link navigates and closes the drawer; protected page asks for login.
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.locator('#mobile-menu').getByRole('link', { name: 'Write a story' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('#mobile-menu')).toHaveCount(0);

    // Public pages have no horizontal scroll at 390px and 360px.
    const story = await (await page.request.get('/api/posts?limit=1')).json();
    const postId = story.posts[0]._id;
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      for (const path of ['/', '/login', '/register', `/posts/${postId}`, '/?search=calm', '/missing-page']) {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        await expectNoHorizontalOverflow(page);
      }
    }
  });

  test('signed-in mobile menu: profile links, write button and logout', async ({ page }) => {
    await mobileLogin(page, { email: DEMO_ACCOUNTS.arjun.email, password: DEMO_PASSWORD });

    // On phones the Write button is an icon-only link; the avatar menu lives in the drawer.
    await expect(page.locator('a[aria-label="Write a story"]')).toBeVisible();
    await expect(accountMenuButton(page)).toBeHidden();

    await page.getByRole('button', { name: 'Open menu' }).click();
    const drawer = page.locator('#mobile-menu');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Home', exact: true })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Write a story' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'My Blogs' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Profile' })).toBeVisible();
    await expect(drawer).toContainText(DEMO_ACCOUNTS.arjun.username);
    await expect(drawer).toContainText(DEMO_ACCOUNTS.arjun.email);

    // Profile link closes the drawer and lands on the public profile with owner tools.
    await drawer.getByRole('link', { name: 'Profile' }).click();
    await expect(page).toHaveURL(/\/profile\/[a-f0-9]{24}$/);
    await expect(page.locator('#mobile-menu')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: DEMO_ACCOUNTS.arjun.username })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Stories/ })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Log out from the drawer.
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.locator('#mobile-menu').getByRole('button', { name: 'Log out' }).click();
    await expect(page.getByText('You have been logged out.')).toBeVisible();
    await expect(page.locator('#mobile-menu')).toHaveCount(0);
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(page.locator('#mobile-menu').getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(page.locator('#mobile-menu').getByRole('link', { name: 'My Blogs' })).toHaveCount(0);
  });

  test('owner pages (write, my blogs, profile settings) work and fit at 360px', async ({ page }) => {
    const account = await createAccountApi('mobile');
    const post = await createPostApi(
      account.session,
      sampleStory({
        title: 'A mobile-first field note about writing on a small screen',
        desc: 'Small screens reward clear thinking. A short paragraph, one honest idea and a calm layout beat a crowded page every single time.',
        categories: ['Design', 'Technology'],
      }),
    );

    try {
      await page.setViewportSize({ width: 360, height: 800 });
      await mobileLogin(page, account.creds);

      // Write button opens the editor; it fits the viewport.
      await page.locator('a[aria-label="Write a story"]').click();
      await expect(page).toHaveURL(/\/create-post$/);
      await expect(page.getByRole('heading', { level: 1, name: /Write a new story/i })).toBeVisible();
      await expect(page.locator('#post-title')).toBeVisible();
      await expect(page.locator('#post-desc')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Publish story' })).toBeVisible();
      await expectNoHorizontalOverflow(page);

      // My Blogs lists the story; row actions are reachable.
      await page.goto('/my-blogs');
      await expect(page.getByRole('heading', { level: 1, name: 'My Blogs' })).toBeVisible();
      const row = page.locator('main article');
      await expect(row).toHaveCount(1);
      await expect(row).toContainText('A mobile-first field note');
      await expect(row.getByRole('link', { name: 'Edit', exact: true })).toBeVisible();
      await expect(row.getByRole('link', { name: 'View', exact: true })).toBeVisible();
      await expect(row.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
      await expectNoHorizontalOverflow(page);

      // Owner profile tabs and edit form fit as well.
      await page.goto(`/profile/${account.profile._id}`);
      await expect(page.getByRole('heading', { level: 1, name: account.creds.username })).toBeVisible();
      await expect(page.getByRole('tab')).toHaveCount(4);
      await expectNoHorizontalOverflow(page);
      await page.locator('#profile-tab-profile').click();
      await expect(page.locator('#profile-username')).toBeVisible();
      await expectNoHorizontalOverflow(page);

      // Article page with comments form fits on the smallest viewport when signed in.
      await page.goto(`/posts/${post._id}`);
      await expect(page.getByRole('heading', { level: 1, name: post.title })).toBeVisible();
      await expect(page.locator('#comment-text')).toBeVisible();
      await expectNoHorizontalOverflow(page);
    } finally {
      await account.session.delete(`/api/posts/${post._id}`);
      await account.session.dispose();
    }
  });

  test('a story with an uploaded cover can be written and published on a phone', async ({ page }) => {
    const account = await createAccountApi('mobileupload');
    let postId = null;
    let coverFile = null;

    try {
      await mobileLogin(page, account.creds);
      await page.locator('a[aria-label="Write a story"]').click();
      await expect(page).toHaveURL(/\/create-post$/);

      await page.locator('#post-title').fill('Notes from a phone: publishing on a small screen');
      await page
        .locator('#post-desc')
        .fill(
          'Writing on a phone works when the form stays out of the way. A clear title, one topic and a cover image are enough to publish a first field note.',
        );
      await page.getByRole('button', { name: 'Design', exact: true }).click();
      await page.locator('#cover-file').setInputFiles({
        name: 'phone-cover.png',
        mimeType: 'image/png',
        buffer: PNG_1X1,
      });
      await expect(page.getByText('Cover image uploaded.')).toBeVisible();
      const preview = page.getByAltText('Selected cover preview');
      await expect(preview).toHaveAttribute('src', /^\/images\/uploads\/[\w.-]+\.png$/);
      coverFile = (await preview.getAttribute('src')).split('/').pop();

      await page.getByRole('button', { name: 'Publish story' }).click();
      await expect(page).toHaveURL(/\/posts\/[a-f0-9]{24}$/);
      postId = page.url().split('/').pop();
      await expect(page.getByRole('heading', { level: 1, name: 'Notes from a phone: publishing on a small screen' })).toBeVisible();
      await expect(page.getByText('Your story is live. Share it with the world!')).toBeVisible();
      await expect(page.getByRole('article').getByAltText('Cover illustration for “Notes from a phone: publishing on a small screen”')).toHaveAttribute(
        'src',
        `/images/uploads/${coverFile}`,
      );

      // The uploaded cover file exists on disk until the story is deleted.
      expect(fs.readdirSync(UPLOADS_DIR)).toContain(coverFile);

      // Delete through the API as the owner; the cover file is cleaned up too.
      const removed = await account.session.delete(`/api/posts/${postId}`);
      expect(removed.status).toBe(200);
      postId = null;
      await expect.poll(() => fs.readdirSync(UPLOADS_DIR).includes(coverFile)).toBe(false);
    } finally {
      if (postId) await account.session.delete(`/api/posts/${postId}`).catch(() => {});
      await account.session.dispose();
    }
  });
});
