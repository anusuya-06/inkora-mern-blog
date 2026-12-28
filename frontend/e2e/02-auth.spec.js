import { expect, test } from '@playwright/test';
import {
  accountMenuButton,
  createAccountApi,
  loginViaUi,
  logoutViaMenu,
  registerViaUi,
  uniqueUser,
} from './helpers.js';

test.describe('Registration, login and sessions', () => {
  test('registration validates input in the browser and keeps what was typed', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { level: 1, name: 'Create your Inkora account' })).toBeVisible();

    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByText('Username is required.')).toBeVisible();
    await expect(page.getByText('Email is required.')).toBeVisible();
    await expect(page.getByText('Password is required.')).toBeVisible();

    await page.locator('#register-username').fill('ab');
    await page.locator('#register-email').fill('not-an-email');
    await page.locator('#register-password').fill('short');
    await page.locator('#register-confirm').fill('different');
    await page.getByRole('button', { name: 'Create account', exact: true }).click();

    await expect(page.getByText('Username must be between 3 and 30 characters.')).toBeVisible();
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Password must be at least 8 characters long.')).toBeVisible();
    // Nothing typed was cleared by the failed validation.
    await expect(page.locator('#register-username')).toHaveValue('ab');
    await expect(page.locator('#register-email')).toHaveValue('not-an-email');

    // Fixing a field clears its error straight away.
    await page.locator('#register-username').fill('bad name!');
    await page.locator('#register-password').fill('longenough1');
    await page.locator('#register-confirm').fill('longenough2');
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByText('Username may only contain letters, numbers and underscores.')).toBeVisible();
    await expect(page.getByText('Passwords do not match.')).toBeVisible();

    await page.locator('#register-username').fill('good_name');
    await expect(page.getByText('Username may only contain letters, numbers and underscores.')).toHaveCount(0);
  });

  test('a new account can register, stays logged in after reload and logs out via the avatar menu', async ({ page, context }) => {
    const user = uniqueUser('writer');

    await registerViaUi(page, user);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(`Welcome to Inkora, ${user.username}!`)).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Latest stories', exact: true })).toBeVisible();

    // Session lives in an httpOnly cookie — never in browser storage.
    const cookies = await context.cookies();
    const tokenCookie = cookies.find((cookie) => cookie.name === 'inkora_token');
    expect(tokenCookie).toBeTruthy();
    expect(tokenCookie.httpOnly).toBe(true);
    expect(tokenCookie.sameSite).toBe('Lax');
    const storage = await page.evaluate(() => ({
      local: Object.keys(window.localStorage),
      session: Object.keys(window.sessionStorage),
    }));
    expect(storage.local).toEqual([]);
    expect(storage.session).toEqual([]);

    // Reload restores the session from the cookie.
    await page.reload();
    await expect(accountMenuButton(page)).toBeVisible();
    await page.getByRole('button', { name: `Account menu for ${user.username}` }).click();
    const menu = page.getByRole('menu', { name: 'Account' });
    await expect(menu).toBeVisible();
    await expect(menu).toContainText(user.email);
    await expect(menu.getByRole('menuitem', { name: 'Profile' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'My Blogs' })).toBeVisible();

    // Escape closes the menu and returns focus to the trigger.
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);

    await logoutViaMenu(page);
    await expect(page.getByText('You have been logged out.')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('link', { name: 'Log in', exact: true })).toBeVisible();
    await expect(accountMenuButton(page)).toHaveCount(0);
  });

  test('duplicate email and username are rejected with clear messages', async ({ page }) => {
    const existing = uniqueUser('taken');
    const owner = await createAccountApi('taken');
    await owner.session.dispose();
    existing.email = owner.creds.email;
    existing.username = owner.creds.username;

    await page.goto('/register');
    await page.locator('#register-username').fill(uniqueUser('fresh').username);
    await page.locator('#register-email').fill(existing.email);
    await page.locator('#register-password').fill('ValidPass#2026');
    await page.locator('#register-confirm').fill('ValidPass#2026');
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByText('An account with this email already exists.').first()).toBeVisible();
    await expect(page.locator('#register-email')).toHaveValue(existing.email);

    await page.locator('#register-username').fill(existing.username);
    await page.locator('#register-email').fill(uniqueUser('fresh').email);
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByText('That username is already taken.').first()).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test('login shows generic errors for bad credentials and redirects to the intended page', async ({ page }) => {
    const account = await createAccountApi('login');
    try {
      await page.goto('/login');
      await page.getByRole('button', { name: 'Log in', exact: true }).click();
      await expect(page.getByText('Email is required.')).toBeVisible();
      await expect(page.getByText('Password is required.')).toBeVisible();

      await page.locator('#login-email').fill(account.creds.email);
      await page.locator('#login-password').fill('wrong-password');
      await page.getByRole('button', { name: 'Log in', exact: true }).click();
      await expect(page.locator('form').getByRole('alert')).toContainText('Invalid email or password.');
      await expect(page.locator('#login-email')).toHaveValue(account.creds.email);

      await page.locator('#login-password').fill(account.creds.password);
      await page.getByRole('button', { name: 'Log in', exact: true }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole('button', { name: `Account menu for ${account.creds.username}` })).toBeVisible();
      await expect(page.getByText(`Welcome back, ${account.creds.username}!`)).toBeVisible();
    } finally {
      await account.session.dispose();
    }
  });

  test('protected routes send guests to login and return them to where they were going', async ({ page }) => {
    const account = await createAccountApi('guard');
    try {
      for (const path of ['/create-post', '/edit-post/507f1f77bcf86cd799439011', '/my-blogs']) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByRole('heading', { level: 1, name: 'Log in to Inkora' })).toBeVisible();

        await page.locator('#login-email').fill(account.creds.email);
        await page.locator('#login-password').fill(account.creds.password);
        await page.getByRole('button', { name: 'Log in', exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`${path.replace(/\//g, '\\/')}$`));
        await logoutViaMenu(page);
      }
    } finally {
      await account.session.dispose();
    }
  });

  test('registering from a protected route continues to that page', async ({ page }) => {
    const user = uniqueUser('redirect');
    await page.goto('/my-blogs');
    await expect(page).toHaveURL(/\/login$/);

    await page.getByRole('link', { name: 'Create an account' }).click();
    await expect(page).toHaveURL(/\/register$/);
    await page.locator('#register-username').fill(user.username);
    await page.locator('#register-email').fill(user.email);
    await page.locator('#register-password').fill(user.password);
    await page.locator('#register-confirm').fill(user.password);
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page).toHaveURL(/\/my-blogs$/);
    await expect(page.getByRole('heading', { level: 1, name: 'My Blogs' })).toBeVisible();
    await expect(page.getByText('No stories yet')).toBeVisible();
  });

  test('signed-in visitors are redirected away from login and register', async ({ page }) => {
    const account = await createAccountApi('away');
    try {
      await loginViaUi(page, account.creds);
      await page.goto('/login');
      await expect(page).toHaveURL(/\/$/);
      await page.goto('/register');
      await expect(page).toHaveURL(/\/$/);
      await expect(accountMenuButton(page)).toBeVisible();
    } finally {
      await account.session.dispose();
    }
  });

  test('the /logout page asks for confirmation before ending the session', async ({ page }) => {
    const account = await createAccountApi('bye');
    try {
      await page.goto('/logout');
      await expect(page.getByText("You're already logged out")).toBeVisible();

      await loginViaUi(page, account.creds);
      await page.goto('/logout');
      await expect(page.getByRole('heading', { name: 'Log out of Inkora?' })).toBeVisible();
      await expect(page.getByText('Stay signed in')).toBeVisible();

      await page.getByRole('link', { name: 'Stay signed in' }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(accountMenuButton(page)).toBeVisible();

      await page.goto('/logout');
      await page.getByRole('button', { name: 'Log out', exact: true }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole('link', { name: 'Log in', exact: true })).toBeVisible();
      await expect(page.getByText('You have been logged out.')).toBeVisible();

      await page.goto('/logout');
      await expect(page.getByText("You're already logged out")).toBeVisible();
    } finally {
      await account.session.dispose();
    }
  });
});
