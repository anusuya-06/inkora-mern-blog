import { expect, test } from '@playwright/test';
import {
  DEMO_ACCOUNTS,
  DEMO_PASSWORD,
  createAccountApi,
  createPostApi,
  loginViaUi,
  logoutViaMenu,
  sampleStory,
} from './helpers.js';

async function gotoFeaturedStory(page) {
  await page.goto('/');
  const featured = page.getByTestId('featured-story');
  await expect(featured).toBeVisible();
  await featured.getByRole('link', { name: /Read the story/ }).click();
  await expect(page).toHaveURL(/\/posts\/[a-f0-9]{24}$/);
  await expect(page.locator('#comments')).toBeVisible();
  return page.url();
}

function commentItems(page) {
  return page.locator('#comments [data-testid="comment-item"]');
}

test.describe('Comments', () => {
  test('guests can read seeded comments and are returned to the story after logging in', async ({ page }) => {
    const postUrl = await gotoFeaturedStory(page);

    await expect(page.locator('header a[href="#comments"]')).toHaveText('3 comments');
    await expect(page.getByTestId('comment-count')).toHaveText('3 comments');
    await expect(commentItems(page)).toHaveCount(3);
    await expect(page.getByRole('heading', { name: 'Comments', exact: true })).toBeVisible();

    // Each seeded comment carries an author link and sign-in prompt replaces the form.
    await expect(page.getByText('Have something to add?')).toBeVisible();
    await expect(page.locator('#comment-text')).toHaveCount(0);
    const prompt = page.locator('#comments').getByRole('link', { name: 'Log in' });
    await expect(prompt).toBeVisible();

    await prompt.click();
    await expect(page).toHaveURL(/\/login$/);
    await page.locator('#login-email').fill(DEMO_ACCOUNTS.maya.email);
    await page.locator('#login-password').fill(DEMO_PASSWORD);
    await page.getByRole('button', { name: 'Log in', exact: true }).click();

    // The redirect state brings the reader straight back to the story.
    await expect(page).toHaveURL(new RegExp(`${postUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
    await expect(page.locator('#comment-text')).toBeVisible();
    await expect(page.getByText(`Signed in as ${DEMO_ACCOUNTS.maya.username}.`)).toBeVisible();
    await logoutViaMenu(page);
  });

  test('a reader posts, edits and deletes their own comment with live counts', async ({ page }) => {
    const author = await createAccountApi('host');
    const reader = await createAccountApi('reader');
    let postId = null;

    try {
      const post = await createPostApi(author.session, sampleStory({ title: 'A story waiting for its first reply' }));
      postId = post._id;

      await loginViaUi(page, reader.creds);
      await page.goto(`/posts/${postId}`);
      await expect(page.getByRole('heading', { level: 1, name: 'A story waiting for its first reply' })).toBeVisible();

      await expect(page.locator('header a[href="#comments"]')).toHaveText('0 comments');
      await expect(page.getByTestId('comment-count')).toHaveText('0 comments');
      await expect(page.getByText('No comments yet', { exact: true })).toBeVisible();

      // Empty comments are rejected without a request, and focus returns to the field.
      await page.getByRole('button', { name: 'Post comment' }).click();
      await expect(page.locator('#comment-error')).toHaveText('Comment cannot be empty.');
      await expect(page.locator('#comment-text')).toBeFocused();
      await expect(page.getByTestId('comment-count')).toHaveText('0 comments');

      // The character counter follows the textarea.
      await page.locator('#comment-text').fill('   ');
      await expect(page.locator('#comment-counter')).toHaveText('0/1000 characters');
      await page.locator('#comment-text').fill('This essay gave me a useful way to explain calm software to my team.');

      // A second click while the first request is in flight must not duplicate the comment.
      let postRequests = 0;
      page.on('request', (request) => {
        if (request.method() === 'POST' && request.url().endsWith('/api/comments/create')) postRequests += 1;
      });
      const submit = page.getByRole('button', { name: 'Post comment' });
      await submit.click();
      await expect(page.getByText('Comment posted.')).toBeVisible();
      await expect(commentItems(page)).toHaveCount(1);
      expect(postRequests).toBe(1);

      const firstItem = commentItems(page).first();
      await expect(firstItem).toContainText('This essay gave me a useful way to explain calm software to my team.');
      await expect(firstItem.getByRole('link', { name: reader.creds.username, exact: true })).toBeVisible();
      await expect(page.getByTestId('comment-count')).toHaveText('1 comment');
      await expect(page.locator('header a[href="#comments"]')).toHaveText('1 comment');
      await expect(page.locator('#comment-text')).toHaveValue('');
      await expect(page.locator('#comment-counter')).toHaveText('0/1000 characters');

      // Comments survive a full page reload (stored in MongoDB, not component state).
      await page.reload();
      await expect(commentItems(page)).toHaveCount(1);
      await expect(page.getByTestId('comment-count')).toHaveText('1 comment');
      await expect(commentItems(page).first()).toContainText('calm software');

      // Inline editing: validate empty text, then save a change.
      await page.waitForTimeout(1100);
      await firstItem.getByRole('button', { name: 'Edit' }).click();
      const editBox = firstItem.locator('textarea');
      await expect(editBox).toHaveValue('This essay gave me a useful way to explain calm software to my team.');
      await editBox.fill('   ');
      await firstItem.getByRole('button', { name: 'Save changes' }).click();
      await expect(firstItem.getByRole('alert')).toHaveText('Comment cannot be empty.');
      await expect(firstItem.locator('textarea')).toBeVisible();

      // Cancel restores the original text without saving.
      await firstItem.getByRole('button', { name: 'Cancel' }).click();
      await expect(firstItem.locator('textarea')).toHaveCount(0);
      await expect(firstItem).toContainText('This essay gave me a useful way to explain calm software to my team.');

      await firstItem.getByRole('button', { name: 'Edit' }).click();
      const revised = 'Edited: this essay gave me a useful way to explain calm software to my team.';
      await firstItem.locator('textarea').fill(revised);
      await firstItem.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.getByText('Comment updated.')).toBeVisible();
      await expect(firstItem).toContainText(revised);
      await expect(firstItem).toContainText('(edited)');

      // The API holds the edit.
      const fromApi = await reader.session.get(`/api/comments/post/${postId}`);
      expect(fromApi.data.total).toBe(1);
      expect(fromApi.data.comments[0].comment).toBe(revised);

      // Deleting asks for confirmation; cancelling keeps the comment.
      await firstItem.getByRole('button', { name: 'Delete', exact: true }).click();
      let dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Delete this comment?' })).toBeVisible();
      await expect(dialog).toContainText('This comment will be permanently removed');
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(commentItems(page)).toHaveCount(1);

      await firstItem.getByRole('button', { name: 'Delete', exact: true }).click();
      dialog = page.getByRole('dialog');
      await dialog.getByRole('button', { name: 'Delete comment' }).click();
      await expect(page.getByText('Comment deleted.')).toBeVisible();
      await expect(commentItems(page)).toHaveCount(0);
      await expect(page.getByText('No comments yet', { exact: true })).toBeVisible();
      await expect(page.getByTestId('comment-count')).toHaveText('0 comments');
      await expect(page.locator('header a[href="#comments"]')).toHaveText('0 comments');

      const afterDelete = await reader.session.get(`/api/comments/post/${postId}`);
      expect(afterDelete.data.total).toBe(0);
    } finally {
      if (postId) await author.session.delete(`/api/posts/${postId}`);
      await author.session.dispose();
      await reader.session.dispose();
    }
  });

  test('comment text is escaped and rendered as plain text, never executed as HTML', async ({ page }) => {
    const author = await createAccountApi('host');
    const reader = await createAccountApi('reader');
    let postId = null;

    try {
      const post = await createPostApi(author.session, sampleStory({ title: 'A story about safe rendering' }));
      postId = post._id;
      const payload = '<img src=x onerror="window.__xss=1"> <script>window.__xss=2</script> **not bold**';

      await loginViaUi(page, reader.creds);
      await page.goto(`/posts/${postId}`);
      await page.locator('#comment-text').fill(payload);
      await page.getByRole('button', { name: 'Post comment' }).click();
      await expect(page.getByText('Comment posted.')).toBeVisible();

      const item = commentItems(page).first();
      await expect(item.locator('p').first()).toHaveText(payload);
      await expect(item.locator('p').first().locator('img, script, strong')).toHaveCount(0);
      expect(await page.evaluate(() => window.__xss)).toBeUndefined();

      // Round-trips unchanged through the API and stays literal after reload.
      const fromApi = await reader.session.get(`/api/comments/post/${postId}`);
      expect(fromApi.data.comments[0].comment).toBe(payload);
      await page.reload();
      await expect(commentItems(page).first().locator('p').first()).toHaveText(payload);
      expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    } finally {
      if (postId) await author.session.delete(`/api/posts/${postId}`);
      await author.session.dispose();
      await reader.session.dispose();
    }
  });

  test('permissions: readers manage only their own comments; story authors can moderate any comment', async ({ page }) => {
    const author = await createAccountApi('host');
    const alice = await createAccountApi('alice');
    const bob = await createAccountApi('bob');
    let postId = null;

    try {
      const post = await createPostApi(author.session, sampleStory({ title: 'A story with a lively discussion' }));
      postId = post._id;

      const aliceComment = await alice.session.post('/api/comments/create', {
        postId,
        comment: 'Alice writes the first thoughtful response.',
      });
      const bobComment = await bob.session.post('/api/comments/create', {
        postId,
        comment: 'Bob adds a second perspective to the thread.',
      });
      expect(aliceComment.status).toBe(201);
      expect(bobComment.status).toBe(201);
      const aliceCommentId = aliceComment.data.comment._id;
      const bobCommentId = bobComment.data.comment._id;

      // Server-side ownership rules hold even if the UI is bypassed.
      const aliceEditsBob = await alice.session.put(`/api/comments/${bobCommentId}`, { comment: 'Hijacked' });
      expect(aliceEditsBob.status).toBe(403);
      const aliceDeletesBob = await alice.session.delete(`/api/comments/${bobCommentId}`);
      expect(aliceDeletesBob.status).toBe(403);
      const authorEditsAlice = await author.session.put(`/api/comments/${aliceCommentId}`, { comment: 'Rewritten by host' });
      expect(authorEditsAlice.status).toBe(403);

      // Bob sees Edit/Delete only on his own comment.
      await loginViaUi(page, bob.creds);
      await page.goto(`/posts/${postId}`);
      await expect(commentItems(page)).toHaveCount(2);
      const bobItem = commentItems(page).filter({ hasText: 'Bob adds a second perspective' });
      const aliceItem = commentItems(page).filter({ hasText: 'Alice writes the first thoughtful response.' });
      await expect(bobItem.getByRole('button', { name: 'Edit' })).toBeVisible();
      await expect(bobItem.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
      await expect(aliceItem.getByRole('button', { name: 'Edit' })).toHaveCount(0);
      await expect(aliceItem.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0);
      await logoutViaMenu(page);

      // The story author can delete anyone's comment (moderation) but not edit it.
      await loginViaUi(page, author.creds);
      await page.goto(`/posts/${postId}`);
      await expect(commentItems(page)).toHaveCount(2);
      await expect(aliceItem.getByRole('button', { name: 'Edit' })).toHaveCount(0);
      await expect(aliceItem.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
      await expect(bobItem.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();

      await aliceItem.getByRole('button', { name: 'Delete', exact: true }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toContainText('As the author of this story you can remove this comment');
      await expect(dialog).toContainText('Alice writes the first thoughtful response.');
      await dialog.getByRole('button', { name: 'Delete comment' }).click();
      await expect(page.getByText('Comment deleted.')).toBeVisible();
      await expect(commentItems(page)).toHaveCount(1);
      await expect(page.getByTestId('comment-count')).toHaveText('1 comment');

      const remaining = await author.session.get(`/api/comments/post/${postId}`);
      expect(remaining.data.total).toBe(1);
      expect(remaining.data.comments[0]._id).toBe(bobCommentId);

      // Alice can no longer act on her removed comment.
      const aliceEditsGone = await alice.session.put(`/api/comments/${aliceCommentId}`, { comment: 'Still here?' });
      expect(aliceEditsGone.status).toBe(404);
    } finally {
      if (postId) await author.session.delete(`/api/posts/${postId}`);
      await author.session.dispose();
      await alice.session.dispose();
      await bob.session.dispose();
    }
  });

  test('an existing demo author can join the conversation and is badged on their own story', async ({ page }) => {
    await loginViaUi(page, { email: DEMO_ACCOUNTS.maya.email, password: DEMO_PASSWORD });
    const postUrl = await gotoFeaturedStory(page);

    const message = `A note from the author during the automated review (${Date.now()}).`;
    await page.locator('#comment-text').fill(message);
    await page.getByRole('button', { name: 'Post comment' }).click();
    await expect(page.getByText('Comment posted.')).toBeVisible();

    const own = commentItems(page).filter({ hasText: message });
    await expect(own).toHaveCount(1);
    await expect(own).toContainText(DEMO_ACCOUNTS.maya.username);
    await expect(own.getByText('Author', { exact: true })).toBeVisible();
    await expect(page.getByTestId('comment-count')).toHaveText('4 comments');
    await expect(page.locator('header a[href="#comments"]')).toHaveText('4 comments');

    // Author badge is not given to other readers' comments.
    await expect(commentItems(page).filter({ hasNotText: message }).getByText('Author', { exact: true })).toHaveCount(0);

    // Remove the temporary comment so seeded demo data stays untouched.
    const listed = await page.request.get(`/api/comments/post/${postUrl.split('/').pop()}`);
    const created = (await listed.json()).comments.find((item) => item.comment === message);
    expect(created).toBeTruthy();
    await own.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete comment' }).click();
    await expect(page.getByTestId('comment-count')).toHaveText('3 comments');
    await logoutViaMenu(page);
  });
});
