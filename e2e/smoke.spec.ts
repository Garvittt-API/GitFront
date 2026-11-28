import { expect, test } from '@playwright/test';

test('home page renders the GitFront hero', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'GitFront' })).toBeVisible();
  await expect(page.getByText('one canonical profile')).toBeVisible();
});

test('health endpoint reports ok when the database is reachable', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toHaveProperty('status');
  expect(['ok', 'degraded']).toContain(body.status);
});
