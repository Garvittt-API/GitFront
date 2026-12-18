import { expect, test } from '@playwright/test';

test('landing page exposes the no-sign-in GitHub preview flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Your GitHub, beautifully told.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'README Studio' })).toBeVisible();
  await expect(page.getByText('No sign-in to preview')).toBeVisible();
});

test('README and portfolio studios render without authentication', async ({ page }) => {
  await page.goto('/readme-builder');
  await expect(page.getByRole('heading', { name: 'Your next README starts here.' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'GitHub username' })).toBeVisible();

  await page.goto('/portfolio');
  await expect(page.getByRole('heading', { name: 'Your GitHub deserves a portfolio of its own.' })).toBeVisible();
});

test('invalid GitHub usernames are rejected before calling upstream APIs', async ({ request }) => {
  const response = await request.get('/api/github/bad%20username');
  expect(response.status()).toBe(400);
  await expect(response.json()).resolves.toMatchObject({ error: 'Invalid GitHub username' });
});

test('health endpoint reports readiness without leaking database diagnostics', async ({ request }) => {
  const response = await request.get('/api/health');
  expect([200, 503]).toContain(response.status());
  const body = await response.json();
  expect(body).toHaveProperty('status');
  expect(body.components).toHaveProperty('database');
  expect(JSON.stringify(body)).not.toMatch(/password|postgresql:\/\//i);
  if (body.components.database === 'down') {
    expect(response.status()).toBe(503);
    expect(body.status).toBe('degraded');
  } else {
    expect(response.status()).toBe(200);
    expect(body.status).toBe('ok');
  }
});
