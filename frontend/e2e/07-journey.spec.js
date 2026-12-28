import { expect, test } from '@playwright/test';
import {
  WEB_URL,
  accountMenuButton,
  imageFiles,
  openAccountMenu,
  registerViaUi,
  uniqueUser,
  waitForUploads,
} from './helpers.js';

/**
 * The complete two-user journey from the brief, exercised in two isolated
 * browser contexts so the author and the reader have separate cookie jars:
 *
 *   author registers → writes a story with an uploaded cover → publishes
 *   reader registers → searches → reads → comments and edits the comment
 *   author sees the comment → replies → edits the story
 *   reader sees the updates → comments again
 *   reader visits the author's public profile
 *   author deletes the story from My Blogs → reader sees the story is gone
 *   cover upload, comments and story are all removed
 */
test.describe('Two-user journey', () => {
  test('author and reader publish, discuss, edit, verify public profile and delete', async ({ browser }) => {
    const authorContext = await browser.newContext({ baseURL: WEB_URL });
    const readerContext = await browser.newContext({ baseURL: WEB_URL });
    const authorPage = await authorContext.newPage();
    const readerPage = await readerContext.newPage();

    const author = uniqueUser('journey_author');
    const reader = uniqueUser('journey_reader');
    const baseTitle = 'Why Zephyr release reviews feel calmer';
    const revisedTitle = `${baseTitle}, revised`;
    let postId = null;
    let coverFile = null;

    try {
      // ------------------------------------------------------------------
      // 1. The author creates an account and publishes a story with a cover
      // ------------------------------------------------------------------
      await registerViaUi(authorPage, author);
      await expect(authorPage).toHaveURL(/\/$/);
      await authorPage.getByRole('link', { name: 'Write', exact: true }).click();
      await expect(authorPage).toHaveURL(/\/create-post$/);

      await authorPage.locator('#post-title').fill(baseTitle);
      const firstParagraph =
        'A release review works best when it spreads context instead of gatekeeping. The goal is not to catch people out, but to help the whole team understand what is about to change.';
      await authorPage
        .locator('#post-desc')
        .fill(
          [
            firstParagraph,
            '',
            '## Share the reasoning',
            'Write down the trade-offs, the rolled-back alternatives and the one risk that keeps you up at night.',
            '',
            '> A calm release is a shared responsibility, not a heroic last-minute rescue.',
          ].join('\n'),
        );
      await authorPage.getByRole('button', { name: 'Technology', exact: true }).click();
      await authorPage.getByRole('button', { name: 'Design', exact: true }).click();

      await authorPage.locator('#cover-file').setInputFiles(imageFiles.png);
      await expect(authorPage.getByText('Cover image uploaded.')).toBeVisible();
      const preview = authorPage.getByAltText('Selected cover preview');
      await expect(preview).toHaveAttribute('src', /^\/images\/uploads\/[\w.-]+\.png$/);
      coverFile = (await preview.getAttribute('src')).split('/').pop();

      await authorPage.getByRole('button', { name: 'Publish story' }).click();
      await expect(authorPage).toHaveURL(/\/posts\/[a-f0-9]{24}$/);
      postId = authorPage.url().split('/').pop();
      await expect(authorPage.getByRole('heading', { level: 1, name: baseTitle })).toBeVisible();
      await expect(authorPage.getByText('Your story is live. Share it with the world!')).toBeVisible();
      await expect(authorPage.locator('.article-body')).toContainText(firstParagraph);
      await expect(authorPage.getByRole('link', { name: /0 comments/ })).toBeVisible();

      // ------------------------------------------------------------------
      // 2. The reader registers in a separate browser, searches and reads
      // ------------------------------------------------------------------
      await registerViaUi(readerPage, reader);
      await expect(readerPage).toHaveURL(/\/$/);

      const search = readerPage.locator('#navbar-search-desktop');
      await search.fill('Zephyr');
      await search.press('Enter');
      await expect(readerPage).toHaveURL(/\/\?search=Zephyr$/);
      await expect(readerPage.getByRole('heading', { level: 1 })).toContainText('Results for');
      await expect(readerPage.locator('main article')).toHaveCount(1);
      const resultCard = readerPage.locator('main article').first();
      await expect(resultCard).toContainText(baseTitle);
      await expect(resultCard).toContainText(author.username);

      await resultCard.getByRole('link', { name: baseTitle }).click();
      await expect(readerPage).toHaveURL(new RegExp(`/posts/${postId}$`));
      await expect(readerPage.getByRole('heading', { level: 1, name: baseTitle })).toBeVisible();
      await expect(readerPage.locator('.article-body')).toContainText(firstParagraph);
      await expect(readerPage.locator('.article-body').getByRole('heading', { level: 2, name: 'Share the reasoning' })).toBeVisible();
      await expect(readerPage.locator('.article-body blockquote')).toContainText('A calm release is a shared responsibility');
      await expect(readerPage.getByAltText(`Cover illustration for “${baseTitle}”`)).toHaveAttribute('src', `/images/uploads/${coverFile}`);
      await expect(readerPage.getByRole('link', { name: author.username, exact: true }).first()).toBeVisible();
      await expect(readerPage.getByText('min read').first()).toBeVisible();

      // The visitor is not the owner, so editing and deleting are not offered.
      await expect(readerPage.getByRole('link', { name: 'Edit story' })).toHaveCount(0);
      await expect(readerPage.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0);

      // ------------------------------------------------------------------
      // 3. The reader leaves a comment and refines it
      // ------------------------------------------------------------------
      await expect(readerPage.getByText('No comments yet', { exact: true })).toBeVisible();
      const firstThought = 'The idea of spreading context instead of gatekeeping is going straight into our team handbook.';
      await readerPage.locator('#comment-text').fill(firstThought);
      await readerPage.getByRole('button', { name: 'Post comment' }).click();
      await expect(readerPage.getByText('Comment posted.')).toBeVisible();
      let readerComment = readerPage.locator('[data-testid="comment-item"]').filter({ hasText: firstThought });
      await expect(readerComment).toHaveCount(1);
      await expect(readerPage.locator('header a[href="#comments"]')).toHaveText('1 comment');

      await readerPage.waitForTimeout(1100);
      await readerComment.getByRole('button', { name: 'Edit' }).click();
      const revisedThought =
        'The idea of spreading context instead of gatekeeping is going straight into our team handbook. Thank you for writing this.';
      await readerComment.locator('textarea').fill(revisedThought);
      await readerComment.getByRole('button', { name: 'Save changes' }).click();
      await expect(readerPage.getByText('Comment updated.')).toBeVisible();
      readerComment = readerPage.locator('[data-testid="comment-item"]').filter({ hasText: revisedThought });
      await expect(readerComment).toHaveCount(1);
      await expect(readerComment).toContainText('(edited)');

      // ------------------------------------------------------------------
      // 4. The author sees the comment, replies and revises the story
      // ------------------------------------------------------------------
      await authorPage.reload();
      await expect(authorPage.locator('[data-testid="comment-item"]')).toHaveCount(1);
      await expect(authorPage.locator('[data-testid="comment-item"]').first()).toContainText(revisedThought);
      await expect(authorPage.locator('header a[href="#comments"]')).toHaveText('1 comment');

      const reply = 'Thank you — that is exactly the kind of team habit we hoped this piece would encourage.';
      await authorPage.locator('#comment-text').fill(reply);
      await authorPage.getByRole('button', { name: 'Post comment' }).click();
      await expect(authorPage.getByText('Comment posted.')).toBeVisible();
      await expect(authorPage.locator('[data-testid="comment-item"]')).toHaveCount(2);
      const authorReply = authorPage.locator('[data-testid="comment-item"]').filter({ hasText: reply });
      await expect(authorReply.getByText('Author', { exact: true })).toBeVisible();
      await expect(authorPage.locator('header a[href="#comments"]')).toHaveText('2 comments');

      await authorPage.getByRole('link', { name: 'Edit story' }).click();
      await expect(authorPage).toHaveURL(new RegExp(`/edit-post/${postId}$`));
      await expect(authorPage.locator('#post-title')).toHaveValue(baseTitle);
      await authorPage.locator('#post-title').fill(revisedTitle);
      await authorPage
        .locator('#post-desc')
        .fill(
          `${firstParagraph}\n\n## Share the reasoning\nWrite down the trade-offs, the rolled-back alternatives and the one risk that keeps you up at night.\n\n> A calm release is a shared responsibility, not a heroic last-minute rescue.\n\n## A closing note\nGood release reviews are less about gatekeeping and more about shared context.`,
        );
      await authorPage.getByRole('button', { name: 'Save changes' }).click();
      await expect(authorPage).toHaveURL(new RegExp(`/posts/${postId}$`));
      await expect(authorPage.getByText('Your changes have been saved.')).toBeVisible();
      await expect(authorPage.getByRole('heading', { level: 1, name: revisedTitle })).toBeVisible();
      await expect(authorPage.locator('.article-body').getByRole('heading', { level: 2, name: 'A closing note' })).toBeVisible();
      await expect(authorPage.locator('header a[href="#comments"]')).toHaveText('2 comments');

      // ------------------------------------------------------------------
      // 5. The reader reloads: revised story is visible, then comments again
      // ------------------------------------------------------------------
      await readerPage.reload();
      await expect(readerPage.getByRole('heading', { level: 1, name: revisedTitle })).toBeVisible();
      await expect(readerPage.locator('.article-body').getByRole('heading', { level: 2, name: 'A closing note' })).toBeVisible();
      await expect(readerPage.locator('[data-testid="comment-item"]')).toHaveCount(2);
      await expect(readerPage.locator('[data-testid="comment-item"]').filter({ hasText: reply }).getByText('Author', { exact: true })).toBeVisible();
      await expect(readerPage.locator('header a[href="#comments"]')).toHaveText('2 comments');

      const followUp = 'Follow-up question: how do you keep the review short enough that people actually read it?';
      await readerPage.locator('#comment-text').fill(followUp);
      await readerPage.getByRole('button', { name: 'Post comment' }).click();
      await expect(readerPage.getByText('Comment posted.')).toBeVisible();
      await expect(readerPage.locator('[data-testid="comment-item"]')).toHaveCount(3);
      await expect(readerPage.locator('header a[href="#comments"]')).toHaveText('3 comments');
      await expect(readerPage.locator('[data-testid="comment-item"]').first()).toContainText(followUp);

      // ------------------------------------------------------------------
      // 6. The reader visits the author's public profile from the story
      // ------------------------------------------------------------------
      await readerPage.getByRole('link', { name: author.username, exact: true }).first().click();
      await expect(readerPage).toHaveURL(/\/profile\/[a-f0-9]{24}$/);
      const profileUrl = readerPage.url();
      const authorId = profileUrl.split('/').pop();
      await expect(readerPage.getByRole('heading', { level: 1, name: author.username })).toBeVisible();
      await expect(readerPage.getByRole('heading', { level: 2, name: `Stories by ${author.username}` })).toBeVisible();
      await expect(readerPage.locator('main article')).toHaveCount(1);
      await expect(readerPage.locator('main article').first()).toContainText(revisedTitle);
      await expect(readerPage.getByRole('tab')).toHaveCount(0);
      await expect(readerPage.getByText('@example.test')).toHaveCount(0);

      // ------------------------------------------------------------------
      // 7. The author deletes the story from My Blogs
      // ------------------------------------------------------------------
      await openAccountMenu(authorPage);
      await authorPage.getByRole('menuitem', { name: 'My Blogs' }).click();
      await expect(authorPage).toHaveURL(/\/my-blogs$/);
      await expect(authorPage.getByRole('heading', { level: 1, name: 'My Blogs' })).toBeVisible();
      const row = authorPage.locator('main article');
      await expect(row).toHaveCount(1);
      await expect(row).toContainText(revisedTitle);
      await expect(row).toContainText('3 comments');

      await row.getByRole('button', { name: 'Delete', exact: true }).click();
      const dialog = authorPage.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Delete this story?' })).toBeVisible();
      await expect(dialog).toContainText('along with its 3 comments');
      await dialog.getByRole('button', { name: 'Delete story' }).click();
      await expect(authorPage.getByText('Story deleted.')).toBeVisible();
      await expect(authorPage.getByRole('heading', { name: 'No stories yet' })).toBeVisible();
      await expect(authorPage.locator('main article')).toHaveCount(0);

      // Everything tied to the story is gone: record, comments and uploaded cover.
      expect((await authorPage.request.get(`/api/posts/${postId}`)).status()).toBe(404);
      expect((await authorPage.request.get(`/api/comments/post/${postId}`)).status()).toBe(404);
      const uploads = await waitForUploads((files) => !files.includes(coverFile));
      expect(uploads).not.toContain(coverFile);

      // The author's public profile now has no stories and reports zero.
      await readerPage.goto(`/profile/${authorId}`);
      await expect(readerPage.getByRole('heading', { level: 1, name: author.username })).toBeVisible();
      await expect(readerPage.getByText('0 stories').first()).toBeVisible();
      await expect(readerPage.getByRole('heading', { name: `${author.username} hasn't published yet` })).toBeVisible();

      // ------------------------------------------------------------------
      // 8. The reader tries the old link and gets a clear not-found state
      // ------------------------------------------------------------------
      await readerPage.goto(`/posts/${postId}`);
      await expect(readerPage.getByRole('heading', { name: "We couldn't find that story" })).toBeVisible();
      await expect(readerPage.getByText('The story may have been removed by its author')).toBeVisible();
      await readerPage.getByRole('link', { name: 'Explore stories' }).click();
      await expect(readerPage).toHaveURL(/\/$/);
      await expect(readerPage.getByRole('heading', { level: 1, name: 'Latest stories', exact: true })).toBeVisible();
      await expect(readerPage.locator('main article').first()).toBeVisible();
      postId = null;

      // The author is still signed in after the deletion and can keep browsing.
      await expect(accountMenuButton(authorPage)).toHaveAttribute('aria-label', `Account menu for ${author.username}`);
    } finally {
      if (postId) {
        await authorPage.request.delete(`/api/posts/${postId}`, {
          headers: { 'X-CSRF-Token': 'cleanup' },
        }).catch(() => {});
      }
      await authorContext.close().catch(() => {});
      await readerContext.close().catch(() => {});
    }
  });
});
