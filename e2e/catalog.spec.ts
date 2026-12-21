import { expect, test } from '@playwright/test';
import { mockRickAndMortyApi } from './mockApi';

test.beforeEach(async ({ page }) => {
  await mockRickAndMortyApi(page);
});

test('redirects root to /characters?page=1 and paginates with URL sync', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/characters\?page=1$/u);
  await expect(page.getByText('Rick Sanchez')).toBeVisible();
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  await expect(page.getByRole('button', { name: /previous/iu })).toBeDisabled();

  await page.getByRole('button', { name: /next/iu }).click();

  await expect(page).toHaveURL(/\/characters\?page=2$/u);
  await expect(page.getByText('Summer Smith')).toBeVisible();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await expect(page.getByRole('button', { name: /next/iu })).toBeDisabled();

  await page.getByRole('button', { name: /previous/iu }).click();

  await expect(page).toHaveURL(/\/characters\?page=1$/u);
  await expect(page.getByText('Rick Sanchez')).toBeVisible();
});

test('searches with URL sync, resets page to 1, handles empty results, and clears', async ({
  page,
}) => {
  await page.goto('/characters?page=2');
  await expect(page.getByText('Summer Smith')).toBeVisible();

  const searchInput = page.getByLabel(/search characters/iu);
  await searchInput.fill('rick');
  await page.getByRole('button', { name: /^search$/iu }).click();

  await expect(page).toHaveURL(/\/characters\?page=1&search=rick$/u);
  await expect(page.getByText('Rick Sanchez')).toBeVisible();
  await expect(page.getByText('Morty Smith')).toBeHidden();

  await searchInput.fill('zzzz');
  await page.getByRole('button', { name: /^search$/iu }).click();

  await expect(page).toHaveURL(/\/characters\?page=1&search=zzzz$/u);
  await expect(page.getByText(/no characters found/iu)).toBeVisible();

  await page.getByRole('button', { name: /^clear$/iu }).click();

  await expect(page).toHaveURL(/\/characters\?page=1$/u);
  await expect(page.getByText('Morty Smith')).toBeVisible();
});

test('opens and closes character detail via Outlet while preserving URL params', async ({
  page,
}) => {
  await page.goto('/characters?page=2&search=smith');

  await expect(page.getByText('Beth Smith')).toBeVisible();
  await expect(page.getByRole('complementary', { name: /character details/iu })).toBeHidden();

  await page.getByRole('link', { name: /beth smith/iu }).click();

  await expect(page).toHaveURL(/\/characters\/4\?page=2&search=smith$/u);
  const detailPanel = page.getByRole('complementary', {
    name: /character details/iu,
  });
  await expect(detailPanel.getByRole('heading', { name: 'Beth Smith' })).toBeVisible();
  await expect(detailPanel.getByText('Female')).toBeVisible();

  await detailPanel.getByRole('link', { name: /^close$/iu }).click();

  await expect(page).toHaveURL(/\/characters\?page=2&search=smith$/u);
  await expect(detailPanel).toBeHidden();
});

test('navigates to About and renders 404 page on unknown routes', async ({ page }) => {
  await page.goto('/characters?page=1');

  await page.getByRole('link', { name: /^about$/iu }).click();
  await expect(page).toHaveURL(/\/about$/u);
  await expect(page.getByRole('heading', { name: /^about$/iu })).toBeVisible();
  await expect(page.getByText(/besik meskhia/iu)).toBeVisible();

  await page.goto('/non-existent-route');
  await expect(page.getByRole('heading', { name: /404/iu })).toBeVisible();

  await page.getByRole('link', { name: /back to character catalog/iu }).click();
  await expect(page).toHaveURL(/\/characters\?page=1$/u);
  await expect(page.getByText('Rick Sanchez')).toBeVisible();
});
