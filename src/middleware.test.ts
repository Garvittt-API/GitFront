import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from './middleware';

/**
 * Regression tests for the Auth.js origin-enforcement middleware (Sourcery
 * finding: trustHost / untrusted Host-header).
 *
 * State-changing requests to `/api/auth/*` carrying an `Origin` header are
 * rejected (403) unless the origin is in the allowed set (APP_URL /
 * AUTH_TRUSTED_ORIGINS). Safe methods and missing Origin headers pass through.
 */

function req(path: string, options: { method?: string; origin?: string } = {}) {
  const headers = new Headers();
  if (options.origin) headers.set('origin', options.origin);
  return new NextRequest(`http://localhost:3000${path}`, {
    method: options.method ?? 'GET',
    headers,
  });
}

describe('middleware — auth origin enforcement', () => {
  const originalAppUrl = process.env.APP_URL;
  const originalTrusted = process.env.AUTH_TRUSTED_ORIGINS;

  beforeEach(() => {
    delete process.env.APP_URL;
    delete process.env.AUTH_TRUSTED_ORIGINS;
  });

  afterEach(() => {
    if (originalAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = originalAppUrl;
    if (originalTrusted === undefined) delete process.env.AUTH_TRUSTED_ORIGINS;
    else process.env.AUTH_TRUSTED_ORIGINS = originalTrusted;
  });

  it('allows safe methods regardless of origin', () => {
    process.env.APP_URL = 'https://app.example.com';
    const res = middleware(req('/api/auth/callback/github', { method: 'GET' }));
    expect(res.status).toBe(200);
  });

  it('passes through requests without an Origin header', () => {
    process.env.APP_URL = 'https://app.example.com';
    const res = middleware(req('/api/auth/callback/github', { method: 'POST' }));
    expect(res.status).toBe(200);
  });

  it('passes through when no origins are configured', () => {
    const res = middleware(
      req('/api/auth/callback/github', {
        method: 'POST',
        origin: 'https://evil.example.com',
      }),
    );
    expect(res.status).toBe(200);
  });

  it('rejects a state-changing request from an untrusted origin', () => {
    process.env.APP_URL = 'https://app.example.com';
    const res = middleware(
      req('/api/auth/callback/github', {
        method: 'POST',
        origin: 'https://evil.example.com',
      }),
    );
    expect(res.status).toBe(403);
  });

  it('allows a state-changing request from a trusted APP_URL origin', () => {
    process.env.APP_URL = 'https://app.example.com';
    const res = middleware(
      req('/api/auth/callback/github', {
        method: 'POST',
        origin: 'https://app.example.com',
      }),
    );
    expect(res.status).toBe(200);
  });

  it('allows a state-changing request from an AUTH_TRUSTED_ORIGINS origin', () => {
    process.env.AUTH_TRUSTED_ORIGINS = 'https://staging.example.com,https://app.example.com';
    const res = middleware(
      req('/api/auth/callback/github', {
        method: 'POST',
        origin: 'https://staging.example.com',
      }),
    );
    expect(res.status).toBe(200);
  });

  it('ignores non-auth paths', () => {
    process.env.APP_URL = 'https://app.example.com';
    const res = middleware(
      req('/api/health', { method: 'POST', origin: 'https://evil.example.com' }),
    );
    expect(res.status).toBe(200);
  });
});
