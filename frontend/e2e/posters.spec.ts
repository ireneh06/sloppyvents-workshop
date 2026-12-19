import { test, expect } from '@playwright/test';

test('search the list while a poster is still loading', async ({ page }) => {
  const delayed = Promise.withResolvers<void>();
  let requests = 0;
  await page.route('**/api/events/1/image', async route => {
    requests++;
    await delayed.promise;
    await route.continue();
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const cards = page.locator('.card');
  await expect(cards.first()).toBeVisible();
  const total = await cards.count();
  await expect.poll(() => requests).toBe(1);
  await page.getByRole('searchbox').fill('zzzz-no-match');
  await expect(page.getByText('No events found.', { exact: false })).toBeVisible();
  await page.getByRole('searchbox').clear();
  await expect(page.locator('.card:visible')).toHaveCount(total);
  delayed.resolve();
  await expect(page.locator('img[src="/api/events/1/image"]')).toHaveJSProperty('complete', true);
  expect(requests).toBe(1);
});

test('a missing poster shows a fallback on the list and the detail page', async ({ page }) => {
  await page.route('**/api/events/2/image', route => route.fulfill({ status: 404 }));
  await page.goto('/');
  const movie = page.locator('.card').filter({ hasText: 'Kinoabend' }).first();
  await expect(movie.getByText('Image unavailable')).toBeVisible();
  await movie.click();
  await expect(page.locator('article .missing')).toBeVisible();
  await expect(page.getByText('Sign in to register')).toBeVisible();
});

test('register while the detail poster is still downloading', async ({ page }) => {
  const signup = await page.request.post('/api/users', {
    data: {
      name: 'Sam Green',
      credentials: { email: 'sam' + Date.now() + '@example.test', password: 'workshop' }
    }
  });
  expect(signup.status()).toBe(201);

  const delayed = Promise.withResolvers<void>();
  await page.route('**/api/events/2/image', async route => {
    await delayed.promise;
    await route.continue();
  });
  await page.goto('/events/2', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('article img')).toHaveJSProperty('complete', false);
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByText('You’re registered')).toBeVisible();
  delayed.resolve();
  await expect(page.locator('article img')).toHaveJSProperty('complete', true);
});

test('an empty event list finishes loading', async ({ page }) => {
  await page.route('**/api/events', route => route.fulfill({ json: [] }));
  await page.goto('/');
  await expect(page.getByText('No events found.', { exact: false })).toBeVisible();
});
