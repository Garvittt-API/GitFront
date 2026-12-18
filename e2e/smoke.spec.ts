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

test('security headers are present on pages and cross-origin SVG cards', async ({ request }) => {
  const home = await request.get('/');
  expect(home.status()).toBe(200);
  expect(home.headers()['x-content-type-options']).toBe('nosniff');
  expect(home.headers()['x-frame-options']).toBe('DENY');
  expect(home.headers()['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(home.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(home.headers()['cross-origin-resource-policy']).toBe('same-site');

  const card = await request.get('/api/card/bad--username!');
  expect(card.status()).toBe(400);
  expect(card.headers()['cross-origin-resource-policy']).toBe('cross-origin');
  expect(card.headers()['content-type']).toContain('image/svg+xml');
});

test('protected and admin endpoints enforce authentication and origin checks', async ({ request }) => {
  const profile = await request.get('/api/profile');
  expect(profile.status()).toBe(401);

  const publish = await request.post('/api/profile/publish', { data: { published: true } });
  expect(publish.status()).toBe(401);

  const exportReadme = await request.post('/api/export/readme', { data: { markdown: '# Hi', templateId: 'recruiter' } });
  expect(exportReadme.status()).toBe(401);

  const adminQueue = await request.get('/api/admin/community-templates');
  expect(adminQueue.status()).toBe(404);
});

test('live rate limiting triggers 429 with Retry-After on excessive requests', async ({ request }) => {
  const ip = '203.0.113.250';
  for (let i = 0; i < 60; i++) {
    const res = await request.get('/api/github/octocat', {
      headers: { 'x-forwarded-for': ip },
    });
    expect([200, 404, 429, 502]).toContain(res.status());
  }
  const limited = await request.get('/api/github/octocat', {
    headers: { 'x-forwarded-for': ip },
  });
  expect(limited.status()).toBe(429);
  expect(limited.headers()['retry-after']).toBeTruthy();
  expect(limited.headers()['x-ratelimit-remaining']).toBe('0');
});

test('adversarial probes (path traversal, XSS, malformed JSON, admin stealth) never 500', async ({ request }) => {
  const probes = [
    request.get('/p/..%2f..%2fetc%2fpasswd'),
    request.get('/r/bad--handle!'),
    request.get('/api/card/%3Cscript%3Ealert(1)%3C%2Fscript%3E'),
    request.get('/api/github/invalid%00user'),
    request.post('/api/agent', { data: 'not-json', headers: { 'Content-Type': 'application/json' } }),
    request.get('/api/admin/marketplace'),
    request.get('/api/admin/community-templates'),
  ];
  const responses = await Promise.all(probes);
  for (const res of responses) {
    expect(res.status()).toBeLessThan(500);
  }
  expect(responses[5]!.status()).toBe(404);
  expect(responses[6]!.status()).toBe(404);
});
