import { expect, test } from '@playwright/test';

test.describe('Home, search and topic filters', () => {
  test('renders the editorial hero, featured story and latest grid from the API', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: /Ideas worth sharing/i })).toBeVisible();
    await expect(page.getByTestId('featured-story')).toContainText('Featured story');
    await expect(page.getByTestId('featured-story')).toContainText('The Quiet Revolution');
    await expect(page.getByTestId('featured-story').getByRole('link', { name: 'Read the story' })).toBeVisible();

    await expect(page.getByRole('heading', { name: 'Latest stories', exact: true })).toBeVisible();
    await expect(page.locator('main article')).toHaveCount(10);
    await expect(page.getByText('16 stories', { exact: true }).first()).toBeVisible();

    // Covers come from the Express static folder and must actually load. Cards
    // below the fold are lazy-loaded, so scroll to the end before checking.
    await page.locator('main article').last().scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.locator('main article img').evaluateAll(
          (images) => images.filter((image) => !image.complete || image.naturalWidth === 0).length,
        ),
      )
      .toBe(0);

    const pagination = page.getByRole('navigation', { name: 'Pagination' });
    await expect(pagination).toBeVisible();
    await expect(pagination.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    await expect(pagination.getByRole('button', { name: 'Previous page' })).toBeDisabled();
  });

  test('paginates through stories and handles out-of-range pages', async ({ page }) => {
    await page.goto('/');
    const pagination = page.getByRole('navigation', { name: 'Pagination' });

    await pagination.getByRole('button', { name: 'Next page' }).click();
    await expect(page).toHaveURL(/\/?\?page=2$/);
    await expect(page.getByText('Page 2 of 2').first()).toBeVisible();
    await expect(page.locator('main article')).toHaveCount(6);
    await expect(page.getByTestId('featured-story')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();

    await page.getByRole('button', { name: 'Previous page' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('featured-story')).toBeVisible();

    await page.goto('/?page=999');
    await expect(page.getByRole('heading', { name: 'Nothing on this page' })).toBeVisible();
    await page.getByRole('button', { name: 'Back to page 1' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('featured-story')).toBeVisible();
  });

  test('search updates the URL, keeps the query in the navbar and shows matching stories', async ({ page }) => {
    await page.goto('/');
    const search = page.locator('#navbar-search-desktop');
    await search.fill('calm');
    await search.press('Enter');

    await expect(page).toHaveURL(/\/\?search=calm$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Results for');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('calm');
    await expect(page.getByRole('main').getByRole('article')).toHaveCount(2);
    await expect(page.getByRole('main').getByRole('article').first()).toContainText('Slow Interfaces');
    await expect(page.locator('#navbar-search-desktop')).toHaveValue('calm');

    // A fresh visit with URL parameters restores the search state.
    await page.goto('/?search=calm');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Results for');
    await expect(page.locator('#navbar-search-desktop')).toHaveValue('calm');

    // The search field on the navbar starts a new search from any page.
    await page.goto('/?category=Design');
    await page.locator('#navbar-search-desktop').fill('calm');
    await page.locator('#navbar-search-desktop').press('Enter');
    await expect(page).toHaveURL(/\/\?search=calm$/);
  });

  test('shows a helpful empty state for searches with no matches', async ({ page }) => {
    await page.goto('/?search=zzzznotopic');
    await expect(page.getByText('No stories found for “zzzznotopic”')).toBeVisible();
    await expect(page.locator('main article')).toHaveCount(0);

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('featured-story')).toBeVisible();
  });

  test('topic chips filter the home page through URL parameters', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Design', exact: true }).click();
    await expect(page).toHaveURL(/\/\?category=Design$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Design' })).toBeVisible();
    await expect(page.getByTestId('featured-story')).toHaveCount(0);

    const cards = page.locator('main article');
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      await expect(cards.nth(index)).toContainText(/design/i);
    }

    // Searching from the navbar starts a fresh search across every topic.
    await page.locator('#navbar-search-desktop').fill('addiction');
    await page.locator('#navbar-search-desktop').press('Enter');
    await expect(page).toHaveURL(/\/\?search=addiction$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('addiction');

    // A combined category + search URL narrows the result and offers to remove the topic.
    await page.goto('/?category=Design&search=addiction');
    await expect(page.getByRole('button', { name: 'Remove topic' })).toBeVisible();
    await expect(page.locator('main article')).toHaveCount(1);
    await expect(page.locator('main article').first()).toContainText('Slow Interfaces');

    await page.getByRole('button', { name: 'Remove topic' }).click();
    await expect(page).toHaveURL(/\/\?search=addiction$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('addiction');

    await page.goto('/');
    await page.getByRole('button', { name: 'All stories' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('an unknown topic in the URL shows an empty state instead of crashing', async ({ page }) => {
    await page.goto('/?category=Underwater%20Basketweaving');
    await expect(page.getByText('Unknown topic “Underwater Basketweaving”')).toBeVisible();
    await expect(page.getByText('0 stories — unknown topic')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByTestId('featured-story')).toBeVisible();
  });

  test('unknown routes render the 404 page', async ({ page }) => {
    await page.goto('/this/page/does/not/exist');
    await expect(page.getByRole('heading', { name: /couldn't find that page/i })).toBeVisible();
    await expect(page.getByText('Error 404')).toBeVisible();
    await page.getByRole('link', { name: 'Back to home' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('featured-story')).toBeVisible();
  });
});
