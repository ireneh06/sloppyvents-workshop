import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

test('browse, search, create an account, register and return after signing out', async ({ page }) => {
  const email = 'visitor' + Date.now() + '@example.test';
  const password = 'workshop';
  await page.goto('/');
  const cards = page.locator('.card');
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThanOrEqual(15);
  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded();
    const poster = card.locator('img');
    await expect(poster).toBeVisible();
    await expect(poster).not.toHaveJSProperty('naturalWidth', 0);
  }

  await page.getByRole('searchbox').fill('Movie Night');
  await page.getByRole('link', { name: /Kinoabend/ }).first().click();
  await page.getByText('Sign in to register').click();
  await page.getByText('Create account').click();
  await page.getByLabel('Full name').fill('Taylor Green');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByText('You’re registered')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Taylor Green' }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText('You’re registered')).toBeVisible();

  const duplicate = await page.request.post('/api/events/2/registrations');
  expect(duplicate.status()).toBe(409);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByText('Sign in to register').click();
  expect((await page.request.post('/api/events/2/registrations')).status()).toBe(401);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('You’re registered')).toBeVisible();
});

test('only signed-in students can open the editor or publish via the API', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Create event' })).toHaveCount(0);

  const event = {
    title: 'Private test', description: 'Screening', capacity: 10,
    startsAt: new Date(Date.now() + 86400000).toISOString(),
    image: { name: 'cinema.jpg', mimeType: 'image/jpeg', buffer: readFileSync('../posters/cinema.jpg') }
  };
  expect((await page.request.post('/api/events', { multipart: event })).status()).toBe(401);

  await page.goto('/create');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.getByLabel('Email').fill('student1@example.test');
  await page.getByLabel('Password').fill('workshop');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Create event' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
  expect((await page.request.post('/api/events', { multipart: event })).status()).toBe(401);
});

test('publish a one-seat event, open it from the list and fill the seat', async ({ page }) => {
  const title = 'Campus screening ' + Date.now();
  await page.goto('/signin');
  await page.getByLabel('Email').fill('student1@example.test');
  await page.getByLabel('Password').fill('workshop');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Create event' }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Description').fill('Bring a blanket.');
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await page.getByLabel('Date and time').fill(tomorrow + 'T20:00');
  await page.getByLabel('Capacity').fill('1');
  await page.getByLabel('Event image').setInputFiles('../posters/cinema.jpg');
  await page.getByRole('button', { name: 'Create and publish' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  const image = await page.request.get('/api' + new URL(page.url()).pathname + '/image');
  expect(image.headers()['content-type']).toBe('image/webp');
  expect(image.headers()['cache-control']).toBe('no-store');
  await page.getByText('All events', { exact: false }).click();
  await page.getByRole('link', { name: new RegExp(title) }).click();
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByText('0 of 1 seats left')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('Event full')).toBeVisible();
  await page.request.post('/api/session', { data: { email: 'student2@example.test', password: 'workshop' } });
  const result = await page.request.post('/api' + new URL(page.url()).pathname + '/registrations');
  expect(result.status()).toBe(409);
});

test('phone layout and input errors', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await expect(page.getByText('ÖH Winterfest', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByLabel('Email').fill('student1@example.test');
  await page.getByLabel('Password').fill('incorrect');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText('Check your email');
  await page.goto('/events/999999999');
  await expect(page.getByRole('alert')).toContainText('Event not found');
});

test('reject invalid submissions before publishing', async ({ request }) => {
  const signup = {
    name: 'Existing Student',
    credentials: { email: 'student1@example.test', password: 'workshop' }
  };
  expect((await request.post('/api/users', { data: signup })).status()).toBe(409);
  expect((await request.post('/api/session', { data: signup.credentials })).status()).toBe(200);
  const event = {
    title: 'Invalid event', description: 'Test', capacity: 10,
    startsAt: new Date(Date.now() + 86400000).toISOString(),
    image: { name: 'poster.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a photo') }
  };
  expect((await request.post('/api/events', { multipart: event })).status()).toBe(400);
  const past = { ...event, startsAt: '2021-01-01T18:00:00Z' };
  expect((await request.post('/api/events', { multipart: past })).status()).toBe(400);
});
