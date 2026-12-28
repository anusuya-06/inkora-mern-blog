import { expect, test } from '@playwright/test';
import {
  PNG_1X1,
  createAccountApi,
  createPostApi,
  imageFiles,
  listUploads,
  loginViaUi,
  openAccountMenu,
  sampleStory,
  uploadImageApi,
  waitForUploads,
} from './helpers.js';

function filenameOf(webPath) {
  return String(webPath).split('/').pop();
}

test.describe('Writing, editing and deleting stories', () => {
  test('publishing a story: validation keeps input, cover uploads by content and the story goes live', async ({ page }) => {
    const account = await createAccountApi('author');
    const { session, creds } = account;
    let createdPostId = null;
    let uploadedFile = null;

    try {
      await loginViaUi(page, creds);

      // Reach the writing room through the navbar "Write" button.
      await page.getByRole('link', { name: 'Write', exact: true }).click();
      await expect(page).toHaveURL(/\/create-post$/);
      await expect(page.getByRole('heading', { level: 1, name: /Write a new story/i })).toBeVisible();

      // Empty submit → field errors + summary, focus moves to the first problem.
      await page.getByRole('button', { name: 'Publish story' }).click();
      await expect(page.getByText("Your story isn't ready yet")).toBeVisible();
      await expect(page.getByText('Title is required.')).toBeVisible();
      await expect(page.getByText('Select at least one category.')).toBeVisible();
      await expect(page.getByText('Story content is required.')).toBeVisible();
      await expect(page.locator('#post-title')).toBeFocused();

      // Partial input is preserved when validation fails again.
      const title = 'Testing a calmer path to reliable uploads';
      await page.locator('#post-title').fill(title);
      await page.locator('#post-desc').fill('Too short');
      await page.getByRole('button', { name: 'Publish story' }).click();
      await expect(page.getByText('Story content must be at least 20 characters long.')).toBeVisible();
      await expect(page.locator('#post-title')).toHaveValue(title);
      await expect(page.locator('#post-desc')).toHaveValue('Too short');

      // Word counter follows the textarea.
      const desc = [
        'Calm tools respect attention and never confuse activity with progress.',
        '',
        '## Start with the default',
        'A good default does the right thing before anyone opens a settings page.',
        '',
        '> Every notification is a promise to interrupt someone.',
        '',
        '- Make the quiet option obvious',
        '- Explain what will happen before it happens',
      ].join('\n');
      await page.locator('#post-desc').fill(desc);
      await expect(page.getByText(/words · \d+ min read/)).toBeVisible();
      await expect(page.getByText('Story content must be at least 20 characters long.')).toHaveCount(0);

      // Topics can be toggled on and off.
      const techChip = page.getByRole('button', { name: 'Technology', exact: true });
      const webChip = page.getByRole('button', { name: 'Web Development', exact: true });
      await techChip.click();
      await webChip.click();
      await expect(techChip).toHaveAttribute('aria-pressed', 'true');
      await expect(webChip).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: 'Lifestyle', exact: true }).click();
      await page.getByRole('button', { name: 'Lifestyle', exact: true }).click();
      await expect(page.getByText('2 of 5 selected')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Lifestyle', exact: true })).toHaveAttribute('aria-pressed', 'false');

      // Wrong file type is rejected before any request is made.
      await page.locator('#cover-file').setInputFiles({
        name: 'notes.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('definitely not an image'),
      });
      await expect(page.getByText('Only JPEG, PNG and WebP images are allowed.')).toBeVisible();
      await expect(page.getByAltText('Default cover preview')).toBeVisible();

      // A real PNG uploads, previews and is served back by Express.
      await page.locator('#cover-file').setInputFiles(imageFiles.png);
      await expect(page.getByText('Cover image uploaded.')).toBeVisible();
      const preview = page.getByAltText('Selected cover preview');
      await expect(preview).toBeVisible();
      await expect(page.getByRole('button', { name: 'Replace cover' })).toBeVisible();
      const coverPath = await preview.getAttribute('src');
      expect(coverPath).toMatch(/^\/images\/uploads\/[\w.-]+\.png$/);
      uploadedFile = filenameOf(coverPath);

      const filesOnDisk = await waitForUploads((files) => files.includes(uploadedFile));
      expect(filesOnDisk).toContain(uploadedFile);

      const served = await page.request.get(coverPath);
      expect(served.status()).toBe(200);
      expect(served.headers()['content-type']).toContain('image/png');
      expect(Buffer.compare(await served.body(), PNG_1X1)).toBe(0);

      // Publish and land on the story page.
      await page.getByRole('button', { name: 'Publish story' }).click();
      await expect(page).toHaveURL(/\/posts\/[a-f0-9]{24}$/);
      createdPostId = page.url().split('/').pop();

      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      await expect(page.getByText('Your story is live. Share it with the world!')).toBeVisible();
      await expect(page.getByAltText(`Cover illustration for “${title}”`)).toHaveAttribute('src', coverPath);
      await expect(page.getByText(`Written by`)).toBeVisible();
      await expect(page.getByRole('link', { name: creds.username }).first()).toBeVisible();

      // Markdown renders into real editorial elements.
      const body = page.locator('.article-body');
      await expect(body.getByRole('heading', { level: 2, name: 'Start with the default' })).toBeVisible();
      await expect(body.locator('blockquote')).toContainText('Every notification is a promise to interrupt someone.');
      await expect(body.locator('ul li')).toHaveCount(2);
      await expect(body.locator('p').first()).toContainText('Calm tools respect attention');

      // Categories appear as eyebrow links and chips; comment count starts at zero.
      await expect(page.getByRole('link', { name: 'Technology', exact: true }).first()).toBeVisible();
      await expect(page.getByRole('link', { name: 'Web Development', exact: true }).first()).toBeVisible();
      await expect(page.getByRole('link', { name: /0 comments/ })).toBeVisible();
      await expect(page.getByText('No comments yet', { exact: true })).toBeVisible();

      // API confirms the stored record belongs to the signed-in author.
      const stored = await session.get(`/api/posts/${createdPostId}`);
      expect(stored.status).toBe(200);
      expect(stored.data.post.title).toBe(title);
      expect(stored.data.post.photo).toBe(coverPath);
      expect(stored.data.post.userId.username).toBe(creds.username);
      expect(stored.data.post.categories).toEqual(['Technology', 'Web Development']);

      // The story shows up under My Blogs.
      await openAccountMenu(page);
      await page.getByRole('menuitem', { name: 'My Blogs' }).click();
      await expect(page).toHaveURL(/\/my-blogs$/);
      await expect(page.getByRole('main').getByRole('article')).toHaveCount(1);
      await expect(page.getByRole('main').getByRole('article')).toContainText(title);
      await expect(page.getByText('1 story published')).toBeVisible();
    } finally {
      if (createdPostId) await session.delete(`/api/posts/${createdPostId}`);
      await account.session.dispose();
      if (uploadedFile) {
        const files = await waitForUploads((current) => !current.includes(uploadedFile));
        expect(files).not.toContain(uploadedFile);
      }
    }
  });

  test('editing a story: prefilled form, replaced cover cleans up the old upload, removing the cover restores the default', async ({ page }) => {
    const account = await createAccountApi('editor');
    const { session, creds } = account;
    let postId = null;

    try {
      const firstCover = await uploadImageApi(session, imageFiles.png);
      const post = await createPostApi(
        session,
        sampleStory({ title: 'Notes on building calmer software', photo: firstCover }),
      );
      postId = post._id;
      const firstCoverFile = filenameOf(firstCover);
      expect(listUploads()).toContain(firstCoverFile);

      await loginViaUi(page, creds);
      await page.goto(`/edit-post/${postId}`);
      await expect(page.getByRole('heading', { level: 1, name: /Polish your story/i })).toBeVisible();

      // The form is prefilled from the stored story.
      await expect(page.locator('#post-title')).toHaveValue('Notes on building calmer software');
      await expect(page.locator('#post-desc')).toHaveValue(post.desc);
      await expect(page.getByRole('button', { name: 'Design', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByRole('button', { name: 'Technology', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByAltText('Selected cover preview')).toHaveAttribute('src', firstCover);

      // Change title and topics, replace the cover with a JPEG.
      const revisedTitle = 'Notes on building calmer software, revised';
      await page.locator('#post-title').fill(revisedTitle);
      await page.getByRole('button', { name: 'Technology', exact: true }).click();
      await page.getByRole('button', { name: 'Lifestyle', exact: true }).click();
      await page.locator('#cover-file').setInputFiles(imageFiles.jpg);
      await expect(page.getByText('Cover image uploaded.')).toBeVisible();
      await expect(page.getByAltText('Selected cover preview')).not.toHaveAttribute('src', firstCover);
      const secondCover = await page.getByAltText('Selected cover preview').getAttribute('src');
      expect(secondCover).toMatch(/^\/images\/uploads\/[\w.-]+\.jpg$/);
      const secondCoverFile = filenameOf(secondCover);
      expect(listUploads()).toContain(secondCoverFile);

      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page).toHaveURL(new RegExp(`/posts/${postId}$`));
      await expect(page.getByText('Your changes have been saved.')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: revisedTitle })).toBeVisible();
      await expect(page.getByRole('article').getByAltText(`Cover illustration for “${revisedTitle}”`)).toHaveAttribute('src', secondCover);
      await expect(page.getByRole('link', { name: 'Lifestyle', exact: true }).first()).toBeVisible();

      // The old uploaded cover is removed from disk once it is replaced.
      const afterReplace = await waitForUploads((files) => !files.includes(firstCoverFile));
      expect(afterReplace).not.toContain(firstCoverFile);
      expect(afterReplace).toContain(secondCoverFile);

      const stored = await session.get(`/api/posts/${postId}`);
      expect(stored.data.post.title).toBe(revisedTitle);
      expect(stored.data.post.categories).toEqual(['Design', 'Lifestyle']);
      expect(stored.data.post.photo).toBe(secondCover);
      expect(stored.data.post.desc).toContain('Calm software does not ask for attention');

      // Removing the cover falls back to the default cover and deletes the uploaded file.
      await page.goto(`/edit-post/${postId}`);
      await expect(page.getByAltText('Selected cover preview')).toHaveAttribute('src', secondCover);
      await page.getByRole('button', { name: 'Remove', exact: true }).click();
      await expect(page.getByAltText('Default cover preview')).toBeVisible();
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page).toHaveURL(new RegExp(`/posts/${postId}$`));
      await expect(page.getByRole('article').getByAltText(`Cover illustration for “${revisedTitle}”`)).toHaveAttribute(
        'src',
        '/images/default-cover.svg',
      );

      const afterRemove = await waitForUploads((files) => !files.includes(secondCoverFile));
      expect(afterRemove).not.toContain(secondCoverFile);
      const storedAfterRemove = await session.get(`/api/posts/${postId}`);
      expect(storedAfterRemove.data.post.photo).toBe('/images/default-cover.svg');
    } finally {
      if (postId) await session.delete(`/api/posts/${postId}`);
      await account.session.dispose();
    }
  });

  test('ownership: another signed-in user cannot edit or delete someone else\'s story', async ({ page }) => {
    const author = await createAccountApi('owner');
    const visitor = await createAccountApi('visitor');
    let postId = null;

    try {
      const post = await createPostApi(author.session, sampleStory({ title: 'A story only its author may change' }));
      postId = post._id;

      await loginViaUi(page, visitor.creds);
      await page.goto(`/posts/${postId}`);
      await expect(page.getByRole('heading', { level: 1, name: 'A story only its author may change' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Edit story' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0);

      await page.goto(`/edit-post/${postId}`);
      await expect(page.getByRole('heading', { name: 'You can only edit your own stories' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Read the story' })).toBeVisible();
      await expect(page.locator('#post-title')).toHaveCount(0);

      // The API enforces the same rule even when the UI is bypassed.
      const editAttempt = await visitor.session.put(`/api/posts/${postId}`, sampleStory({ title: 'Hijacked title' }));
      expect(editAttempt.status).toBe(403);
      const deleteAttempt = await visitor.session.delete(`/api/posts/${postId}`);
      expect(deleteAttempt.status).toBe(403);

      const unchanged = await author.session.get(`/api/posts/${postId}`);
      expect(unchanged.status).toBe(200);
      expect(unchanged.data.post.title).toBe('A story only its author may change');
    } finally {
      if (postId) await author.session.delete(`/api/posts/${postId}`);
      await author.session.dispose();
      await visitor.session.dispose();
    }
  });

  test('deleting a story from its page: confirmation dialog, comments and cover removed together', async ({ page }) => {
    const author = await createAccountApi('remover');
    const commenter = await createAccountApi('commenter');
    let postId = null;

    try {
      const cover = await uploadImageApi(author.session, imageFiles.png);
      const post = await createPostApi(
        author.session,
        sampleStory({ title: 'A story that will be deleted carefully', photo: cover }),
      );
      postId = post._id;
      const coverFile = filenameOf(cover);

      const first = await commenter.session.post('/api/comments/create', {
        postId,
        comment: 'First thoughtful comment on this story.',
      });
      const second = await commenter.session.post('/api/comments/create', {
        postId,
        comment: 'A second comment that should disappear with the story.',
      });
      expect(first.status).toBe(201);
      expect(second.status).toBe(201);

      await loginViaUi(page, author.creds);
      await page.goto(`/posts/${postId}`);
      await expect(page.getByRole('heading', { level: 1, name: 'A story that will be deleted carefully' })).toBeVisible();
      await expect(page.getByRole('link', { name: /2 comments/ })).toBeVisible();
      await expect(page.getByText('A second comment that should disappear with the story.')).toBeVisible();

      // Comments have their own Delete buttons (the story author can moderate),
      // so target the story-level action in the article header explicitly.
      const storyActions = page.locator('article > header');
      await storyActions.getByRole('button', { name: 'Delete', exact: true }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('heading', { name: 'Delete this story?' })).toBeVisible();
      await expect(dialog).toContainText('along with all 2 comments');

      // Escape closes the dialog without deleting anything.
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page).toHaveURL(new RegExp(`/posts/${postId}$`));

      await storyActions.getByRole('button', { name: 'Delete', exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Delete story' }).click();

      await expect(page).toHaveURL(/\/my-blogs$/);
      await expect(page.getByText('Story deleted.')).toBeVisible();
      await expect(page.getByText('No stories yet')).toBeVisible();

      const gone = await author.session.get(`/api/posts/${postId}`);
      expect(gone.status).toBe(404);

      const commentsAfter = await commenter.session.get(`/api/comments/post/${postId}`);
      expect(commentsAfter.status).toBe(404);

      const filesAfter = await waitForUploads((files) => !files.includes(coverFile));
      expect(filesAfter).not.toContain(coverFile);
      postId = null;
    } finally {
      if (postId) await author.session.delete(`/api/posts/${postId}`);
      await author.session.dispose();
      await commenter.session.dispose();
    }
  });

  test('My Blogs paginates, deletes from the list and updates counts without a reload', async ({ page }) => {
    const account = await createAccountApi('prolific');
    const { session, creds } = account;
    const createdIds = [];

    try {
      for (let index = 1; index <= 7; index += 1) {
        const post = await createPostApi(
          session,
          sampleStory({
            title: `Field note ${String(index).padStart(2, '0')} on patient craft`,
            desc: `Field note number ${index}. Slow work compounds in ways that rushed work never does, and the details are where trust is built.`,
            categories: ['Technology', 'Lifestyle'],
          }),
        );
        createdIds.push(post._id);
      }

      await loginViaUi(page, creds);
      await page.goto('/my-blogs');
      await expect(page.getByRole('heading', { level: 1, name: 'My Blogs' })).toBeVisible();
      await expect(page.getByText('7 stories published · Page 1 of 2')).toBeVisible();
      await expect(page.getByRole('main').getByRole('article')).toHaveCount(6);
      await expect(page.getByRole('main').getByRole('article').first()).toContainText('Field note 07');

      // Page 2 holds the oldest story.
      await page.getByRole('navigation', { name: 'Pagination' }).getByRole('button', { name: 'Next page' }).click();
      await expect(page.getByText('7 stories published · Page 2 of 2')).toBeVisible();
      await expect(page.getByRole('main').getByRole('article')).toHaveCount(1);
      await expect(page.getByRole('main').getByRole('article')).toContainText('Field note 01');

      // Cancel first: nothing is deleted.
      const onlyRow = page.getByRole('main').getByRole('article');
      await onlyRow.getByRole('button', { name: 'Delete', exact: true }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Delete this story?' })).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(onlyRow).toContainText('Field note 01');

      // Confirm: the empty page 2 steps back to page 1 automatically.
      await onlyRow.getByRole('button', { name: 'Delete', exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Delete story' }).click();
      await expect(page.getByText('Story deleted.')).toBeVisible();
      await expect(page.getByText('6 stories published · Page 1 of 2')).toHaveCount(0);
      await expect(page.getByText('6 stories published', { exact: true })).toBeVisible();
      await expect(page.getByRole('main').getByRole('article')).toHaveCount(6);
      await expect(page.getByRole('main')).not.toContainText('Field note 01');

      // Deleting from page 1 updates the list and total in place.
      await page.getByRole('main').getByRole('article').first().getByRole('button', { name: 'Delete', exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Delete story' }).click();
      await expect(page.getByRole('main').getByRole('article')).toHaveCount(5);
      await expect(page.getByText('5 stories published', { exact: true })).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'Pagination' })).toHaveCount(0);

      const remaining = await session.get(`/api/posts/user/${account.profile._id}?limit=50`);
      expect(remaining.data.pagination.total).toBe(5);
    } finally {
      const remaining = await session.get(`/api/posts/user/${account.profile._id}?limit=50`);
      for (const post of remaining.data?.posts || []) {
        await session.delete(`/api/posts/${post._id}`);
      }
      for (const id of createdIds) await session.delete(`/api/posts/${id}`);
      await account.session.dispose();
    }
  });
});
