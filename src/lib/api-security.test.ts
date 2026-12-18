import { afterEach, describe, expect, it } from 'vitest';
import { isTrustedMutationOrigin, sanitizeCallbackUrl } from './api-security';

const originalAppUrl = process.env.APP_URL;
const originalTrustedOrigins = process.env.AUTH_TRUSTED_ORIGINS;

afterEach(() => {
  if (originalAppUrl === undefined) delete process.env.APP_URL;
  else process.env.APP_URL = originalAppUrl;
  if (originalTrustedOrigins === undefined) delete process.env.AUTH_TRUSTED_ORIGINS;
  else process.env.AUTH_TRUSTED_ORIGINS = originalTrustedOrigins;
});

describe('same-origin mutation guard', () => {
  it('accepts a request from the configured application origin', () => {
    process.env.APP_URL = 'https://gitfront.example';
    const request = new Request('https://internal/api/profile', {
      headers: { Origin: 'https://gitfront.example' },
    });
    expect(isTrustedMutationOrigin(request)).toBe(true);
  });

  it('accepts the proxy-forwarded preview origin when APP_URL is unset', () => {
    delete process.env.APP_URL;
    delete process.env.AUTH_TRUSTED_ORIGINS;
    const request = new Request('http://internal/api/profile', {
      headers: {
        Origin: 'https://3000-sandbox.example',
        'x-forwarded-host': '3000-sandbox.example',
        'x-forwarded-proto': 'https',
      },
    });
    expect(isTrustedMutationOrigin(request)).toBe(true);
  });

  it('rejects x-forwarded-host spoofing when APP_URL is configured', () => {
    process.env.APP_URL = 'https://gitfront.example';
    const request = new Request('https://internal/api/profile', {
      headers: {
        Origin: 'https://evil.example',
        'x-forwarded-host': 'evil.example',
        'x-forwarded-proto': 'https',
      },
    });
    expect(isTrustedMutationOrigin(request)).toBe(false);
  });

  it('rejects missing, malformed, and mismatched origins', () => {
    process.env.APP_URL = 'https://gitfront.example';
    expect(isTrustedMutationOrigin(new Request('https://internal/api/profile'))).toBe(false);
    expect(isTrustedMutationOrigin(new Request('https://internal/api/profile', {
      headers: { Origin: 'javascript:alert(1)' },
    }))).toBe(false);
    expect(isTrustedMutationOrigin(new Request('https://internal/api/profile', {
      headers: { Origin: 'https://attacker.example', Host: 'gitfront.example' },
    }))).toBe(false);
  });
});

describe('sanitizeCallbackUrl (open-redirect protection)', () => {
  it('allows safe internal paths with query strings', () => {
    expect(sanitizeCallbackUrl('/dashboard')).toBe('/dashboard');
    expect(sanitizeCallbackUrl('/readme-builder?username=octocat')).toBe('/readme-builder?username=octocat');
  });

  it('blocks external URLs, protocol-relative URLs, backslashes, and script schemes', () => {
    expect(sanitizeCallbackUrl('https://evil.com')).toBe('/dashboard');
    expect(sanitizeCallbackUrl('//evil.com')).toBe('/dashboard');
    expect(sanitizeCallbackUrl('/\\evil.com')).toBe('/dashboard');
    expect(sanitizeCallbackUrl('javascript:alert(1)')).toBe('/dashboard');
    expect(sanitizeCallbackUrl('data:text/html,<script>alert(1)</script>')).toBe('/dashboard');
    expect(sanitizeCallbackUrl('')).toBe('/dashboard');
    expect(sanitizeCallbackUrl(null)).toBe('/dashboard');
  });
});
