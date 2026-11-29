import { expect, test } from '@playwright/test';

test('home page renders the GitFront hero', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'GitFront' })).toBeVisible();
  await expect(page.getByText('one canonical profile')).toBeVisible();
});

test('health endpoint reports ok when the database is reachable', async ({ request }) => {
  const response = await request.get('/api/health');
  // A reachable database means the instance is READY: HTTP 200 and status ok.
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toHaveProperty('status');
  expect(body.status).toBe('ok');
  expect(body.components).toEqual({ database: 'up' });
});
