import { beforeEach, describe, expect, it } from 'vitest';
import { checkRateLimit, clearRateLimits, getClientIp, rateLimitHeaders } from './rate-limit';

describe('rate-limit', () => {
  beforeEach(() => {
    clearRateLimits();
  });

  it('allows requests up to the limit and blocks excess requests with Retry-After', () => {
    const config = { limit: 3, windowMs: 60_000 };
    const t0 = 1_000_000;

    const r1 = checkRateLimit('test', 'user-1', config, t0);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = checkRateLimit('test', 'user-1', config, t0 + 100);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = checkRateLimit('test', 'user-1', config, t0 + 200);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);

    const r4 = checkRateLimit('test', 'user-1', config, t0 + 300);
    expect(r4.allowed).toBe(false);
    expect(r4.remaining).toBe(0);
    expect(r4.retryAfterSeconds).toBeGreaterThanOrEqual(59);

    const headers = rateLimitHeaders(r4);
    expect(headers['X-RateLimit-Limit']).toBe('3');
    expect(headers['X-RateLimit-Remaining']).toBe('0');
    expect(headers['Retry-After']).toBe(String(r4.retryAfterSeconds));
  });

  it('resets the window after windowMs elapses', () => {
    const config = { limit: 2, windowMs: 10_000 };
    const t0 = 500_000;

    expect(checkRateLimit('test', 'user-2', config, t0).allowed).toBe(true);
    expect(checkRateLimit('test', 'user-2', config, t0 + 100).allowed).toBe(true);
    expect(checkRateLimit('test', 'user-2', config, t0 + 200).allowed).toBe(false);

    // After 10s window expires for both prior requests, full quota is available again.
    const afterWindow = checkRateLimit('test', 'user-2', config, t0 + 10_101);
    expect(afterWindow.allowed).toBe(true);
    expect(afterWindow.remaining).toBe(1);
  });

  it('isolates different keys and buckets', () => {
    const config = { limit: 1, windowMs: 60_000 };
    expect(checkRateLimit('bucket-a', 'ip-1', config).allowed).toBe(true);
    expect(checkRateLimit('bucket-a', 'ip-1', config).allowed).toBe(false);
    expect(checkRateLimit('bucket-a', 'ip-2', config).allowed).toBe(true);
    expect(checkRateLimit('bucket-b', 'ip-1', config).allowed).toBe(true);
  });

  it('evicts oldest keys when exceeding max key cap to prevent memory exhaustion', () => {
    const config = { limit: 1, windowMs: 60_000 };
    for (let i = 0; i < 10_050; i++) {
      expect(checkRateLimit('flood', `ip-${i}`, config).allowed).toBe(true);
    }
    // Still functions normally after eviction
    expect(checkRateLimit('flood', 'ip-new', config).allowed).toBe(true);
  });

  it('extracts client IP from x-forwarded-for or x-real-ip', () => {
    expect(getClientIp(new Request('http://localhost', {
      headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
    }))).toBe('203.0.113.10');
    expect(getClientIp(new Request('http://localhost', {
      headers: { 'x-real-ip': '198.51.100.2' },
    }))).toBe('198.51.100.2');
    expect(getClientIp(new Request('http://localhost'))).toBe('unknown');
  });
});
