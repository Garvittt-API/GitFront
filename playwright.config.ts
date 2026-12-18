import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright browser-test configuration.
 *
 * The dev server is started automatically on port 3000 for the test run.
 * Browser tests are configured here; they require `npx playwright install` to
 * download browser binaries (not run automatically in Phase 3.1).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 30_000,
  expect: { timeout: 5_000 },

  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],

  webServer: {
    command: 'npm run dev',
    // Readiness may be degraded when the optional PostgreSQL service is not
    // configured; use the public page as the dev-server liveness probe.
    url: 'http://localhost:3000/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      AUTH_SECRET: process.env.AUTH_SECRET ?? 'playwright-e2e-test-secret-minimum-32-chars',
      DATABASE_URL: process.env.DATABASE_URL ?? 'postgresql://test:test@localhost:5432/gitfront_test',
    },
  },
});
