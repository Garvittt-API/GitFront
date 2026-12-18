import { afterEach, describe, expect, it } from 'vitest';
import { isTrustedMutationOrigin } from './api-security';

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

  it('accepts the proxy-forwarded preview origin', () => {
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
