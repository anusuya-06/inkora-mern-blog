import { expect, test } from '@playwright/test';
import {
  DEMO_ACCOUNTS,
  accountMenuButton,
  apiSession,
  createAccountApi,
  createPostApi,
  imageFiles,
  loginViaUi,
  logoutViaMenu,
  sampleStory,
  uniqueUser,
  uploadImageApi,
  waitForUploads,
} from './helpers.js';

function filenameOf(webPath) {
  return String(webPath).split('/').pop();
}

function profileHeader(page) {
  return page.locator('section[aria-labelledby="profile-name"]');
}

async function openOwnProfile(page) {
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/profile\/[a-f0-9]{24}$/);
}

test.describe('Profiles, account settings and account deletion', () => {
  test('a public profile shows bio, joined date and stories without private controls or email', async ({ page }) => {
    const feedResponse = await page.request.get('/api/posts?limit=50');
    expect(feedResponse.ok()).toBe(true);
    const feed = await feedResponse.json();
    const mayaPosts = feed.posts.filter((post) => post.userId.username === DEMO_ACCOUNTS.maya.username);
    expect(mayaPosts.length).toBeGreaterThan(0);
    const mayaId = mayaPosts[0].userId._id;

    const publicProfile = await (await page.request.get(`/api/users/${mayaId}`)).json();
    expect(publicProfile.user.email).toBeUndefined();

    // Arrive at the profile through an author link on a story page.
    const story = mayaPosts[0];
    await page.goto(`/posts/${story._id}`);
    await expect(page.getByRole('heading', { level: 1, name: story.title })).toBeVisible();
    await page.locator(`a[aria-label="View ${DEMO_ACCOUNTS.maya.username}'s profile"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`/profile/${mayaId}$`));

    const header = profileHeader(page);
    await expect(header.getByRole('heading', { level: 1, name: DEMO_ACCOUNTS.maya.username })).toBeVisible();
    await expect(header.getByText(publicProfile.user.bio)).toBeVisible();
    await expect(header.getByText(`${mayaPosts.length} ${mayaPosts.length === 1 ? 'story' : 'stories'}`).first()).toBeVisible();
    await expect(header.getByText(/^Joined /)).toBeVisible();

    // Private data and owner controls must not be shown to visitors.
    await expect(header.getByText('Only visible to you')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('@inkora.demo');
    await expect(page.getByRole('button', { name: 'Edit profile' })).toHaveCount(0);
    await expect(page.getByRole('tab')).toHaveCount(0);
    await expect(page.getByRole('main').getByRole('link', { name: 'Write a story' })).toHaveCount(0);

    // Their stories are listed as cards linking to the articles.
    await expect(page.getByRole('heading', { level: 2, name: `Stories by ${DEMO_ACCOUNTS.maya.username}` })).toBeVisible();
    const cards = page.locator('main article');
    await expect(cards).toHaveCount(mayaPosts.length);
    await expect(cards.first()).toContainText(mayaPosts[0].title);
    await cards.first().getByRole('link', { name: mayaPosts[0].title }).click();
    await expect(page).toHaveURL(new RegExp(`/posts/${mayaPosts[0]._id}$`));

    // Unknown or malformed ids show a friendly empty state.
    for (const badId of ['507f1f77bcf86cd799439011', 'not-a-valid-id']) {
      await page.goto(`/profile/${badId}`);
      await expect(page.getByRole('heading', { name: "We couldn't find that profile" })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
    }

    // /profile is a protected route and sends guests to login.
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('the owner can navigate profile tabs, edit details, upload and remove an avatar', async ({ page }) => {
    const account = await createAccountApi('owner');
    const { session, creds } = account;
    let username = creds.username;
    let uploadedAvatarFile = null;

    try {
      await loginViaUi(page, creds);

      // The account menu leads to the owner's profile.
      await accountMenuButton(page).click();
      await page.getByRole('menuitem', { name: 'Profile' }).click();
      await expect(page).toHaveURL(new RegExp(`/profile/${account.profile._id}$`));

      const header = profileHeader(page);
      await expect(header.getByRole('heading', { level: 1, name: username })).toBeVisible();
      await expect(header).toContainText(creds.email);
      await expect(header.getByText('Only visible to you')).toBeVisible();
      await expect(header.getByText('0 stories')).toBeVisible();
      await expect(header.locator('img')).toHaveAttribute('src', '/images/avatars/default.svg');
      await expect(header.getByRole('button', { name: 'Edit profile' })).toBeVisible();
      await expect(header.getByRole('link', { name: 'Write a story' })).toBeVisible();
      await expect(page.getByRole('heading', { name: "You haven't published a story yet" })).toBeVisible();

      // Owner tabs support arrow, Home and End keys.
      const tabs = page.getByRole('tab');
      await expect(tabs).toHaveCount(4);
      await expect(page.locator('#profile-tab-stories')).toHaveAttribute('aria-selected', 'true');
      await page.locator('#profile-tab-stories').focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('#profile-tab-profile')).toBeFocused();
      await expect(page.locator('#profile-tab-profile')).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('#profile-panel-profile')).toBeVisible();
      await page.keyboard.press('End');
      await expect(page.locator('#profile-tab-danger')).toBeFocused();
      await expect(page.locator('#profile-tab-danger')).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('heading', { name: 'Delete account', exact: true })).toBeVisible();
      await page.keyboard.press('Home');
      await expect(page.locator('#profile-tab-stories')).toBeFocused();
      await expect(page.locator('#profile-panel-stories')).toBeVisible();

      // The header shortcut opens the edit panel too.
      await page.locator('#profile-tab-stories').click();
      await header.getByRole('button', { name: 'Edit profile' }).click();
      await expect(page.locator('#profile-tab-profile')).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('heading', { name: 'Profile details' })).toBeVisible();
      await expect(page.locator('#profile-email')).toHaveValue(creds.email);
      await expect(page.locator('#profile-email')).toBeDisabled();

      // Client-side validation keeps what was typed.
      await page.locator('#profile-username').fill('ab');
      await page.getByRole('button', { name: 'Save profile' }).click();
      await expect(page.getByText('Username must be between 3 and 30 characters.')).toBeVisible();
      await expect(page.locator('#profile-username')).toHaveValue('ab');

      // Server-side uniqueness errors are shown next to the field.
      await page.locator('#profile-username').fill(DEMO_ACCOUNTS.maya.username);
      await page.getByRole('button', { name: 'Save profile' }).click();
      await expect(page.locator('#profile-username-error')).toHaveText('That username is already taken.');
      await expect(page.locator('#profile-username')).toHaveValue(DEMO_ACCOUNTS.maya.username);

      // Save a valid username and bio.
      const fresh = uniqueUser('renamed');
      username = fresh.username;
      const bio = 'I write about calm interfaces, patient craft and the people behind the tools.';
      await page.locator('#profile-username').fill(username);
      await page.locator('#profile-bio').fill(bio);
      await page.getByRole('button', { name: 'Save profile' }).click();
      await expect(page.getByText('Profile updated successfully.')).toBeVisible();
      await expect(header.getByRole('heading', { level: 1, name: username })).toBeVisible();
      await expect(header.getByText(bio)).toBeVisible();
      await expect(accountMenuButton(page)).toHaveAttribute('aria-label', `Account menu for ${username}`);

      // Details persist after a reload.
      await page.reload();
      await expect(profileHeader(page).getByRole('heading', { level: 1, name: username })).toBeVisible();
      await expect(profileHeader(page).getByText(bio)).toBeVisible();

      // Upload a real PNG avatar: it is stored, served and reflected everywhere.
      await page.locator('#profile-tab-profile').click();
      const avatarImg = profileHeader(page).locator('img');
      await page.locator('#profile-avatar-file').setInputFiles(imageFiles.png);
      await expect(page.getByText('Profile photo updated.').first()).toBeVisible();
      await expect(avatarImg).toHaveAttribute('src', /^\/images\/uploads\/[\w.-]+\.png$/);
      const uploadedSrc = await avatarImg.getAttribute('src');
      uploadedAvatarFile = filenameOf(uploadedSrc);
      expect((await waitForUploads((files) => files.includes(uploadedAvatarFile)))).toContain(uploadedAvatarFile);
      await expect(page.getByRole('button', { name: 'Replace photo' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Remove photo' })).toBeVisible();

      // The navbar avatar refreshes from the current-user endpoint.
      await expect(page.locator('header button[aria-haspopup="menu"] img')).toHaveAttribute('src', uploadedSrc);
      await accountMenuButton(page).click();
      const menu = page.getByRole('menu', { name: 'Account' });
      await expect(menu).toBeVisible();
      await expect(menu).toContainText(username);
      await page.keyboard.press('Escape');
      await expect(menu).toHaveCount(0);

      const avatarServed = await page.request.get(uploadedSrc);
      expect(avatarServed.status()).toBe(200);
      expect(avatarServed.headers()['content-type']).toContain('image/png');

      await page.reload();
      await expect(profileHeader(page).locator('img')).toHaveAttribute('src', uploadedSrc);

      // Removing the photo falls back to the default avatar and deletes the old file.
      await page.locator('#profile-tab-profile').click();
      await page.getByRole('button', { name: 'Remove photo' }).click();
      await expect(page.getByText('Profile photo removed.').first()).toBeVisible();
      await expect(profileHeader(page).locator('img')).toHaveAttribute('src', '/images/avatars/default.svg');
      const afterRemove = await waitForUploads((files) => !files.includes(uploadedAvatarFile));
      expect(afterRemove).not.toContain(uploadedAvatarFile);
      uploadedAvatarFile = null;
      await expect(page.getByRole('button', { name: 'Upload photo' })).toBeVisible();
      const fromApi = await session.get(`/api/users/${account.profile._id}`);
      expect(fromApi.data.user.profilePicture).toBe('/images/avatars/default.svg');
      expect(fromApi.data.user.username).toBe(username);
    } finally {
      if (uploadedAvatarFile) {
        await waitForUploads((files) => !files.includes(uploadedAvatarFile));
      }
      await session.dispose();
    }
  });

  test('changing the password validates the current one, keeps this session alive and retires the old password and tokens', async ({ page }) => {
    const account = await createAccountApi('password');
    const { session, creds } = account;
    const newPassword = `${creds.password}New!`;

    try {
      await loginViaUi(page, creds);
      await openOwnProfile(page);
      await page.locator('#profile-tab-password').click();
      await expect(page.getByRole('heading', { name: 'Change password' })).toBeVisible();

      // Required fields are checked in the browser.
      await page.getByRole('button', { name: 'Update password' }).click();
      await expect(page.getByText('Current password is required.')).toBeVisible();
      await expect(page.getByText('New password is required.')).toBeVisible();
      await expect(page.locator('#password-current')).toBeFocused();

      // The new password has to differ from the current one.
      await page.locator('#password-current').fill(creds.password);
      await page.locator('#password-new').fill(creds.password);
      await page.locator('#password-confirm').fill(creds.password);
      await page.getByRole('button', { name: 'Update password' }).click();
      await expect(page.getByText('New password must be different from the current password.')).toBeVisible();

      // A wrong current password is rejected by the API.
      await page.locator('#password-current').fill('definitely-wrong-password');
      await page.locator('#password-new').fill(newPassword);
      await page.locator('#password-confirm').fill(newPassword);
      await page.getByRole('button', { name: 'Update password' }).click();
      await expect(page.locator('#password-current-error')).toHaveText('Your current password is incorrect.');
      await expect(page.locator('#password-current')).toHaveValue('definitely-wrong-password');

      // Mismatched confirmation is caught before sending.
      await page.locator('#password-current').fill(creds.password);
      await page.locator('#password-confirm').fill(`${newPassword}-different`);
      await page.getByRole('button', { name: 'Update password' }).click();
      await expect(page.getByText('Passwords do not match.')).toBeVisible();

      // Valid change: toast, form reset, session stays signed in, old sessions are retired.
      await page.locator('#password-confirm').fill(newPassword);
      await page.getByRole('button', { name: 'Update password' }).click();
      await expect(page.getByText('Password updated successfully.').first()).toBeVisible();
      await expect(page.locator('#password-current')).toHaveValue('');
      await expect(page.locator('#password-new')).toHaveValue('');
      await expect(page.locator('#password-confirm')).toHaveValue('');

      await page.reload();
      await expect(accountMenuButton(page)).toHaveAttribute('aria-label', `Account menu for ${creds.username}`);
      const oldTokenSession = await session.get('/api/auth/refetch');
      expect(oldTokenSession.status).toBe(401);

      // Log in again with the new password, and confirm the old one no longer works.
      await logoutViaMenu(page);
      await page.goto('/login');
      await page.locator('#login-email').fill(creds.email);
      await page.locator('#login-password').fill(creds.password);
      await page.getByRole('button', { name: 'Log in', exact: true }).click();
      await expect(page.locator('form').getByRole('alert')).toContainText('Invalid email or password.');
      await page.locator('#login-password').fill(newPassword);
      await page.getByRole('button', { name: 'Log in', exact: true }).click();
      await expect(accountMenuButton(page)).toHaveAttribute('aria-label', `Account menu for ${creds.username}`);
      await expect(page.getByText(`Welcome back, ${creds.username}!`)).toBeVisible();
    } finally {
      await session.dispose();
    }
  });

  test('deleting an account requires password + confirmation and removes posts, comments and images', async ({ page }) => {
    const owner = await createAccountApi('leaver');
    const other = await createAccountApi('stay');
    let ownerPostId = null;
    let otherPostId = null;
    let uploadedFiles = [];

    try {
      // The leaving account has an uploaded avatar and cover, a story, and a comment on someone else's story.
      const avatarUrl = await uploadImageApi(owner.session, imageFiles.png);
      const coverUrl = await uploadImageApi(owner.session, imageFiles.jpg);
      await owner.session.put(`/api/users/${owner.profile._id}`, { profilePicture: avatarUrl });
      const ownerPost = await createPostApi(
        owner.session,
        sampleStory({ title: 'A story that leaves with its author', photo: coverUrl }),
      );
      ownerPostId = ownerPost._id;
      otherPostId = (await createPostApi(other.session, sampleStory({ title: 'A story that stays behind' })))._id;
      const leavingComment = await owner.session.post('/api/comments/create', {
        postId: otherPostId,
        comment: 'This comment should vanish when its writer deletes their account.',
      });
      expect(leavingComment.status).toBe(201);

      uploadedFiles = [filenameOf(avatarUrl), filenameOf(coverUrl)];
      const present = await waitForUploads((files) => uploadedFiles.every((name) => files.includes(name)));
      expect(present).toEqual(expect.arrayContaining(uploadedFiles));

      await loginViaUi(page, owner.creds);
      await openOwnProfile(page);
      await page.locator('#profile-tab-danger').click();
      await expect(page.getByRole('heading', { name: 'Delete account', exact: true })).toBeVisible();
      await expect(page.getByText('All 1 of your published story and their uploaded covers')).toBeVisible();
      await page.getByRole('button', { name: 'Delete my account' }).click();

      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Permanently delete your account?' })).toBeVisible();
      await expect(dialog).toContainText("We'll remove your profile, 1 story and all related comments and images.");
      const confirm = dialog.getByRole('button', { name: 'Delete account forever' });
      await expect(confirm).toBeDisabled();

      // Both the password and the checkbox are required to enable confirmation.
      await dialog.locator('#delete-account-password').fill(owner.creds.password);
      await expect(confirm).toBeDisabled();
      await dialog.locator('#delete-account-understood').check();
      await expect(confirm).toBeEnabled();

      // Cancelling leaves everything intact.
      await dialog.getByRole('button', { name: 'Keep my account' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect((await owner.session.get(`/api/posts/${ownerPostId}`)).status).toBe(200);

      // A wrong password is rejected without deleting anything.
      await page.getByRole('button', { name: 'Delete my account' }).click();
      const retryDialog = page.getByRole('dialog');
      await retryDialog.locator('#delete-account-password').fill('not-the-right-password');
      await retryDialog.locator('#delete-account-understood').check();
      await retryDialog.getByRole('button', { name: 'Delete account forever' }).click();
      await expect(retryDialog.locator('#delete-account-error')).toHaveText('Password is incorrect.');
      await expect(page.getByRole('dialog')).toBeVisible();
      expect((await owner.session.get('/api/auth/refetch')).status).toBe(200);

      // Correct password + confirmation deletes the account and signs this browser out.
      await retryDialog.locator('#delete-account-password').fill(owner.creds.password);
      await retryDialog.getByRole('button', { name: 'Delete account forever' }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(
        page.getByText('Your account and all of its content have been permanently deleted.'),
      ).toBeVisible();
      await expect(page.getByRole('link', { name: 'Log in', exact: true })).toBeVisible();
      await expect(accountMenuButton(page)).toHaveCount(0);

      // Server state: account, story, cover, avatar and comments written by the account are gone.
      expect((await owner.session.get('/api/auth/refetch')).status).toBe(401);
      expect((await other.session.get(`/api/posts/${ownerPostId}`)).status).toBe(404);
      expect((await other.session.get(`/api/users/${owner.profile._id}`)).status).toBe(404);
      const commentsOnOther = await other.session.get(`/api/comments/post/${otherPostId}`);
      expect(commentsOnOther.status).toBe(200);
      expect(commentsOnOther.data.total).toBe(0);

      // The other author's story and cover are untouched.
      expect((await other.session.get(`/api/posts/${otherPostId}`)).status).toBe(200);
      const filesAfter = await waitForUploads((files) => uploadedFiles.every((name) => !files.includes(name)));
      for (const name of uploadedFiles) expect(filesAfter).not.toContain(name);
      uploadedFiles = [];

      // The deleted credentials can no longer log in.
      const fresh = await apiSession();
      const loginAttempt = await fresh.post('/api/auth/login', owner.creds);
      expect(loginAttempt.status).toBe(401);
      await fresh.dispose();
    } finally {
      if (ownerPostId) await other.session.delete(`/api/posts/${ownerPostId}`).catch(() => {});
      if (otherPostId) await other.session.delete(`/api/posts/${otherPostId}`).catch(() => {});
      if (uploadedFiles.length) {
        await waitForUploads((files) => uploadedFiles.every((name) => !files.includes(name)));
      }
      await owner.session.dispose().catch(() => {});
      await other.session.dispose();
    }
  });
});
