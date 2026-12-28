import { expect, test, type Page } from '@playwright/test';

test.use({ colorScheme: 'light' });

const KEYBOARD = 'Compact 75% Mechanical Keyboard';
const MUG = 'Matte Ceramic Pour-Over Mug';

function productCard(page: Page, title: string) {
  return page.getByRole('article').filter({
    has: page.getByRole('heading', { name: title }),
  });
}

async function addFromCatalog(page: Page, title: string) {
  await productCard(page, title)
    .getByRole('button', { name: /add to cart/iu })
    .click();
}

test('filters catalog products by category', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: /^catalog$/iu })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(8);

  const electronicsBtn = page.getByRole('button', { name: /^electronics$/iu });
  await electronicsBtn.click();

  await expect(electronicsBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('article')).toHaveCount(3);

  await page.getByRole('button', { name: /^all$/iu }).click();
  await expect(page.getByRole('article')).toHaveCount(8);
});

test('adds from catalog and persists cart across route navigation', async ({ page }) => {
  await page.goto('/');
  await addFromCatalog(page, KEYBOARD);

  await expect(productCard(page, KEYBOARD).getByText(/in cart: 1/iu)).toBeVisible();
  await expect(page.getByTestId('cart-badge')).toHaveText('1');

  await page.getByRole('heading', { name: MUG }).getByRole('link').click();

  await expect(page.getByRole('heading', { name: MUG })).toBeVisible();
  await expect(page.getByTestId('cart-badge')).toHaveText('1');

  await page.getByRole('button', { name: /open cart/iu }).click();
  const drawer = page.getByRole('complementary', { name: /shopping cart/iu });
  await expect(drawer.getByText(KEYBOARD)).toBeVisible();
});

test('adds custom quantity on product detail and persists across reload', async ({ page }) => {
  await page.goto('/product/ceramic-mug');

  await page.getByLabel(/quantity/iu).fill('3');
  await page.getByRole('button', { name: /add to cart/iu }).click();

  await expect(page.getByText(/currently in cart: 3/iu)).toBeVisible();
  await expect(page.getByTestId('cart-badge')).toHaveText('3');

  await page.reload();

  await expect(page.getByTestId('cart-badge')).toHaveText('3');
  await page.getByRole('button', { name: /open cart/iu }).click();
  const drawer = page.getByRole('complementary', { name: /shopping cart/iu });
  await expect(drawer.getByText('Total (3 items)')).toBeVisible();
  await expect(drawer.getByText('$72.00')).toHaveCount(2);
});

test('updates item quantity in drawer and closes with Escape', async ({ page }) => {
  await page.goto('/');
  await addFromCatalog(page, KEYBOARD);

  await page.getByRole('button', { name: /open cart/iu }).click();
  const drawer = page.getByRole('complementary', { name: /shopping cart/iu });

  await drawer
    .getByRole('button', {
      name: /increase quantity of compact 75% mechanical keyboard/iu,
    })
    .click();
  await expect(drawer.getByText('Total (2 items)')).toBeVisible();
  await expect(drawer.getByText('$239.98')).toHaveCount(2);

  const decreaseBtn = drawer.getByRole('button', {
    name: /decrease quantity of compact 75% mechanical keyboard/iu,
  });
  await decreaseBtn.click();
  await decreaseBtn.click();
  await expect(drawer.getByText(/your cart is empty/iu)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
});

test('removes a single item and clears the cart across reload', async ({ page }) => {
  await page.goto('/');
  await addFromCatalog(page, KEYBOARD);
  await addFromCatalog(page, MUG);

  await page.getByRole('button', { name: /open cart/iu }).click();
  const drawer = page.getByRole('complementary', { name: /shopping cart/iu });

  await drawer
    .getByRole('listitem')
    .filter({ hasText: KEYBOARD })
    .getByRole('button', { name: /^remove$/iu })
    .click();

  await expect(drawer.getByText(KEYBOARD)).toBeHidden();
  await expect(drawer.getByText(MUG)).toBeVisible();
  await expect(drawer.getByText('Total (1 items)')).toBeVisible();
  await expect(drawer.getByText('$24.00')).toHaveCount(2);

  await drawer.getByRole('button', { name: /clear cart/iu }).click();
  await expect(drawer.getByText(/your cart is empty/iu)).toBeVisible();

  await page.reload();
  await expect(page.getByTestId('cart-badge')).toHaveText('0');
});

test('persists light and dark theme toggle across page reload', async ({ page }) => {
  await page.goto('/');

  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'light');

  await page.getByRole('button', { name: /switch to dark theme/iu }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');

  await page.reload();

  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: /switch to light theme/iu })).toBeVisible();
});

test('shows product not found fallback for unknown product ID', async ({ page }) => {
  await page.goto('/product/does-not-exist');

  await expect(page.getByRole('heading', { name: /product not found/iu })).toBeVisible();
  await page.getByRole('link', { name: /back to catalog/iu }).click();
  await expect(page.getByRole('heading', { name: /^catalog$/iu })).toBeVisible();
});
